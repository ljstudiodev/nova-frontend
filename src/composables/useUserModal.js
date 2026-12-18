import { ref, computed, watch, unref } from 'vue'
import userService from '@/services/user.service'
import customerService from '@/services/customer.service'
import tenantService from '@/services/tenant.service'
import preferenceService from '@/services/preference.service'
import courseService from '@/services/course.service'
import groupService from '@/services/group.service'
import { useUserForm } from '@/composables/useUserForm'
import {
  useUserMigration,
  originalRoleOf,
  originalCustomerIdOf,
  sameId,
} from '@/composables/useUserMigration'
import { getCustomerRule, getTenantRule } from '@/config/userRoles'
import { useSignatureUpload } from '@/composables/useSignatureUpload'
import { phoneDigits } from '@/lib/phone'

/**
 * Curso do usuário no corpo do create/update. `value_paid` é inteiro no backend (coluna `integer`,
 * regra `integer`) — "100.00" seria recusado. `completed_at` só vai quando há data: o backend recusa
 * `null` em `courses.*.completed_at` no update.
 */
const buildCoursePayload = (c) => {
  const item = {
    course_id: c.course_id,
    value_paid: Math.round(Number(c.value_paid || 0)),
  }
  const completedAt = c.is_completed
    ? (c.completed_at || new Date().toISOString().split('T')[0])
    : null
  if (completedAt) item.completed_at = completedAt
  return item
}

/**
 * useUserModal — all data-fetching, save, and preferences logic for UserModal.
 *
 * DOM refs (dropdown positioning, input focus) remain in the component since
 * they are tightly coupled to the rendered template.
 *
 * @param {Object}   deps
 * @param {import('vue').Ref} deps.userRef    Computed ref to the user prop (null when creating)
 * @param {import('vue').Ref} deps.isOpenRef  Computed ref to the isOpen prop
 * @param {Function} deps.onSaved             Called after a successful save (triggers emit('saved'))
 * @param {Function} deps.onClose             Called when the modal should close (triggers emit('close'))
 * @param {boolean|import('vue').Ref<boolean>} [deps.loadCustomers]  Whether to load the customers list
 *   (Admin/Developer and Director pick the customer; for Manager the endpoint is not used)
 * @param {boolean|import('vue').Ref<boolean>} [deps.loadTenants]  Whether to load the tenants list
 *   (only Admin/Developer pick the tenant; defaults to `loadCustomers`)
 * @param {string|import('vue').Ref<string>} [deps.actorRole]  Perfil de quem está logado
 */
export function useUserModal({
  userRef,
  isOpenRef,
  onSaved,
  onClose,
  loadCustomers = true,
  loadTenants,
  actorRole = null,
}) {
  // ─── Active tab (needed here so useUserForm can auto-switch on error) ─────
  const activeTab = ref('personal')

  // ─── Form state (from useUserForm) ────────────────────────────────────────
  const {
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
  } = useUserForm(userRef, { onTabSwitch: (tab) => { activeTab.value = tab }, actorRole })

  // ─── Assinatura ───────────────────────────────────────────────
  // Só entra no payload quando o admin escolhe uma imagem; sem escolha, a assinatura existente é mantida.
  const {
    preview: signaturePreview,
    errorKey: signatureErrorKey,
    select: selectSignature,
    clear: clearSignature,
  } = useSignatureUpload()

  // ─── Reference data ───────────────────────────────────────────────────────
  const customers = ref([])
  const customersLoading = ref(false)
  const tenants = ref([])
  const tenantsLoading = ref(false)
  const trainingTypes = ref([])
  const entities = ref([])
  const groups = ref([])
  const groupsLoading = ref(false)
  // Only Admin/Developer can list groups; for anyone else the field is hidden
  // and `groups` is left out of the payload so existing memberships are kept.
  const groupsAvailable = ref(false)
  const existingPreferences = ref([])
  const preferencesLoading = ref(false)

  // ─── Migração ─────────────────────────────────────────────────
  // Mudar perfil, customer ou tenant é uma migração: o salvar passa por uma confirmação explícita.
  const {
    changes: migrationChanges,
    isMigration,
    effectKeys: migrationEffectKeys,
  } = useUserMigration({ userRef, form, isEditing, customers, tenants })
  const showMigrationConfirm = ref(false)

  // ─── Course search ────────────────────────────────────────────────────────
  const availableCourses = ref([])
  const courseSearchQuery = ref('')
  const courseSearchLoading = ref(false)
  const showCourseDropdown = ref(false)
  let _courseSearchTimer = null

  const filteredAvailableCourses = computed(() => {
    const addedIds = form.value.userCourses.map((c) => c.course_id)
    return availableCourses.value.filter((c) => !addedIds.includes(c.id))
  })

  function debouncedCourseSearch() {
    clearTimeout(_courseSearchTimer)
    _courseSearchTimer = setTimeout(_searchCourses, 350)
  }

  async function _searchCourses() {
    if (!courseSearchQuery.value.trim()) {
      availableCourses.value = []
      return
    }
    courseSearchLoading.value = true
    showCourseDropdown.value = true
    try {
      const res = await courseService.list({ name: courseSearchQuery.value, per_page: 20 })
      const data = res.data?.data || res.data
      availableCourses.value = Array.isArray(data) ? data : data?.data || []
    } catch {
      availableCourses.value = []
    } finally {
      courseSearchLoading.value = false
    }
  }

  function addCourseToUser(course) {
    if (!form.value.userCourses.find((c) => c.course_id === course.id)) {
      form.value.userCourses.push({
        course_id: course.id,
        name: course.name,
        price: course.price ?? 0,
        value_paid: course.price ?? 0,
        is_completed: false,
        completed_at: null,
      })
    }
    courseSearchQuery.value = ''
    availableCourses.value = []
    showCourseDropdown.value = false
  }

  function removeCourseFromUser(index) {
    form.value.userCourses.splice(index, 1)
  }

  // ─── Data loading ─────────────────────────────────────────────────────────
  async function loadReferenceData() {
    if (unref(loadCustomers)) {
      customersLoading.value = true
      try {
        customers.value = await customerService.list()
      } catch {
        customers.value = []
      } finally {
        customersLoading.value = false
      }
    } else {
      customers.value = []
    }

    // o tenant é escolhido só por Admin/Developer (`tenants/list` é restrito a eles); o
    // Director escolhe o customer mas não chama essa rota. Sem `loadTenants`, segue `loadCustomers`.
    if (unref(loadTenants === undefined ? loadCustomers : loadTenants)) {
      tenantsLoading.value = true
      try {
        const res = await tenantService.list()
        tenants.value = res?.data || res || []
      } catch {
        tenants.value = []
      } finally {
        tenantsLoading.value = false
      }
    } else {
      tenants.value = []
    }

    await loadGroups()

    preferencesLoading.value = true
    try {
      const [ttRes, entRes] = await Promise.allSettled([
        preferenceService.getTrainingTypes(),
        preferenceService.getEntities(),
      ])
      if (ttRes.status === 'fulfilled') {
        trainingTypes.value = Array.isArray(ttRes.value) ? ttRes.value : []
      }
      if (entRes.status === 'fulfilled') {
        const d = entRes.value
        entities.value = Array.isArray(d) ? d : d?.data || []
      }
    } catch {
      // preferences tab shows empty state on failure
    } finally {
      preferencesLoading.value = false
    }
  }

  async function loadGroups() {
    groupsLoading.value = true
    try {
      const res = await groupService.listPaginated({ perPage: 'all' })
      const data = res?.data ?? res
      groups.value = Array.isArray(data) ? data : data?.data || []
      groupsAvailable.value = true
    } catch {
      groups.value = []
      groupsAvailable.value = false
    } finally {
      groupsLoading.value = false
    }
  }

  async function loadUserPreferences(userId) {
    preferencesLoading.value = true
    try {
      const prefs = await preferenceService.listByUser(userId)
      existingPreferences.value = prefs
      form.value.selectedTrainingTypes = prefs
        .filter((p) => p.training_type)
        .map((p) => p.training_type)
      form.value.selectedEntityIds = prefs
        .filter((p) => p.entity?.id)
        .map((p) => p.entity.id)
    } catch {
      existingPreferences.value = []
    } finally {
      preferencesLoading.value = false
    }
  }

  // ─── Preference save/sync ─────────────────────────────────────────────────
  async function _savePreferences(userId) {
    const origTrainingTypes = existingPreferences.value
      .filter((p) => p.training_type)
      .map((p) => p.training_type)
    const origEntityIds = existingPreferences.value
      .filter((p) => p.entity?.id)
      .map((p) => p.entity.id)

    const removedPrefs = existingPreferences.value.filter((p) => {
      if (p.training_type) return !form.value.selectedTrainingTypes.includes(p.training_type)
      if (p.entity?.id) return !form.value.selectedEntityIds.includes(p.entity.id)
      return false
    })

    const newTrainingTypes = form.value.selectedTrainingTypes.filter(
      (tt) => !origTrainingTypes.includes(tt),
    )
    const newEntityIds = form.value.selectedEntityIds.filter((id) => !origEntityIds.includes(id))

    for (const pref of removedPrefs) {
      try { await preferenceService.delete(pref.id) } catch { /* ignore individual failures */ }
    }

    if (newTrainingTypes.length > 0 || newEntityIds.length > 0) {
      try {
        await preferenceService.createBatch(userId, newTrainingTypes, newEntityIds)
      } catch { /* non-critical */ }
    }
  }

  function getFieldErrorsSource(body) {
    const source = body?.data?.error
    return source && typeof source === 'object' && !Array.isArray(source) ? source : null
  }

  // Laravel returns { field: [msg, ...] } and nested keys like "courses.0.course_id".
  // The template renders errors.<field> as text, so flatten to the first message and
  // also expose nested keys under their root field ("courses", "groups").
  function normalizeServerErrors(raw) {
    const out = {}
    for (const [key, val] of Object.entries(raw || {})) {
      const msg = Array.isArray(val) ? val[0] : val
      out[key] = msg
      const root = key.split('.')[0]
      if (root !== key && !out[root]) out[root] = msg
    }
    return out
  }

  // Picking a customer that belongs to a tenant suggests that tenant while creating.
  watch(
    () => form.value.customer_id,
    (id) => {
      if (isEditing.value || !id) return
      const tenantId = customers.value.find((c) => c.id === id)?.tenant?.id
      if (tenantId) form.value.tenant_id = tenantId
    },
  )

  // ─── Save ─────────────────────────────────────────────────────────────────
  const handleSave = async () => {
    errorMessage.value = ''
    successMessage.value = ''

    if (!validateForm()) return

    loading.value = true

    try {
      const payload = {
        name: form.value.name,
        email: form.value.email,
        user_doc: form.value.user_doc,
        // O backend só aceita dígitos (digits_between:8,20): a máscara fica só na tela.
        phone: phoneDigits(form.value.phone) || null,
        is_active: form.value.is_active,
        professional_register: form.value.professional_register || null,
        voucher: form.value.voucher || null,
        is_contact_public: form.value.is_contact_public,
        courses: form.value.userCourses.map(buildCoursePayload),
      }

      // no PATCH do backend, `role`/`customer_id` disparam a revalidação da hierarquia
      // (tenant/customer por perfil) e, para quem não é Admin/Developer/Director, `customer_id` é
      // proibido (`missing`). Na edição só vão se mudaram; na criação seguem como sempre.
      if (!isEditing.value) {
        payload.role = form.value.role
        payload.customer_id = form.value.customer_id || null
      } else {
        const original = userRef.value
        if (form.value.role !== originalRoleOf(original)) payload.role = form.value.role
        if (!sameId(form.value.customer_id, originalCustomerIdOf(original))) {
          payload.customer_id = form.value.customer_id || null
        }
      }

      // The create endpoint rejects an empty courses array (min:1); the field is optional.
      if (!isEditing.value && payload.courses.length === 0) delete payload.courses

      // Only Admin/Developer pick the tenant, and only on creation (the backend defaults it otherwise).
      if (!isEditing.value && form.value.tenant_id) payload.tenant_id = form.value.tenant_id

      if (groupsAvailable.value) {
        payload.groups = form.value.groupIds
      }

      if (signaturePreview.value) payload.signature = signaturePreview.value

      if (form.value.password) {
        payload.password = form.value.password
        payload.password_confirmation = form.value.password_confirmation
      }

      let savedUserId = userRef.value?.id

      if (isEditing.value && userRef.value?.id) {
        await userService.update(userRef.value.id, payload)
        successMessage.value = 'Usuário atualizado com sucesso!'
      } else {
        const res = await userService.create(payload)
        const createdUser = res.data?.data || res.data
        savedUserId = createdUser?.id
        successMessage.value = 'Usuário criado com sucesso!'
      }

      if (savedUserId) {
        const hasChanges = isEditing.value
          ? true
          : form.value.selectedTrainingTypes.length > 0 || form.value.selectedEntityIds.length > 0
        if (hasChanges) await _savePreferences(savedUserId)
      }

      setTimeout(() => { onSaved(); handleClose() }, 1000)
    } catch (err) {
      // 422: `{ errors: {...} }` (Laravel padrão) ou `{ data: { error: {...} } }` (log de exceções ligado).
      const serverErrors = err.response?.data?.errors ?? getFieldErrorsSource(err.response?.data)
      if (serverErrors) {
        errors.value = normalizeServerErrors(serverErrors)
        const firstError = Object.values(serverErrors)[0]
        errorMessage.value = Array.isArray(firstError) ? firstError[0] : firstError
        if (tabHasErrors('personal')) activeTab.value = 'personal'
        else if (tabHasErrors('access')) activeTab.value = 'access'
        else if (tabHasErrors('learning')) activeTab.value = 'learning'
      } else if (err.response?.data?.message) {
        errorMessage.value = err.response.data.message
      } else if (err.response?.data?.error) {
        errorMessage.value = err.response.data.error
      } else {
        errorMessage.value = 'Erro ao salvar usuário. Tente novamente.'
      }
    } finally {
      loading.value = false
    }
  }

  // ao trocar o perfil, limpa o que o novo perfil não admite (Admin: sem tenant e sem
  // customer; Director: sem customer) e os erros de hierarquia da escolha anterior. O tenant só é
  // limpo na criação: no update o backend o proíbe e ele não vai no corpo.
  const setRole = (role) => {
    form.value.role = role
    if (getCustomerRule(role) === 'forbidden') form.value.customer_id = null
    if (!isEditing.value && getTenantRule(role) === 'forbidden') form.value.tenant_id = null
    delete errors.value.customer_id
    delete errors.value.tenant_id
  }

  // Entrada do botão "Salvar": edição simples salva direto; migração abre a confirmação (só depois
  // de o formulário estar válido, para o aviso não esconder erros de preenchimento).
  const requestSave = async () => {
    if (isMigration.value) {
      if (!validateForm()) return
      showMigrationConfirm.value = true
      return
    }
    await handleSave()
  }

  const confirmMigration = async () => {
    showMigrationConfirm.value = false
    await handleSave()
  }

  const cancelMigration = () => {
    showMigrationConfirm.value = false
  }

  // ─── Close ────────────────────────────────────────────────────────────────
  const handleClose = () => {
    if (!loading.value) {
      showMigrationConfirm.value = false
      reset()
      clearSignature()
      courseSearchQuery.value = ''
      availableCourses.value = []
      showCourseDropdown.value = false
      onClose()
    }
  }

  // ─── Watchers ─────────────────────────────────────────────────────────────
  watch(isOpenRef, async (open) => {
    if (open) {
      activeTab.value = 'personal'
      await loadReferenceData()
      if (isEditing.value && userRef.value?.id) {
        await loadUserPreferences(userRef.value.id)
      }
    }
  })

  watch(userRef, (newUser) => {
    if (!newUser) existingPreferences.value = []
  })

  return {
    activeTab,
    // form state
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
    // reference data
    customers,
    customersLoading,
    tenants,
    tenantsLoading,
    trainingTypes,
    entities,
    groups,
    groupsLoading,
    groupsAvailable,
    existingPreferences,
    preferencesLoading,
    // signature
    signaturePreview,
    signatureErrorKey,
    selectSignature,
    clearSignature,
    // course search
    availableCourses,
    courseSearchQuery,
    courseSearchLoading,
    showCourseDropdown,
    filteredAvailableCourses,
    debouncedCourseSearch,
    addCourseToUser,
    removeCourseFromUser,
    // actions
    loadReferenceData,
    loadGroups,
    loadUserPreferences,
    handleSave,
    handleClose,
    // migração
    migrationChanges,
    isMigration,
    migrationEffectKeys,
    showMigrationConfirm,
    requestSave,
    confirmMigration,
    cancelMigration,
    setRole,
  }
}
