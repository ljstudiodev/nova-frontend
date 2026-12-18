<template>
  <div
    v-if="isOpen"
    class="fixed inset-0 bg-black bg-opacity-50 dark:bg-opacity-70 flex items-center justify-center z-50 p-4"
  >
    <div
      class="bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-500 rounded-lg shadow-xl dark:shadow-2xl dark:shadow-black/40 w-full max-w-xl overflow-hidden max-h-[90vh] flex flex-col"
    >
      <div class="modal-header relative text-white flex-shrink-0 p-6">
        <div class="noise-overlay"></div>
        <div class="relative z-10 flex items-center justify-between">
          <h2 class="text-xl font-bold drop-shadow-lg">
            {{ isEditing ? t('groups_manage.modal_edit_title') : t('groups_manage.modal_create_title') }}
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
        <div class="flex items-end gap-3">
          <div class="flex-1">
            <FormInput
              v-model="form.name"
              :icon="formIcons.users"
              :label="t('groups_manage.field_name')"
              :placeholder="t('groups_manage.field_name_placeholder')"
              :error="errors.name"
              required
            />
          </div>
          <button
            @click="handleSaveName"
            :disabled="loading"
            class="submit-button h-[52px] px-5 text-white rounded-md transition disabled:opacity-50 shadow-sm whitespace-nowrap"
          >
            {{ loading ? t('groups_manage.saving') : isEditing ? t('groups_manage.save') : t('groups_manage.add') }}
          </button>
        </div>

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

        <!-- Members management only makes sense once the group has an id -->
        <div v-if="!activeGroupId" class="text-sm text-zinc-500 dark:text-zinc-400 italic p-3 bg-white/60 dark:bg-zinc-700/50 rounded-md">
          {{ t('groups_manage.save_group_first_hint') }}
        </div>

        <template v-else>
          <div
            v-if="membersErrorMessage"
            class="text-red-700 dark:text-red-300 text-sm p-3 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-100 dark:border-red-800"
          >
            {{ membersErrorMessage }}
          </div>

          <!-- Current members -->
          <div>
            <p class="text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 mb-3">
              {{ t('groups_manage.field_members') }} ({{ currentMembersPagination.total }})
            </p>

            <div class="bg-white dark:bg-zinc-800 rounded-md shadow-sm divide-y divide-zinc-100 dark:divide-zinc-700">
              <p v-if="loadingMembers" class="p-4 text-sm text-zinc-500 dark:text-zinc-400">
                {{ t('groups_manage.loading_members') }}
              </p>
              <p v-else-if="currentMembers.length === 0" class="p-4 text-sm text-zinc-500 dark:text-zinc-400">
                {{ t('groups_manage.no_members_yet') }}
              </p>
              <div
                v-for="user in currentMembers"
                :key="user.id"
                class="flex items-center justify-between gap-3 px-4 py-2.5"
              >
                <div class="min-w-0">
                  <p class="text-sm text-zinc-800 dark:text-zinc-100 truncate">{{ user.name }}</p>
                  <p class="text-xs text-zinc-500 dark:text-zinc-400 truncate">{{ user.email }}</p>
                </div>
                <button
                  @click="handleRemove(user)"
                  :disabled="mutatingUserId === user.id"
                  class="text-xs font-medium text-red-600 dark:text-red-400 hover:underline disabled:opacity-50 whitespace-nowrap"
                >
                  {{ mutatingUserId === user.id ? t('groups_manage.saving') : t('groups_manage.remove_member') }}
                </button>
              </div>
            </div>

            <div v-if="currentMembersPagination.totalPages > 1" class="flex items-center justify-between mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
              <button
                type="button"
                class="hover:underline disabled:opacity-40 disabled:no-underline"
                :disabled="currentMembersPagination.currentPage === 1"
                @click="loadCurrentMembers(activeGroupId, currentMembersPagination.currentPage - 1)"
              >
                {{ t('groups_manage.pagination_prev') }}
              </button>
              <span>{{ currentMembersPagination.currentPage }} / {{ currentMembersPagination.totalPages }}</span>
              <button
                type="button"
                class="hover:underline disabled:opacity-40 disabled:no-underline"
                :disabled="currentMembersPagination.currentPage === currentMembersPagination.totalPages"
                @click="loadCurrentMembers(activeGroupId, currentMembersPagination.currentPage + 1)"
              >
                {{ t('groups_manage.pagination_next') }}
              </button>
            </div>
          </div>

          <!-- Add member -->
          <div>
            <p class="text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 mb-3">
              {{ t('groups_manage.add_member_title') }}
            </p>

            <FormInput
              v-model="searchQuery"
              :icon="formIcons.search"
              :label="t('groups_manage.search_members_placeholder')"
              class="mb-3"
              @input="handleDebouncedSearch"
            />

            <div class="bg-white dark:bg-zinc-800 rounded-md shadow-sm divide-y divide-zinc-100 dark:divide-zinc-700">
              <p v-if="loadingSearch" class="p-4 text-sm text-zinc-500 dark:text-zinc-400">
                {{ t('groups_manage.loading_members') }}
              </p>
              <p v-else-if="searchResults.length === 0" class="p-4 text-sm text-zinc-500 dark:text-zinc-400">
                {{ t('groups_manage.no_users_found') }}
              </p>
              <div
                v-for="user in searchResults"
                :key="user.id"
                class="flex items-center justify-between gap-3 px-4 py-2.5"
              >
                <div class="min-w-0">
                  <p class="text-sm text-zinc-800 dark:text-zinc-100 truncate">{{ user.name }}</p>
                  <p class="text-xs text-zinc-500 dark:text-zinc-400 truncate">{{ user.email }}</p>
                </div>
                <span v-if="isMemberOf(user, activeGroupId)" class="text-xs text-zinc-400 dark:text-zinc-500 whitespace-nowrap">
                  {{ t('groups_manage.already_member') }}
                </span>
                <button
                  v-else
                  @click="handleAdd(user)"
                  :disabled="mutatingUserId === user.id"
                  class="text-xs font-medium submit-text hover:underline disabled:opacity-50 whitespace-nowrap"
                >
                  {{ mutatingUserId === user.id ? t('groups_manage.saving') : t('groups_manage.add_member') }}
                </button>
              </div>
            </div>

            <div v-if="searchPagination.totalPages > 1" class="flex items-center justify-between mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
              <button
                type="button"
                class="hover:underline disabled:opacity-40 disabled:no-underline"
                :disabled="searchPagination.currentPage === 1"
                @click="searchUsers(searchPagination.currentPage - 1)"
              >
                {{ t('groups_manage.pagination_prev') }}
              </button>
              <span>{{ searchPagination.currentPage }} / {{ searchPagination.totalPages }}</span>
              <button
                type="button"
                class="hover:underline disabled:opacity-40 disabled:no-underline"
                :disabled="searchPagination.currentPage === searchPagination.totalPages"
                @click="searchUsers(searchPagination.currentPage + 1)"
              >
                {{ t('groups_manage.pagination_next') }}
              </button>
            </div>
          </div>
        </template>
        </div>
      </ModalBody>

      <div class="flex-shrink-0 flex items-center justify-end gap-3 p-6 border-t dark:border-none border-zinc-200 dark:border-zinc-600 bg-zinc-50 dark:bg-zinc-800">
        <button
          @click="handleClose"
          class="px-4 py-2 bg-zinc-200 dark:bg-zinc-600 hover:bg-zinc-300 dark:hover:bg-zinc-500 text-zinc-800 dark:text-zinc-100 rounded-lg transition shadow-sm"
        >
          {{ t('groups_manage.close') }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import ModalBody from '@/components/modals/ModalBody.vue'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { FormInput } from '@/components/forms'
import { formIcons } from '@/config/formIcons'
import { useTenantColors } from '@/composables/useTenantColors'
import { useGroupForm } from '@/composables/useGroupForm'
import { useGroupMembers } from '@/composables/useGroupMembers'

const { t } = useI18n()
const { primaryColor, secondaryColor } = useTenantColors()

const props = defineProps({
  isOpen: { type: Boolean, default: false },
  group: { type: Object, default: null },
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
} = useGroupForm(computed(() => props.group))

const {
  currentMembers,
  currentMembersPagination,
  loadingMembers,
  searchQuery,
  searchResults,
  searchPagination,
  loadingSearch,
  mutatingUserId,
  errorMessage: membersErrorMessage,
  loadCurrentMembers,
  searchUsers,
  isMemberOf,
  addMember,
  removeMember,
} = useGroupMembers()

// Tracks the group id members are managed for — starts from props.group and
// flips to the freshly-created id right after a successful create, without
// closing the modal, so the admin can add members in the same flow.
const activeGroupId = ref(props.group?.id ?? null)

let searchDebounce = null
const handleDebouncedSearch = () => {
  if (searchDebounce) clearTimeout(searchDebounce)
  searchDebounce = setTimeout(() => searchUsers(1), 400)
}

const loadMembersData = (groupId) => {
  loadCurrentMembers(groupId, 1)
  searchQuery.value = ''
  searchUsers(1)
}

watch(
  () => props.isOpen,
  (open) => {
    activeGroupId.value = props.group?.id ?? null
    if (open && activeGroupId.value) loadMembersData(activeGroupId.value)
  },
)

const handleClose = () => {
  reset()
  emit('close')
}

const handleSaveName = async () => {
  const isFirstSave = !activeGroupId.value
  const savedId = await save(activeGroupId.value ?? props.group?.id)
  if (!savedId) return

  activeGroupId.value = savedId
  emit('saved')
  if (isFirstSave) loadMembersData(savedId)
}

const handleAdd = async (user) => {
  await addMember(activeGroupId.value, user)
}

const handleRemove = async (user) => {
  await removeMember(activeGroupId.value, user)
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

.submit-text {
  color: v-bind('primaryColor');
}
</style>
