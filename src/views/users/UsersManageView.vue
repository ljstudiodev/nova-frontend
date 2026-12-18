<template>
  <div class="max-w-full mx-auto px-2 pb-2 min-h-screen bg-zinc-50 dark:bg-zinc-800">
    <PageHeader
      :title="t('users_manage.title')"
      :subtitle="t('users_manage.subtitle')"
      :show-breadcrumbs="true"
      :show-button="true"
      :button-text="t('users_manage.new')"
      @action-click="openModal()"
    />

    <p
      v-if="userScope"
      data-testid="users-scope-note"
      class="mb-4 text-sm text-zinc-500 dark:text-zinc-400"
    >
      {{ userScope === 'tenant' ? t('users_manage.scope_note_tenant') : t('users_manage.scope_note_customer') }}
    </p>

    <FilterBar
      layout="custom"
      custom-grid="grid-cols-1 md:grid-cols-[1fr_1fr_1fr_1fr_auto_auto]"
      :has-filters="hasActiveFilters"
      :clear-button-text="t('users_manage.clear')"
      show-date-range
      :date-range="filters.dateRange"
      @update:date-range="filters.dateRange = $event"
      @clear="clearFilters"
    >
      <FormInput
        v-model="filters.search"
        :label="t('users_manage.filter_name_email')"
        :placeholder="t('users_manage.search_placeholder')"
        @input="handleDebouncedSearch"
      />

      <FormSelect
        v-model="filters.role"
        :label="t('users_manage.filter_role')"
        :options="roleOptions"
        option-value="value"
        option-label="label"
        :placeholder="t('users_manage.filter_role_all')"
        @change="handleSearch"
      />

      <FormSelect
        v-model="filters.sortOrder"
        :label="t('users_manage.sort_by')"
        :options="sortOptions"
        option-value="value"
        option-label="label"
        :placeholder="t('users_manage.sort_select')"
        @change="handleSearch"
      />

    <template #actions>
      <div class="flex items-end justify-end">
        <ViewToggle v-model="viewMode" />
      </div>
    </template>
    </FilterBar>

    <LoadingSpinner v-if="isLoading" />

    <AlertBox v-else-if="error" variant="error" :message="error" />

    <template v-else>
      <DataTable
        v-if="viewMode === 'table'"
        :columns="columns"
        :data="filteredUsers"
        :empty-title="t('users_manage.empty_title')"
        :empty-description="
          hasActiveFilters
            ? t('users_manage.empty_description_filtered')
            : t('users_manage.empty_description_default')
        "
        :empty-action-text="t('users_manage.new')"
        @empty-action-click="openModal()"
      >
        <template #cell-avatar="{ item }">
          <div class="flex items-center justify-center">
            <div
              v-if="item.avatar || item.photo"
              class="w-9 h-9 rounded-full overflow-hidden border border-zinc-200 dark:border-zinc-600"
            >
              <img
                :src="item.avatar || item.photo"
                :alt="item.name"
                class="w-full h-full object-cover"
              />
            </div>
            <div
              v-else
              class="w-9 h-9 rounded-full flex items-center justify-center text-white text-sm font-bold"
              :style="{ backgroundColor: primaryColor }"
            >
              {{ getInitials(item.name) }}
            </div>
          </div>
        </template>

        <template #cell-name="{ item }">
          <div class="flex flex-col">
            <span class="text-sm font-medium text-zinc-900 dark:text-zinc-100">
              {{ item.name }}
            </span>
            <span class="text-xs text-zinc-500 dark:text-zinc-400">
              {{ item.email }}
            </span>
          </div>
        </template>

        <template #cell-roles="{ value }">
          <span
            class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
            :class="getRoleBadgeClass(value?.[0]?.name)"
          >
            {{ value?.[0]?.name || t('users_manage.role_default') }}
          </span>
        </template>

        <template #cell-professional_register="{ value }">
          <span v-if="value" class="text-sm font-mono text-zinc-700 dark:text-zinc-300">
            {{ value }}
          </span>
          <span v-else class="text-xs text-zinc-400 dark:text-zinc-500">—</span>
        </template>

        <template #cell-voucher="{ value }">
          <span
            v-if="value"
            class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-mono font-medium bg-zinc-100 dark:bg-zinc-700 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-600"
          >
            {{ value }}
          </span>
          <span v-else class="text-xs text-zinc-400 dark:text-zinc-500">—</span>
        </template>

        <template #cell-is_contact_public="{ value }">
          <span
            class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium"
            :class="
              value
                ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                : 'bg-zinc-100 text-zinc-500 dark:bg-zinc-700 dark:text-zinc-400'
            "
          >
            <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                v-if="value"
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064"
              />
              <path
                v-else
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M3 3l18 18"
              />
            </svg>
            {{ value ? t('users_manage.contact_public') : t('users_manage.contact_private') }}
          </span>
        </template>

        <template #cell-status="{ item }">
          <span
            class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium"
            :class="
              item.is_active !== false
                ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
                : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-700 dark:text-zinc-400'
            "
          >
            <span
              class="w-1.5 h-1.5 rounded-full"
              :class="item.is_active !== false ? 'bg-green-500' : 'bg-zinc-400'"
            ></span>
            {{ item.is_active !== false ? t('users_manage.status_active') : t('users_manage.status_inactive') }}
          </span>
        </template>

        <template #cell-created_at="{ value }">
          <span class="text-sm text-zinc-600 dark:text-zinc-300">
            {{ formatDate(value) }}
          </span>
        </template>

        <template #cell-actions="{ item }">
          <TableActions
            :item="item"
            :show-view="false"
            :show-edit="canManage(item)"
            :show-delete="canManage(item)"
            @edit="openModal(item)"
            @delete="confirmDelete(item)"
          />
        </template>
      </DataTable>

      <div v-else>
        <div
          v-if="filteredUsers.length > 0"
          class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-4"
        >
          <UserCard
            v-for="user in filteredUsers"
            :key="user.id"
            :user="user"
            :manageable="canManage(user)"
            @click="canManage(user) && openModal(user)"
            @edit="openModal"
            @delete="confirmDelete"
          />
        </div>

        <EmptyState
          v-else
          :title="t('users_manage.empty_title')"
          :description="
            hasActiveFilters
              ? t('users_manage.empty_description_filtered')
              : t('users_manage.empty_description_default')
          "
        >
          <template #actions>
            <BaseButton variant="primary" @click="openModal()">
              {{ t('users_manage.new') }}
            </BaseButton>
          </template>
        </EmptyState>
      </div>
    </template>

    <UserModal
      :is-open="isModalOpen"
      :user="selectedUser"
      @close="closeModal"
      @saved="handleUserSaved"
    />

    <ConfirmModal
      v-model="showDeleteModal"
      :title="t('users_manage.confirm_delete_title')"
      :confirm-text="t('users_manage.delete')"
      :cancel-text="t('users_manage.cancel')"
      :loading="isDeletingUser"
      @confirm="handleDelete"
      @cancel="showDeleteModal = false"
    >
      {{ t('users_manage.confirm_delete_message', { name: userToDelete?.name }) }}
    </ConfirmModal>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { PageHeader } from '@/components/headers'
import { FormInput, FormSelect, FilterBar } from '@/components/forms'
import { ViewToggle } from '@/components/forms'
import { BaseButton } from '@/components/buttons'
import { LoadingSpinner, AlertBox, EmptyState } from '@/components/feedback'
import { DataTable, TableActions } from '@/components/tables'
import { ConfirmModal, UserModal } from '@/components/modals'
import { UserCard } from '@/components/cards'
import { useTenantColors } from '@/composables/useTenantColors'
import { useToast } from '@/composables/useToast'
import { useListManager } from '@/composables/useListManager'
import { useUsersData } from '@/composables/useUsersData'
import { useUserPermissions } from '@/composables/useUserPermissions'
import { useAuthStore } from '@/stores/auth.store'
import { getInitials, formatDate } from '@/lib/utils'

const { t } = useI18n()
const { primaryColor } = useTenantColors()
const toast = useToast()
const authStore = useAuthStore()
const { canManage, userScope } = useUserPermissions({ authStore })

const initialFilters = {
  search: '',
  role: '',
  sortOrder: '',
  dateRange: null,
}

const {
  items: users,
  isLoading,
  error,
  viewMode,
  filters,
  hasActiveFilters,
  isModalOpen,
  selectedItem: selectedUser,
  showDeleteModal,
  itemToDelete: userToDelete,
  isDeleting: isDeletingUser,
  debouncedSearch,
  clearFilters: resetFilters,
  openModal,
  closeModal,
  confirmDelete,
} = useListManager(initialFilters, { defaultViewMode: 'table' })

const { fetchUsers, deleteUser } = useUsersData({ users, isLoading, error, toast, t })

const roleOptions = [
  { value: '', label: t('users_manage.role_all') },
  { value: 'Admin', label: 'Admin' },
  { value: 'Developer', label: 'Developer' },
  { value: 'Trainer', label: t('users_manage.role_trainer') },
  { value: 'Student', label: t('users_manage.role_student') },
  { value: 'Manager', label: 'Manager' },
  { value: 'Director', label: t('users_manage.role_director') },
]

const sortOptions = [
  { value: '', label: t('users_manage.sort_default') },
  { value: 'nome-asc', label: t('users_manage.sort_name_asc') },
  { value: 'nome-desc', label: t('users_manage.sort_name_desc') },
  { value: 'data', label: t('users_manage.sort_recent') },
]

const columns = [
  { key: 'avatar', label: '', align: 'center', width: '4%' },
  { key: 'name', label: t('users_manage.col_user'), align: 'left', width: '20%' },
  { key: 'roles', label: t('users_manage.col_role'), align: 'center', width: '10%' },
  { key: 'professional_register', label: t('users_manage.col_professional_register'), align: 'left', width: '13%' },
  { key: 'voucher', label: t('users_manage.col_voucher'), align: 'left', width: '11%' },
  { key: 'is_contact_public', label: t('users_manage.col_contact_public'), align: 'center', width: '11%' },
  { key: 'status', label: t('users_manage.col_status'), align: 'center', width: '10%' },
  { key: 'created_at', label: t('users_manage.col_created_at'), align: 'left', width: '11%' },
  { key: 'actions', label: t('users_manage.col_actions'), align: 'right', width: '10%' },
]

const filteredUsers = computed(() => {
  let result = [...users.value]

  if (filters.value.search) {
    const query = filters.value.search.toLowerCase()
    result = result.filter(
      (user) =>
        user.name?.toLowerCase().includes(query) ||
        user.email?.toLowerCase().includes(query),
    )
  }

  if (filters.value.role) {
    result = result.filter((user) => user.roles?.[0]?.name === filters.value.role)
  }

  if (filters.value.dateRange?.length === 2) {
    const from = new Date(filters.value.dateRange[0])
    from.setHours(0, 0, 0, 0)
    const to = new Date(filters.value.dateRange[1])
    to.setHours(23, 59, 59, 999)
    result = result.filter((user) => {
      if (!user.created_at) return true
      const d = new Date(user.created_at)
      return d >= from && d <= to
    })
  }

  if (filters.value.sortOrder === 'nome-asc') {
    result.sort((a, b) => (a.name || '').localeCompare(b.name || ''))
  } else if (filters.value.sortOrder === 'nome-desc') {
    result.sort((a, b) => (b.name || '').localeCompare(a.name || ''))
  } else if (filters.value.sortOrder === 'data') {
    result.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
  }

  return result
})

// Filtering is entirely local (computed), debounce does nothing server-side
const handleDebouncedSearch = () => debouncedSearch(() => {})

const clearFilters = () => resetFilters()

const handleUserSaved = () => {
  fetchUsers()
  closeModal()
}

const handleDelete = async () => {
  isDeletingUser.value = true
  try {
    await deleteUser(userToDelete.value.id)
    await fetchUsers()
    showDeleteModal.value = false
    userToDelete.value = null
  } catch {
    // error already toasted inside deleteUser
  } finally {
    isDeletingUser.value = false
  }
}

const getRoleBadgeClass = (roleName) => {
  const r = (roleName || '').toLowerCase()
  if (r === 'admin') return 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300'
  if (r === 'developer') return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
  if (r === 'trainer') return 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300'
  if (r === 'student') return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
  if (r === 'manager') return 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-300'
  if (r === 'director') return 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300'
  return 'bg-zinc-100 text-zinc-600 dark:bg-zinc-700 dark:text-zinc-300'
}

onMounted(() => {
  fetchUsers()
})
</script>
