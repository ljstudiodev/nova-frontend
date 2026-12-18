import { ref, watch, unref } from 'vue'
import customerService from '@/services/customer.service'

/**
 * useCustomerForm — manages form state, validation and save for a Customer
 * modal. Accepts a reactive `customerProp` (from `computed(() => props.customer)`)
 * so the form auto-populates when the customer changes.
 *
 * @param {import('vue').Ref} customerProp  Reactive prop containing the customer
 *                                           to edit, or null when creating.
 * @param {Object}  [options]
 * @param {number|null|import('vue').Ref} [options.fixedTenantId]  Tenant de quem não escolhe (o
 *   Director): vai na criação no lugar do seletor.
 * @param {boolean|import('vue').Ref<boolean>} [options.canEditCompanyDoc]  Falso para o Manager: o
 *   backend proíbe `company_doc` na edição do próprio cliente.
 */
export function useCustomerForm(customerProp, { fixedTenantId = null, canEditCompanyDoc = true } = {}) {
  const loading = ref(false)
  const errorMessage = ref('')
  const successMessage = ref('')
  const errors = ref({})
  const isEditing = ref(false)

  const initialForm = {
    tenant_id: null,
    company_alias: '',
    company_name: '',
    company_doc: '',
    phone: '',
    site: '',
    country_id: null,
    state: '',
    city: '',
    zipcode: '',
    address: '',
  }

  const form = ref({ ...initialForm })

  // ─── Sync form when prop changes ─────────────────────────────────────────
  watch(
    customerProp,
    (customer) => {
      errors.value = {}
      errorMessage.value = ''
      successMessage.value = ''

      if (customer) {
        isEditing.value = true
        form.value = {
          tenant_id: customer.tenant?.id ?? null,
          company_alias: customer.company_alias || '',
          company_name: customer.company_name || '',
          company_doc: customer.company_doc || '',
          phone: customer.phone || '',
          site: customer.site || '',
          country_id: customer.country?.id ?? null,
          state: customer.state || '',
          city: customer.city || '',
          zipcode: customer.zipcode || '',
          address: customer.address || '',
        }
      } else {
        isEditing.value = false
        form.value = { ...initialForm }
      }
    },
    { immediate: true },
  )

  // ─── Validation ───────────────────────────────────────────────────────────
  const validateForm = () => {
    errors.value = {}

    if (!form.value.company_alias?.trim()) {
      errors.value.company_alias = 'O apelido da empresa é obrigatório'
    }
    if (!form.value.company_name?.trim()) {
      errors.value.company_name = 'A razão social é obrigatória'
    }
    // Quem não pode alterar o documento (Manager) não é barrado por ele: o campo nem é enviado.
    const docLocked = isEditing.value && !unref(canEditCompanyDoc)
    if (!docLocked && !form.value.company_doc?.trim()) {
      errors.value.company_doc = 'O documento (CNPJ/CPF) é obrigatório'
    }
    // o backend exige o tenant na criação (e o proíbe na edição).
    if (!isEditing.value && !(form.value.tenant_id || unref(fixedTenantId))) {
      errors.value.tenant_id = 'A organização é obrigatória'
    }
    if (!form.value.country_id) {
      errors.value.country_id = 'O país é obrigatório'
    }
    if (!form.value.zipcode?.trim()) {
      errors.value.zipcode = 'O CEP é obrigatório'
    }
    if (!form.value.address?.trim()) {
      errors.value.address = 'O endereço é obrigatório'
    }

    return Object.keys(errors.value).length === 0
  }

  // ─── Save ─────────────────────────────────────────────────────────────────
  const save = async (customerId) => {
    errorMessage.value = ''
    successMessage.value = ''

    if (!validateForm()) return false

    loading.value = true
    try {
      const data = {
        company_alias: form.value.company_alias,
        company_name: form.value.company_name,
        country_id: form.value.country_id,
        zipcode: form.value.zipcode,
        address: form.value.address,
      }
      // `tenant_id` só vai na criação — no update o backend o recusa (regra `missing`):
      // o cliente não troca de tenant.
      // o `company_doc` é proibido para o Manager no update (regra `missing`).
      if (!isEditing.value || unref(canEditCompanyDoc)) data.company_doc = form.value.company_doc
      const tenantId = form.value.tenant_id || unref(fixedTenantId)
      if (!isEditing.value && tenantId) data.tenant_id = tenantId
      if (form.value.phone) data.phone = form.value.phone
      if (form.value.site) data.site = form.value.site
      if (form.value.state) data.state = form.value.state
      if (form.value.city) data.city = form.value.city

      if (isEditing.value && customerId) {
        await customerService.update(customerId, data)
        successMessage.value = 'Cliente atualizado com sucesso!'
      } else {
        await customerService.create(data)
        successMessage.value = 'Cliente criado com sucesso!'
      }

      return true
    } catch (error) {
      if (error.response?.data?.errors) {
        errors.value = error.response.data.errors
        const firstError = Object.values(error.response.data.errors)[0]
        errorMessage.value = Array.isArray(firstError) ? firstError[0] : firstError
      } else if (error.response?.data?.message) {
        errorMessage.value = error.response.data.message
      } else if (error.response?.data?.error) {
        errorMessage.value = error.response.data.error
      } else {
        errorMessage.value = 'Erro ao salvar cliente. Tente novamente.'
      }
      return false
    } finally {
      loading.value = false
    }
  }

  // ─── Reset ────────────────────────────────────────────────────────────────
  const reset = () => {
    form.value = { ...initialForm }
    errors.value = {}
    errorMessage.value = ''
    successMessage.value = ''
    isEditing.value = false
  }

  return {
    form,
    errors,
    loading,
    errorMessage,
    successMessage,
    isEditing,
    validateForm,
    save,
    reset,
  }
}
