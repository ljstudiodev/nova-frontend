import { ref } from 'vue'
import tenantService from '@/services/tenant.service'
import userService from '@/services/user.service'
import { useAuthStore } from '@/stores/auth.store'
import { useTenantStore } from '@/stores/tenant.store'

export function useDevTenantSwitcher() {
  const authStore = useAuthStore()
  const tenantStore = useTenantStore()

  const availableTenants = ref([])
  const isChanging = ref(false)
  const isLoadingTenants = ref(false)
  const errorMessage = ref('')
  const successMessage = ref('')

  async function loadTenants() {
    isLoadingTenants.value = true
    try {
      const response = await tenantService.list()
      availableTenants.value = response.data || response
    } catch {
      errorMessage.value = 'Erro ao carregar lista de organizações'
    } finally {
      isLoadingTenants.value = false
    }
  }

  async function switchTenant() {
    isChanging.value = true
    errorMessage.value = ''
    successMessage.value = ''

    try {
      await tenantStore.loadTenant()
      successMessage.value = 'Organização atualizada! (apenas visual em dev)'
      setTimeout(() => { successMessage.value = '' }, 3000)
    } catch (error) {
      errorMessage.value = error.message || 'Erro ao atualizar organização'
    } finally {
      isChanging.value = false
    }
  }

  async function switchRole(newRole) {
    isChanging.value = true
    errorMessage.value = ''
    successMessage.value = ''

    try {
      const user = authStore.user
      if (!user?.id) throw new Error('Usuário não encontrado')

      await userService.update(user.id, { role: newRole })

      successMessage.value = 'Role atualizada com sucesso!'

      const updatedUser = { ...user, role: newRole }
      localStorage.setItem('user', JSON.stringify(updatedUser))
      localStorage.setItem('role', newRole)
      authStore.user = updatedUser

      setTimeout(() => { window.location.reload() }, 800)
    } catch (error) {
      errorMessage.value = error.message || 'Erro ao atualizar role. Tente novamente.'
    } finally {
      isChanging.value = false
    }
  }

  return {
    availableTenants,
    isChanging,
    isLoadingTenants,
    errorMessage,
    successMessage,
    loadTenants,
    switchTenant,
    switchRole,
  }
}
