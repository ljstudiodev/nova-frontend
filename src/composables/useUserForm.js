import { ref, computed, watch, unref } from 'vue'
import { formatPhone, isValidPhone } from '@/lib/phone'
import { canPickCustomer, getCustomerRule } from '@/config/userRoles'
import { originalRoleOf } from '@/composables/useUserMigration'

/**
 * useUserForm — manages form state, population, and validation for the UserModal.
 *
 * @param {import('vue').Ref} userProp    Reactive prop containing the user to edit,
 *                                         or null when creating a new user.
 * @param {Function}          onTabSwitch Called when validation finds errors, with
 *                                         the first tab-id that has errors.
 *                                         Signature: (tabId: string) => void
 * @param {string|import('vue').Ref<string>} [actorRole]  Perfil de quem está logado: define quem
 *                                         escolhe o customer.
 */
export function useUserForm(userProp, { onTabSwitch, actorRole = null } = {}) {
  const loading = ref(false)
  const errorMessage = ref('')
  const successMessage = ref('')
  const errors = ref({})
  const showPassword = ref(false)
  const showPasswordConfirm = ref(false)
  const isEditing = ref(false)

  const initialForm = {
    name: '',
    email: '',
    user_doc: '',
    phone: '',
    password: '',
    password_confirmation: '',
    role: '',
    is_active: true,
    avatar: null,
    photo: null,
    professional_register: '',
    voucher: '',
    is_contact_public: false,
    customer_id: null,
    tenant_id: null,
    selectedTrainingTypes: [],
    selectedEntityIds: [],
    groupIds: [],
    userCourses: [],
  }

  const form = ref({ ...initialForm })

  // ─── Sync form when user prop changes ────────────────────────────────────
  watch(
    userProp,
    (user) => {
      errors.value = {}
      errorMessage.value = ''
      successMessage.value = ''
      showPassword.value = false
      showPasswordConfirm.value = false

      if (user) {
        isEditing.value = true
        form.value = {
          ...initialForm,
          name: user.name || '',
          email: user.email || '',
          user_doc: user.user_doc || '',
          phone: formatPhone(user.phone),
          password: '',
          password_confirmation: '',
          role: user.roles?.[0]?.name || user.role || '',
          is_active: user.is_active !== false,
          avatar: user.avatar || null,
          photo: user.photo || null,
          professional_register: user.professional_register || '',
          voucher: user.voucher || '',
          is_contact_public: user.is_contact_public ?? false,
          customer_id: user.customer?.id || user.customer_id || null,
          tenant_id: user.tenant?.id || user.tenant_id || null,
          selectedTrainingTypes: [],
          selectedEntityIds: [],
          groupIds: (user.groups || []).map((g) => g.id),
          userCourses: (user.courses || []).map((c) => ({
            course_id: c.id,
            name: c.name,
            price: c.price ?? 0,
            value_paid: c.value_paid ?? 0,
            is_completed: c.is_completed || false,
            completed_at: c.is_completed ? new Date().toISOString().split('T')[0] : null,
          })),
        }
      } else {
        isEditing.value = false
        form.value = { ...initialForm }
      }
    },
    { immediate: true },
  )

  // o telefone só aceita números (o backend valida `digits_between:8,20`);
  // a máscara é aplicada enquanto o usuário digita e letras são descartadas.
  const phoneModel = computed({
    get: () => form.value.phone,
    set: (value) => {
      form.value.phone = formatPhone(value)
    },
  })

  // ─── Tab-error map ────────────────────────────────────────────────────────
  const TAB_FIELDS = {
    personal: ['name', 'email', 'user_doc', 'phone', 'password', 'password_confirmation', 'professional_register', 'voucher'],
    access: ['role', 'customer_id', 'tenant_id', 'is_active', 'groups'],
    learning: ['courses'],
  }

  const tabHasErrors = (tabId) =>
    TAB_FIELDS[tabId]?.some((f) => !!errors.value[f])

  // ─── Validation ───────────────────────────────────────────────────────────
  const validateForm = () => {
    errors.value = {}

    if (!form.value.name?.trim()) {
      errors.value.name = 'O campo Nome é de preenchimento obrigatório.'
    }

    if (!form.value.email?.trim()) {
      errors.value.email = 'O campo E-mail é de preenchimento obrigatório.'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.value.email)) {
      errors.value.email = 'Informe um endereço de e-mail válido.'
    }

    if (!form.value.user_doc?.trim()) {
      errors.value.user_doc = 'O campo CPF é de preenchimento obrigatório.'
    }

    if (!isEditing.value) {
      if (!form.value.password) {
        errors.value.password = 'O campo Senha é de preenchimento obrigatório.'
      } else if (form.value.password.length < 8) {
        errors.value.password = 'A senha deve conter no mínimo 8 caracteres.'
      }
      if (!form.value.password_confirmation) {
        errors.value.password_confirmation = 'O campo Confirmação de senha é de preenchimento obrigatório.'
      } else if (form.value.password !== form.value.password_confirmation) {
        errors.value.password_confirmation = 'As senhas informadas não coincidem.'
      }
    } else if (form.value.password) {
      if (form.value.password.length < 8) {
        errors.value.password = 'A senha deve conter no mínimo 8 caracteres.'
      }
      if (form.value.password !== form.value.password_confirmation) {
        errors.value.password_confirmation = 'As senhas informadas não coincidem.'
      }
    }

    if (!isValidPhone(form.value.phone)) {
      errors.value.phone = 'Informe um telefone válido, com DDD (de 8 a 20 dígitos).'
    }

    if (!form.value.role) {
      errors.value.role = 'O campo Perfil é de preenchimento obrigatório.'
    }

    // Manager precisa de customer (CustomerHierarchyRule do backend). Vale na criação e
    // quando a edição troca o perfil para Manager; editar outro dado de um usuário já existente não
    // revalida a hierarquia no backend. Quem não escolhe o customer (o próprio Manager) tem o dele
    // aplicado pelo backend.
    const becomesManager = !isEditing.value || form.value.role !== originalRoleOf(userProp.value)
    if (
      becomesManager &&
      getCustomerRule(form.value.role) === 'required' &&
      canPickCustomer(unref(actorRole)) &&
      !form.value.customer_id
    ) {
      errors.value.customer_id = 'O cliente é obrigatório para o perfil Manager.'
    }

    const isValid = Object.keys(errors.value).length === 0

    // Notify the component to switch to the first tab with errors
    if (!isValid && typeof onTabSwitch === 'function') {
      if (tabHasErrors('personal')) onTabSwitch('personal')
      else if (tabHasErrors('access')) onTabSwitch('access')
      else if (tabHasErrors('learning')) onTabSwitch('learning')
    }

    return isValid
  }

  // ─── Reset ────────────────────────────────────────────────────────────────
  const reset = () => {
    form.value = { ...initialForm }
    errors.value = {}
    errorMessage.value = ''
    successMessage.value = ''
    isEditing.value = false
    showPassword.value = false
    showPasswordConfirm.value = false
  }

  return {
    form,
    phoneModel,
    errors,
    loading,
    errorMessage,
    successMessage,
    showPassword,
    showPasswordConfirm,
    isEditing,
    tabHasErrors,
    validateForm,
    reset,
  }
}
