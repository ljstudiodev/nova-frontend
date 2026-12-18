import { defineStore } from 'pinia'
import authService from '../services/auth.service'
import { performTokenRefresh } from '../lib/axios'
import { ref, computed } from 'vue'
import { useTenantStore } from './tenant.store'

// Backend's access token lives 60min (JWT_TTL) and /refresh flatly rejects
// an already-expired token — no grace period. This timeout must fire with
// margin *before* that 60min mark, not at/after it: setTimeout can drift or
// get throttled by the browser, and firing even slightly late means the
// refresh call arrives too late to save the session.
const INACTIVITY_TIMEOUT = 55 * 60 * 1000
const REFRESH_BEFORE_EXPIRY = 5 * 60 * 1000

export const useAuthStore = defineStore('auth', () => {
  const user = ref(authService.getUser())
  const token = ref(authService.getToken())

  let inactivityTimer = null
  let refreshTimer = null
  let lastActivityTime = Date.now()

  const isAuthenticated = computed(() => {
    return !!token.value && !authService.isTokenExpired()
  })

  const role = computed(() => {
    if (!user.value) return null

    const userRole = user.value.role
    if (!userRole) return null

    return userRole.toLowerCase()
  })

  function startRefreshTimers() {
    clearRefreshTimers()

    inactivityTimer = setTimeout(() => {
      refreshToken()
    }, INACTIVITY_TIMEOUT)

    const timeUntilExpiry = authService.getTimeUntilExpiry()
    const refreshTime = timeUntilExpiry - REFRESH_BEFORE_EXPIRY

    if (refreshTime > 0) {
      refreshTimer = setTimeout(() => {
        refreshToken()
      }, refreshTime)
    }
  }

  function clearRefreshTimers() {
    if (inactivityTimer) {
      clearTimeout(inactivityTimer)
      inactivityTimer = null
    }
    if (refreshTimer) {
      clearTimeout(refreshTimer)
      refreshTimer = null
    }
  }

  function resetActivityTimer() {
    lastActivityTime = Date.now()
    localStorage.setItem('last_activity', lastActivityTime.toString())
    startRefreshTimers()
  }

  // Goes through axios.js's single-flight performTokenRefresh() instead of
  // calling authService.refreshToken() (a separate, uncoordinated POST
  // /refresh) directly. The backend blacklists a token ~10s after it's
  // rotated, so this proactive timer racing against axios's own 401-retry
  // refresh — each holding a different, momentarily-valid token — could
  // otherwise get one of them rejected as "already blacklisted" and force a
  // logout on a genuinely active user. Funneling both through the same
  // promise makes concurrent attempts share one in-flight request instead.
  async function refreshToken() {
    try {
      const newToken = await performTokenRefresh()

      token.value = newToken

      startRefreshTimers()

      return newToken
    } catch (error) {
      await logout()

      if (window.location.pathname !== '/login') {
        window.location.href = '/login'
      }

      throw error
    }
  }

  async function login(credentials) {
    try {
      const response = await authService.login(credentials)

      token.value = response.access_token
      user.value = response.user || null
      // O authService já gravou `has_preferences` do login no localStorage.
      hasPreferences.value = authService.hasPreferences()

      startRefreshTimers()
      resetActivityTimer()

      const tenantStore = useTenantStore()
      await tenantStore.reloadTenant()

      return response
    } catch (error) {
      throw error
    }
  }

  async function register(userData) {
    try {
      const response = await authService.register(userData)
      return response
    } catch (error) {
      throw error
    }
  }

  async function logout() {
    try {
      await authService.logout()
    } finally {
      clearRefreshTimers()

      user.value = null
      token.value = null
      hasPreferences.value = false

      const tenantStore = useTenantStore()
      tenantStore.clearTenant()
      // Back to visitor: reload the public default-tenant branding instead
      // of leaving currentTenant null (and every component on its hardcoded
      // fallback) until the next hard page reload.
      tenantStore.loadTenant().catch(() => {})
    }
  }

  function checkAuth() {
    const storedToken = authService.getToken()
    const storedUser = authService.getUser()

    if (authService.isTokenExpired()) {
      authService.clearAuthData()
      token.value = null
      user.value = null
      return false
    }

    if (storedToken && storedUser) {
      token.value = storedToken
      user.value = storedUser

      startRefreshTimers()

      return true
    }

    return false
  }

  /**
   * True when the user has already completed the preference setup wizard.
   * É um ref (e não um computed sobre o localStorage, que não é reativo e
   * ficaria com o primeiro valor em cache): login() relê o valor devolvido
   * pelo backend e logout() zera.
   */
  const hasPreferences = ref(authService.hasPreferences())

  function setHasPreferences(value) {
    authService.setHasPreferences(value)
    hasPreferences.value = !!value
  }

  function hasRole(requiredRole) {
    return role.value === requiredRole.toLowerCase()
  }

  function hasAnyRole(roles) {
    const normalizedRoles = roles.map((r) => r.toLowerCase())
    return normalizedRoles.includes(role.value)
  }

  function updateUser(updatedUser) {
    user.value = updatedUser
    localStorage.setItem('user', JSON.stringify(updatedUser))

    if (updatedUser.role) {
      localStorage.setItem('role', updatedUser.role)
    }
  }

  function initActivityMonitoring() {
    const events = ['mousedown', 'keydown', 'scroll', 'touchstart', 'click']

    events.forEach((event) => {
      window.addEventListener(event, resetActivityTimer, { passive: true })
    })
  }

  return {
    user,
    token,
    isAuthenticated,
    role,
    hasPreferences,
    setHasPreferences,
    login,
    register,
    logout,
    checkAuth,
    hasRole,
    hasAnyRole,
    updateUser,
    refreshToken,
    resetActivityTimer,
    initActivityMonitoring,
    startRefreshTimers,
    clearRefreshTimers,
  }
})
