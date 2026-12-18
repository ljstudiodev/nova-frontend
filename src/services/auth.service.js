import api from '@/lib/axios'
import { jwtDecode } from 'jwt-decode'
import logger from '@/lib/logger'
import { readTokenPayload } from '@/lib/tokenResponse'

const authService = {
  async login(credentials) {
    try {
      const response = await api.post('/login', {
        email: credentials.email,
        password: credentials.password,
      })

      const responseData = response.data.data || response.data

      if (responseData.access_token) {
        const token = responseData.access_token
        const expiresIn = responseData.expires_in || 3600

        localStorage.setItem('auth_token', token)

        // Always the real, backend-issued expiry. The proactive refresh
        // logic in auth.store.js schedules its next refresh relative to
        // this value — inflating it to fake a longer session (as an
        // earlier "remember me" attempt did) would silently disable that
        // scheduling and let the *actual* short-lived token expire for
        // real, since the backend's /refresh rejects an already-expired
        // token outright (no grace period). Sessions already persist for
        // as long as the tab stays open and active, up to the backend's own
        // ceiling (14 days) — that's the default for everyone, not
        // something this checkbox needs to control.
        const expiryTime = Date.now() + expiresIn * 1000
        localStorage.setItem('token_expiry', expiryTime.toString())

        if (responseData.has_preferences !== undefined) {
          localStorage.setItem('has_preferences', responseData.has_preferences.toString())
        }

        try {
          const decodedToken = jwtDecode(token)

          const user = {
            id: responseData.user_id || decodedToken.sub || decodedToken.id,
            name: decodedToken.name,
            email: decodedToken.email,
            role: decodedToken.role,
            tenant_id: decodedToken.tenant_id || responseData.tenant_id || null,
          }

          localStorage.setItem('user', JSON.stringify(user))
          localStorage.setItem('role', user.role)

          responseData.user = user
        } catch (decodeError) {
          logger.error('Error decoding token:', decodeError)
        }
      }

      return responseData
    } catch (error) {
      throw {
        status: error.response?.status || 0,
        ...(error.response?.data || { message: error.message }),
      }
    }
  },

  async register(userData) {
    try {
      const response = await api.post('/register', {
        name: userData.name,
        email: userData.email,
        password: userData.password,
        user_doc: userData.user_doc,
        phone: userData.phone,
        role: userData.role || 'student',
      })

      return response.data
    } catch (error) {
      throw {
        status: error.response?.status || 0,
        ...(error.response?.data || { message: error.message }),
      }
    }
  },

  /**
   * Pede o e-mail de redefinição de senha (POST /forgot-password, rota pública com limite de tentativas).
   * A resposta é sempre a mesma, exista o e-mail ou não, para não revelar quais contas existem.
   * O link enviado abre `/reset-password?token=…&email=…`.
   *
   * @param {string} email
   * @returns {Promise<{ message: string }>}
   * @throws erro do axios: 422 e-mail inválido, 429 muitas tentativas.
   */
  async forgotPassword(email) {
    const response = await api.post('/forgot-password', { email })
    return response.data
  },

  /**
   * Troca a senha com o token recebido por e-mail (POST /reset-password, rota pública com limite de
   * tentativas). O token expira em 60 minutos e só vale uma vez.
   *
   * @param {{ token: string, email: string, password: string, password_confirmation: string }} payload
   * @returns {Promise<{ message: string }>}
   * @throws {{ status: number, message: string }}  422 token inválido/expirado ou senha recusada,
   *   429 muitas tentativas, 0 sem resposta do servidor.
   */
  async resetPassword({ token, email, password, password_confirmation }) {
    try {
      const response = await api.post('/reset-password', { token, email, password, password_confirmation })
      return response.data
    } catch (error) {
      throw {
        status: error.response?.status ?? 0,
        message: error.response?.data?.message ?? error.message,
      }
    }
  },

  /**
   * Confirma o e-mail pelo link assinado enviado ao usuário
   * (GET /email/verify/{id}/{hash}?expires=…&signature=…). Rota pública; a
   * assinatura e o prazo são validados pelo backend. Idempotente: e-mail já
   * confirmado também responde 200.
   *
   * @param {{ id: string|number, hash: string, expires: string|number, signature: string }} payload
   *   Os quatro valores vêm da query string do link.
   * @returns {Promise<{ message: string }>}
   * @throws {{ status: number, message: string }}  403 assinatura inválida/vencida ou hash que não confere,
   *   404 usuário não encontrado, 0 sem resposta do servidor.
   */
  async verifyEmail({ id, hash, expires, signature }) {
    try {
      // `expires` antes de `signature`: a ordem original da query faz parte da assinatura
      const response = await api.get(`/email/verify/${id}/${hash}`, { params: { expires, signature } })
      return response.data
    } catch (error) {
      throw {
        status: error.response?.status ?? 0,
        message: error.response?.data?.message ?? error.message,
      }
    }
  },

  async logout() {
    try {
      const token = this.getToken()
      if (token) {
        await api.post('/logout')
      }
    } catch (error) {
      logger.error('Logout error:', error)
    } finally {
      this.clearAuthData()
    }
  },

  async refreshToken() {
    try {
      const response = await api.post('/refresh')
      const { access_token: token, expires_in } = readTokenPayload(response)

      if (token) {
        const expiresIn = expires_in || 3600

        localStorage.setItem('auth_token', token)

        const expiryTime = Date.now() + expiresIn * 1000
        localStorage.setItem('token_expiry', expiryTime.toString())

        return token
      }

      throw new Error('No access token in refresh response')
    } catch (error) {
      logger.error('❌ Refresh token error:', error)
      throw error
    }
  },

  isTokenExpired() {
    const expiryTime = localStorage.getItem('token_expiry')

    if (!expiryTime) return true

    const now = Date.now()
    const expiry = parseInt(expiryTime)

    return now >= expiry
  },

  getTimeUntilExpiry() {
    const expiryTime = localStorage.getItem('token_expiry')

    if (!expiryTime) return 0

    const now = Date.now()
    const expiry = parseInt(expiryTime)

    return Math.max(0, expiry - now)
  },

  clearAuthData() {
    localStorage.removeItem('auth_token')
    localStorage.removeItem('user')
    localStorage.removeItem('role')
    localStorage.removeItem('token_expiry')
    localStorage.removeItem('last_activity')
    localStorage.removeItem('has_preferences')
    // Deliberately NOT clearing 'remembered_email' — that's a login-form
    // convenience tied to the device/browser, not to the session itself.
  },

  /** "Lembrar e-mail" — pre-fills the login form next time, nothing more
   *  (never the password: that's the browser's own password manager's job,
   *  and storing a password in localStorage would be readable by any XSS). */
  getRememberedEmail() {
    return localStorage.getItem('remembered_email') || ''
  },

  setRememberedEmail(email) {
    if (email) {
      localStorage.setItem('remembered_email', email)
    } else {
      localStorage.removeItem('remembered_email')
    }
  },

  hasPreferences() {
    return localStorage.getItem('has_preferences') === 'true'
  },

  setHasPreferences(value) {
    localStorage.setItem('has_preferences', value.toString())
  },

  isAuthenticated() {
    const token = this.getToken()
    if (!token) return false

    if (this.isTokenExpired()) {
      this.clearAuthData()
      return false
    }

    return true
  },

  getToken() {
    const token = localStorage.getItem('auth_token')
    return token
  },

  getUser() {
    const userStr = localStorage.getItem('user')

    if (!userStr) return null

    try {
      const user = JSON.parse(userStr)
      return user
    } catch (error) {
      return null
    }
  },

  getRole() {
    const role = localStorage.getItem('role')
    if (role) return role

    const user = this.getUser()
    const userRole = user?.role || null
    return userRole
  },
}

export default authService
