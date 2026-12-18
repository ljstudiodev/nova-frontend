import axios from 'axios'
import logger from '@/lib/logger'
import i18n from '@/i18n'
import { getApiErrorMessageKey } from '@/lib/apiErrorMessages'
import { readTokenPayload } from '@/lib/tokenResponse'
import { aliasMediaFields } from '@/lib/apiAdapters'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: {},
})

// Single-flight guard for token refresh. Previously, `auth.store.js` also had
// its own independent proactive timer that called `/refresh` directly,
// completely uncoordinated with this interceptor's own refresh handling. The
// backend blacklists a token ~10s after it's rotated (blacklist_grace_period),
// so if both paths happened to fire close together, one would succeed and
// rotate the token while the other — still holding the now-blacklisted
// pre-rotation token — would get rejected and force a logout, even for a
// user who was continuously active the whole time. Funneling every caller
// (the interceptor's own 401 handling AND auth.store.js's proactive timer)
// through this one function/promise makes concurrent refresh attempts
// coalesce into a single request instead of racing.
let refreshPromise = null

function performTokenRefresh() {
  if (refreshPromise) return refreshPromise

  refreshPromise = (async () => {
    const currentToken = localStorage.getItem('auth_token')

    const response = await api.post(
      '/refresh',
      {},
      { headers: { Authorization: `Bearer ${currentToken}` } },
    )

    // O backend responde { data: { access_token, expires_in } }; ler só response.data.access_token
    // nunca achava o token e toda renovação virava logout.
    const { access_token: newToken, expires_in: expiresInRaw } = readTokenPayload(response)
    const expiresIn = expiresInRaw || 3600

    if (!newToken) {
      throw new Error('No access token in refresh response')
    }

    localStorage.setItem('auth_token', newToken)

    const expiryTime = Date.now() + expiresIn * 1000
    localStorage.setItem('token_expiry', expiryTime.toString())

    api.defaults.headers.common['Authorization'] = `Bearer ${newToken}`
    notifyTokenUpdated(newToken)

    return newToken
  })()

  // Whoever asks next (after this settles) should trigger a fresh attempt,
  // not reuse a resolved/rejected promise.
  // then(reset, reset), não finally(): o finally devolve uma promise nova que repete a rejeição e
  // ninguém trata, o que aparecia no console como "Uncaught (in promise)" a cada renovação que falhava.
  const reset = () => {
    refreshPromise = null
  }
  refreshPromise.then(reset, reset)

  return refreshPromise
}

function clearAuthStorage() {
  localStorage.removeItem('auth_token')
  localStorage.removeItem('user')
  localStorage.removeItem('role')
  localStorage.removeItem('token_expiry')
  localStorage.removeItem('last_activity')
}

// Mesmo parâmetro `redirect` usado pelo guard do router (router/index.js),
// para que o LoginView volte o usuário pra onde estava também quando a
// sessão expira no meio de uma chamada de API, não só num redirect de guard.
function redirectToLogin() {
  if (window.location.pathname === '/login') return

  const redirectPath = window.location.pathname + window.location.search
  window.location.href = `/login?redirect=${encodeURIComponent(redirectPath)}`
}

// Composables generally do `toast.error(err.response?.data?.message || t('view_specific_fallback'))`.
// Infra-level failures (429/500/502/503/504) often carry no JSON body at all
// (502/504 usually come from the gateway/proxy, never reach Laravel) or, for
// 429, Laravel's own untranslated default ("Too Many Attempts."). Filling in
// a translated, friendly `data.message` here means every one of those
// existing composable toasts gets a useful message for free, with no
// per-composable changes. 401 is excluded — handled separately above with
// its own redirect semantics, not a toast.
const ALWAYS_FRIENDLY_STATUSES = new Set([429])

function fillFriendlyErrorMessage(error) {
  const status = error.response?.status
  if (!status || status === 401) return

  const hasMessage = Boolean(error.response.data?.message)
  if (hasMessage && !ALWAYS_FRIENDLY_STATUSES.has(status)) return

  error.response.data = {
    ...error.response.data,
    message: i18n.global.t(getApiErrorMessageKey(status)),
  }
}

function notifyTokenUpdated(newToken) {
  window.dispatchEvent(
    new CustomEvent('token-updated', {
      detail: { token: newToken },
    }),
  )
}

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('auth_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }

    if (config.data instanceof FormData) {
      config.headers = {
        ...config.headers,
        Accept: 'application/json',
      }
      delete config.headers['Content-Type']
    } else {
      config.headers = {
        ...config.headers,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      }
    }

    return config
  },
  (error) => {
    return Promise.reject(error)
  },
)

api.interceptors.response.use(
  (response) => {
    // O backend devolve logo_path/icon_path; o app lê logo/icon
    response.data = aliasMediaFields(response.data)

    const authHeader = response.headers['authorization']

    if (authHeader && authHeader.startsWith('Bearer ')) {
      const newToken = authHeader.replace('Bearer ', '')
      const currentToken = localStorage.getItem('auth_token')

      if (newToken && newToken !== currentToken) {
        localStorage.setItem('auth_token', newToken)

        const expiresIn = 3600
        const expiryTime = Date.now() + expiresIn * 1000
        localStorage.setItem('token_expiry', expiryTime.toString())

        api.defaults.headers.common['Authorization'] = `Bearer ${newToken}`

        notifyTokenUpdated(newToken)
      }
    }

    return response
  },
  async (error) => {
    fillFriendlyErrorMessage(error)

    const originalRequest = error.config

    if (originalRequest.url?.includes('/refresh') || originalRequest.url?.includes('/login')) {
      logger.error('❌ Refresh failed:', error.response?.data?.message || error.message)

      clearAuthStorage()
      redirectToLogin()

      return Promise.reject(error)
    }

    // A 401 with no stored token isn't an expired session — it's a guest
    // hitting an endpoint that still requires auth (most of the API, until
    // it grows public/guest routes for browsing). There's no token to
    // refresh and no session to log out of: let the caller's own
    // composable decide how to degrade (empty state, CTA to log in, etc.)
    // instead of bouncing every visitor of a public page to /login.
    if (error.response?.status === 401 && !localStorage.getItem('auth_token')) {
      return Promise.reject(error)
    }

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true

      try {
        const newToken = await performTokenRefresh()
        originalRequest.headers.Authorization = `Bearer ${newToken}`
        return api(originalRequest)
      } catch (refreshError) {
        logger.error('❌ Refresh failed:', refreshError)

        clearAuthStorage()
        redirectToLogin()

        return Promise.reject(refreshError)
      }
    }

    if (error.response?.status === 401) {
      clearAuthStorage()
      redirectToLogin()
    }

    return Promise.reject(error)
  },
)

export { performTokenRefresh }
export default api
