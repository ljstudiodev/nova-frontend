<template>
  <div
    v-if="isOpen"
    class="fixed inset-0 bg-black bg-opacity-50 dark:bg-opacity-70 flex items-center justify-center z-50 p-4"
  >
    <div
      class="bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-500 rounded-lg shadow-xl dark:shadow-2xl dark:shadow-black/40 w-full max-w-2xl overflow-hidden max-h-[90vh] flex flex-col"
    >
      <div class="modal-header relative text-white flex-shrink-0 p-6">
        <div class="noise-overlay"></div>
        <div class="relative z-10 flex items-center justify-between">
          <h2 class="text-xl font-bold drop-shadow-lg">
            {{ isEditing ? t('customers_manage.modal_edit_title') : t('customers_manage.modal_create_title') }}
          </h2>
          <button @click="handleClose" class="text-white/80 hover:text-white transition">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      <ModalBody>
        <div class="p-6 space-y-4">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormInput
            v-model="form.company_alias"
            :icon="formIcons.tag"
            :label="t('customers_manage.field_company_alias')"
            :placeholder="t('customers_manage.field_company_alias_placeholder')"
            :error="errors.company_alias"
            required
          />
          <FormInput
            v-model="form.company_name"
            :icon="formIcons.building"
            :label="t('customers_manage.field_company_name')"
            :placeholder="t('customers_manage.field_company_name_placeholder')"
            :error="errors.company_name"
            required
          />
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormInput
            v-model="form.company_doc"
            :icon="formIcons.idCard"
            :label="t('customers_manage.field_company_doc')"
            :placeholder="t('customers_manage.field_company_doc_placeholder')"
            :error="errors.company_doc"
            :hint="canEditCompanyDoc ? '' : t('customers_manage.field_company_doc_locked')"
            :disabled="!canEditCompanyDoc"
            :required="canEditCompanyDoc"
          />
          <FormSelect
            v-if="canPickTenant"
            v-model="form.tenant_id"
            :icon="formIcons.globe"
            :options="tenants"
            :label="t('customers_manage.field_tenant')"
            :placeholder="t('customers_manage.field_tenant_placeholder')"
            :error="errors.tenant_id"
            :hint="isEditing ? t('customers_manage.field_tenant_locked') : ''"
            :required="!isEditing"
            :disabled="tenantsLoading || isEditing"
            searchable
          />
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormInput
            v-model="form.phone"
            :icon="formIcons.phone"
            :label="t('customers_manage.field_phone')"
            :placeholder="t('customers_manage.field_phone_placeholder')"
            :error="errors.phone"
          />
          <FormInput
            v-model="form.site"
            :icon="formIcons.link"
            :label="t('customers_manage.field_site')"
            :placeholder="t('customers_manage.field_site_placeholder')"
            :error="errors.site"
          />
        </div>

        <FormInput
          v-model="form.address"
          :icon="formIcons.mapPin"
          :label="t('customers_manage.field_address')"
          :placeholder="t('customers_manage.field_address_placeholder')"
          :error="errors.address"
          required
        />

        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <FormSelect
            v-model="form.country_id"
            :icon="formIcons.flag"
            :options="countries"
            :label="t('customers_manage.field_country')"
            :placeholder="t('customers_manage.field_country_placeholder')"
            :error="errors.country_id"
            searchable
            required
          />
          <FormInput
            v-model="form.state"
            :icon="formIcons.mapPin"
            :label="t('customers_manage.field_state')"
            :placeholder="t('customers_manage.field_state_placeholder')"
            :error="errors.state"
          />
          <FormInput
            v-model="form.city"
            :icon="formIcons.building"
            :label="t('customers_manage.field_city')"
            :placeholder="t('customers_manage.field_city_placeholder')"
            :error="errors.city"
          />
        </div>

        <FormInput
          v-model="form.zipcode"
          :icon="formIcons.hash"
          :label="t('customers_manage.field_zipcode')"
          :placeholder="t('customers_manage.field_zipcode_placeholder')"
          :error="errors.zipcode"
          required
        />

        <div
          v-if="errorMessage"
          class="text-red-700 dark:text-red-300 text-sm p-3 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-100 dark:border-red-800"
        >
          {{ errorMessage }}
        </div>

        <div
          v-if="successMessage"
          class="text-green-700 dark:text-green-300 text-sm p-3 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-100 dark:border-green-800"
        >
          {{ successMessage }}
        </div>
        </div>
      </ModalBody>

      <div class="flex-shrink-0 flex items-center justify-end gap-3 p-6 border-t dark:border-none border-zinc-200 dark:border-zinc-600 bg-zinc-50 dark:bg-zinc-800">
        <button
          @click="handleClose"
          :disabled="loading"
          class="px-4 py-2 bg-zinc-200 dark:bg-zinc-600 hover:bg-zinc-300 dark:hover:bg-zinc-500 text-zinc-800 dark:text-zinc-100 rounded-lg transition disabled:opacity-50 shadow-sm"
        >
          {{ t('customers_manage.cancel') }}
        </button>
        <button
          @click="handleSave"
          :disabled="loading"
          class="submit-button px-4 py-2 text-white rounded-lg transition disabled:opacity-50 shadow-sm"
        >
          {{ loading ? t('customers_manage.saving') : isEditing ? t('customers_manage.save') : t('customers_manage.add') }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import ModalBody from '@/components/modals/ModalBody.vue'
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { FormInput, FormSelect } from '@/components/forms'
import { formIcons } from '@/config/formIcons'
import { useTenantColors } from '@/composables/useTenantColors'
import { useCustomerForm } from '@/composables/useCustomerForm'
import tenantService from '@/services/tenant.service'
import countryService from '@/services/country.service'
import { useAuthStore } from '@/stores/auth.store'
import { useCustomerPermissions } from '@/composables/useCustomerPermissions'

const { t } = useI18n()
const authStore = useAuthStore()
// Director cria no próprio tenant (sem seletor) e Manager não altera o company_doc.
const { canPickTenant, canEditCompanyDoc, fixedTenantId } = useCustomerPermissions({ authStore })
const { primaryColor, secondaryColor } = useTenantColors()

const props = defineProps({
  isOpen: { type: Boolean, default: false },
  customer: { type: Object, default: null },
})

const emit = defineEmits(['close', 'saved'])

const {
  form,
  errors,
  loading,
  errorMessage,
  successMessage,
  isEditing,
  save,
  reset,
} = useCustomerForm(computed(() => props.customer), { fixedTenantId, canEditCompanyDoc })

const tenants = ref([])
const tenantsLoading = ref(false)
const countries = ref([])

// países vêm de `GET /countries` (rota pública do backend).
const loadCountries = async () => {
  try {
    const data = await countryService.list()
    const list = data?.data || data || []
    countries.value = Array.isArray(list) ? list : []
  } catch {
    countries.value = []
  }
}

const loadTenants = async () => {
  // `tenants/list` é restrito a Admin/Developer — os demais perfis nem têm o seletor.
  if (!canPickTenant.value) return
  tenantsLoading.value = true
  try {
    const data = await tenantService.list()
    tenants.value = data?.data || data || []
  } catch {
    tenants.value = []
  } finally {
    tenantsLoading.value = false
  }
}

const loadReferenceData = () => Promise.all([loadCountries(), loadTenants()])

watch(
  () => props.isOpen,
  (open) => {
    if (open) loadReferenceData()
  },
)

onMounted(() => {
  if (props.isOpen) loadReferenceData()
})

const handleClose = () => {
  reset()
  emit('close')
}

const handleSave = async () => {
  const ok = await save(props.customer?.id)
  if (ok) {
    emit('saved')
    handleClose()
  }
}
</script>

<style scoped>
.modal-header {
  position: relative;
  background-color: v-bind('primaryColor');
}

.noise-overlay {
  position: absolute;
  inset: 0;
  background-image: url("data:image/svg+xml,%3Csvg width='100' height='100' xmlns='http://www.w3.org/2000/svg'%3E%3Cdefs%3E%3Cpattern id='grain' x='0' y='0' width='100' height='100' patternUnits='userSpaceOnUse'%3E%3Ccircle cx='25' cy='25' r='1.5' fill='rgba(255,255,255,0.04)'/%3E%3Ccircle cx='75' cy='25' r='1' fill='rgba(0,0,0,0.03)'/%3E%3Ccircle cx='50' cy='50' r='1.2' fill='rgba(255,255,255,0.03)'/%3E%3Ccircle cx='25' cy='75' r='1' fill='rgba(0,0,0,0.02)'/%3E%3Ccircle cx='75' cy='75' r='1.5' fill='rgba(255,255,255,0.04)'/%3E%3C/pattern%3E%3C/defs%3E%3Crect width='100' height='100' fill='url(%23grain)'/%3E%3C/svg%3E");
  pointer-events: none;
}

.submit-button {
  background: v-bind('primaryColor');
}

.submit-button:hover:not(:disabled) {
  filter: brightness(0.92);
}
</style>
