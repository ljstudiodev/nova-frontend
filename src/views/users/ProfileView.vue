<template>
  <div class="max-w-full mx-auto px-2 pb-2 min-h-screen bg-zinc-50 dark:bg-zinc-800">
    <PageHeader
      :title="t('profile.title')"
      :subtitle="t('profile.subtitle')"
      :show-breadcrumbs="true"
    />

    <!-- Tabs -->
    <div
      class="w-full bg-white dark:bg-zinc-700 rounded-lg shadow-md border border-zinc-200 dark:border-zinc-600 overflow-hidden mb-6"
      data-testid="profile-tabs"
    >
      <nav class="flex w-full" role="tablist">
        <button
          v-for="tab in tabs"
          :key="tab.id"
          type="button"
          role="tab"
          :data-testid="`tab-${tab.id}`"
          :aria-selected="activeTab === tab.id"
          class="flex flex-1 items-center justify-center gap-2 px-4 py-3.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap"
          :class="
            activeTab === tab.id
              ? 'tab-active border-current'
              : 'border-transparent text-zinc-500 dark:text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:border-zinc-300 dark:hover:border-zinc-500'
          "
          @click="activeTab = tab.id"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" :d="tab.icon" />
          </svg>
          {{ t(tab.label) }}
        </button>
      </nav>
    </div>

    <div class="space-y-6">
      <!-- Informações Pessoais -->
      <div
        v-show="activeTab === 'personal'"
        class="bg-white dark:bg-zinc-700 rounded-lg shadow-md border border-zinc-200 dark:border-zinc-600 overflow-hidden"
      >
        <div class="px-6 py-4 border-b border-zinc-200 dark:border-zinc-600">
          <h2 class="text-lg font-semibold text-zinc-800 dark:text-zinc-100">
            {{ t('profile.personal_info') }}
          </h2>
          <p class="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
            {{ t('profile.personal_info_hint') }}
          </p>
        </div>

        <div class="p-6">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <!-- Nome -->
            <InlineField
              :label="t('profile.field_name')"
              :value="form.name"
              :is-editing="editingField === 'name'"
              :is-saving="fieldSaving === 'name'"
              :just-saved="savedField === 'name'"
              :error="errors.name"
              :required="true"
              @edit="startEdit('name', form.name)"
              @save="saveField('name')"
              @cancel="cancelEdit"
            >
              <input
                ref="nameInputRef"
                v-model="tempValue"
                type="text"
                class="field-input"
                :placeholder="t('profile.placeholder_name')"
                @keydown.enter="saveField('name')"
                @keydown.esc="cancelEdit"
              />
            </InlineField>

            <!-- Email -->
            <InlineField
              :label="t('profile.field_email')"
              :value="form.email"
              :is-editing="editingField === 'email'"
              :is-saving="fieldSaving === 'email'"
              :just-saved="savedField === 'email'"
              :error="errors.email"
              :required="true"
              @edit="startEdit('email', form.email)"
              @save="saveField('email')"
              @cancel="cancelEdit"
            >
              <input
                ref="emailInputRef"
                v-model="tempValue"
                type="email"
                class="field-input"
                :placeholder="t('profile.placeholder_email')"
                @keydown.enter="saveField('email')"
                @keydown.esc="cancelEdit"
              />
            </InlineField>

            <!-- Telefone -->
            <InlineField
              :label="t('profile.field_phone')"
              :value="form.phone || '—'"
              :is-editing="editingField === 'phone'"
              :is-saving="fieldSaving === 'phone'"
              :just-saved="savedField === 'phone'"
              :error="errors.phone"
              @edit="startEdit('phone', form.phone)"
              @save="saveField('phone')"
              @cancel="cancelEdit"
            >
              <input
                ref="phoneInputRef"
                v-model="tempValue"
                v-maska
                data-maska="(##) #####-####"
                type="text"
                class="field-input"
                placeholder="(11) 99999-9999"
                @keydown.enter="saveField('phone')"
                @keydown.esc="cancelEdit"
              />
            </InlineField>

            <!-- CPF -->
            <InlineField
              :label="t('profile.field_cpf')"
              :value="form.user_doc || '—'"
              :is-editing="editingField === 'user_doc'"
              :is-saving="fieldSaving === 'user_doc'"
              :just-saved="savedField === 'user_doc'"
              :error="errors.user_doc"
              @edit="startEdit('user_doc', form.user_doc)"
              @save="saveField('user_doc')"
              @cancel="cancelEdit"
            >
              <input
                ref="userDocInputRef"
                v-model="tempValue"
                v-maska
                data-maska="###.###.###-##"
                type="text"
                class="field-input"
                placeholder="000.000.000-00"
                @keydown.enter="saveField('user_doc')"
                @keydown.esc="cancelEdit"
              />
            </InlineField>
          </div>
        </div>
      </div>

      <!-- Assinatura (instrutor/supervisor) -->
      <div
        v-if="showSignature"
        v-show="activeTab === 'personal'"
        data-testid="signature-section"
        class="bg-white dark:bg-zinc-700 rounded-lg shadow-md border border-zinc-200 dark:border-zinc-600 overflow-hidden"
      >
        <div class="px-6 py-4 border-b border-zinc-200 dark:border-zinc-600">
          <h2 class="text-lg font-semibold text-zinc-800 dark:text-zinc-100">{{ t('signature.title') }}</h2>
          <p class="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">{{ t('signature.description') }}</p>
        </div>

        <div class="p-6 space-y-4">
          <SignatureUpload
            :preview="signaturePreview"
            :error="signatureError"
            :disabled="signatureSaving"
            @select="selectSignature"
            @clear="clearSignature"
          />
          <p class="text-xs text-zinc-500 dark:text-zinc-400">{{ t('signature.kept_hint') }}</p>

          <div class="flex justify-end">
            <button
              type="button"
              data-testid="signature-save"
              :disabled="!signatureDirty || signatureSaving"
              class="save-btn inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm hover:shadow-md"
              @click="saveSignature"
            >
              {{ signatureSaving ? t('signature.saving') : signatureJustSaved ? t('signature.saved') : t('signature.save') }}
            </button>
          </div>
        </div>
      </div>

      <!-- Alterar Senha -->
      <div
        v-show="activeTab === 'personal'"
        class="bg-white dark:bg-zinc-700 rounded-lg shadow-md border border-zinc-200 dark:border-zinc-600 overflow-hidden"
      >
        <div class="px-6 py-4 border-b border-zinc-200 dark:border-zinc-600">
          <h2 class="text-lg font-semibold text-zinc-800 dark:text-zinc-100">{{ t('profile.change_password') }}</h2>
          <p class="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
            {{ t('profile.change_password_hint') }}
          </p>
        </div>

        <form @submit.prevent="savePassword" class="p-6">
          <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
            <FormInput
              v-model="passwordForm.current_password"
              id="current_password"
              :label="t('profile.current_password')"
              type="password"
              placeholder="••••••••"
              :error="errors.current_password"
            />
            <FormInput
              v-model="passwordForm.new_password"
              id="new_password"
              :label="t('profile.new_password')"
              type="password"
              placeholder="••••••••"
              :hint="t('profile.password_hint')"
              :error="errors.new_password"
            />
            <FormInput
              v-model="passwordForm.new_password_confirmation"
              id="new_password_confirmation"
              :label="t('profile.confirm_password')"
              type="password"
              placeholder="••••••••"
              :error="errors.new_password_confirmation"
            />
          </div>

          <div class="flex justify-end mt-6">
            <button
              type="submit"
              :disabled="passwordSaving"
              class="save-btn inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm hover:shadow-md"
            >
              <svg v-if="passwordSaving" class="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              <svg v-else-if="passwordJustSaved" class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7" />
              </svg>
              {{ passwordSaving ? t('profile.saving') : passwordJustSaved ? t('profile.saved') : t('profile.change_password_btn') }}
            </button>
          </div>
        </form>
      </div>

      <!-- Minhas Preferências -->
      <div
        v-show="activeTab === 'preferences'"
        data-testid="my-preferences"
        class="bg-white dark:bg-zinc-700 rounded-lg shadow-md border border-zinc-200 dark:border-zinc-600 overflow-hidden"
      >
        <div class="px-6 py-4 border-b border-zinc-200 dark:border-zinc-600">
          <h2 class="text-lg font-semibold text-zinc-800 dark:text-zinc-100">
            {{ t('profile.preferences_title') }}
          </h2>
          <p class="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
            {{ t('profile.preferences_hint') }}
          </p>
        </div>

        <div class="p-6 space-y-6">
          <div v-if="prefsLoading" class="flex justify-center py-6">
            <div class="animate-spin rounded-full h-7 w-7 border-b-2 border-red-600"></div>
          </div>

          <template v-else>
            <div>
              <p class="text-sm font-semibold text-zinc-700 dark:text-zinc-200 mb-3">
                {{ t('profile.preferences_training_types') }}
              </p>
              <div v-if="prefTrainingTypes.length" class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                <label
                  v-for="tt in prefTrainingTypes"
                  :key="tt.value"
                  class="flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors"
                  :class="selectedPrefTypes.includes(tt.value)
                    ? 'pref-selected'
                    : 'bg-zinc-50 dark:bg-zinc-800/50 border-zinc-200 dark:border-zinc-600 hover:bg-zinc-100 dark:hover:bg-zinc-800'"
                >
                  <input type="checkbox" :value="tt.value" v-model="selectedPrefTypes" class="sr-only" />
                  <span class="text-sm font-medium text-zinc-700 dark:text-zinc-200">{{ tt.label }}</span>
                </label>
              </div>
              <p v-else class="text-sm text-zinc-400">{{ t('profile.preferences_empty') }}</p>
            </div>

            <div>
              <p class="text-sm font-semibold text-zinc-700 dark:text-zinc-200 mb-3">
                {{ t('profile.preferences_entities') }}
              </p>
              <div v-if="prefEntities.length" class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                <label
                  v-for="entity in prefEntities"
                  :key="entity.id"
                  class="flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors"
                  :class="selectedPrefEntities.includes(entity.id)
                    ? 'pref-selected'
                    : 'bg-zinc-50 dark:bg-zinc-800/50 border-zinc-200 dark:border-zinc-600 hover:bg-zinc-100 dark:hover:bg-zinc-800'"
                >
                  <input type="checkbox" :value="entity.id" v-model="selectedPrefEntities" class="sr-only" />
                  <span class="text-sm font-medium text-zinc-700 dark:text-zinc-200">{{ entity.name }}</span>
                </label>
              </div>
              <p v-else class="text-sm text-zinc-400">{{ t('profile.preferences_empty') }}</p>
            </div>

            <p
              v-if="prefsError"
              class="text-sm text-red-700 dark:text-red-400 p-3 bg-red-50 dark:bg-red-950/30 rounded-lg border border-red-200 dark:border-red-900/50"
            >
              {{ prefsError }}
            </p>

            <div class="flex justify-end">
              <button
                type="button"
                data-testid="save-preferences"
                :disabled="prefsSaving || !prefsDirty"
                class="save-btn inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm hover:shadow-md"
                @click="savePreferences"
              >
                {{
                  prefsSaving
                    ? t('profile.saving')
                    : prefsJustSaved && !prefsDirty
                      ? t('profile.saved')
                      : t('profile.preferences_save')
                }}
              </button>
            </div>
          </template>
        </div>
      </div>

      <!-- Social: quem eu sigo -->
      <div
        v-show="activeTab === 'social'"
        data-testid="my-following"
        class="bg-white dark:bg-zinc-700 rounded-lg shadow-md border border-zinc-200 dark:border-zinc-600 overflow-hidden"
      >
        <div class="px-6 py-4 border-b border-zinc-200 dark:border-zinc-600">
          <h2 class="text-lg font-semibold text-zinc-800 dark:text-zinc-100">
            {{ t('profile.social_title') }}
          </h2>
          <p class="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
            {{ t('profile.social_hint') }}
          </p>
        </div>

        <div class="p-6">
          <div v-if="followingLoading" class="flex justify-center py-6">
            <div class="animate-spin rounded-full h-7 w-7 border-b-2 border-red-600"></div>
          </div>

          <p
            v-else-if="followingError"
            class="text-sm text-red-700 dark:text-red-400 p-3 bg-red-50 dark:bg-red-950/30 rounded-lg border border-red-200 dark:border-red-900/50"
          >
            {{ followingError }}
          </p>

          <p
            v-else-if="!following.length"
            data-testid="following-empty"
            class="text-sm text-zinc-500 dark:text-zinc-400 text-center py-6"
          >
            {{ t('profile.following_empty') }}
          </p>

          <template v-else>
            <p
              v-if="followingActionError"
              class="mb-4 text-sm text-red-700 dark:text-red-400 p-3 bg-red-50 dark:bg-red-950/30 rounded-lg border border-red-200 dark:border-red-900/50"
            >
              {{ followingActionError }}
            </p>

            <ul class="divide-y divide-zinc-200 dark:divide-zinc-600">
              <li
                v-for="person in following"
                :key="person.id"
                data-testid="following-item"
                class="flex items-center gap-4 py-3"
              >
                <div
                  class="avatar w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0"
                >
                  {{ getInitials(person.name) }}
                </div>
                <div class="min-w-0 flex-1">
                  <p class="text-sm font-semibold text-zinc-800 dark:text-zinc-100 truncate">
                    {{ person.name }}
                  </p>
                  <p class="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                    {{ reasonLabel(person.reason) || person.email }}
                  </p>
                </div>
                <span
                  v-if="person.isAutomatic"
                  class="text-xs font-medium px-2.5 py-1 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400"
                >
                  {{ t('profile.following_mandatory') }}
                </span>
                <button
                  v-else
                  type="button"
                  data-testid="unfollow-btn"
                  :disabled="removingId !== null"
                  class="text-sm font-medium px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-500 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  @click="unfollow(person.id)"
                >
                  {{
                    removingId === person.id
                      ? t('profile.following_unfollowing')
                      : t('profile.following_unfollow')
                  }}
                </button>
              </li>
            </ul>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { vMaska } from 'maska/vue'
import { PageHeader } from '@/components/headers'
import { FormInput, InlineField, SignatureUpload } from '@/components/forms'
import { useAuthStore } from '@/stores/auth.store'
import { useToast } from '@/composables/useToast'
import { useTenantColors } from '@/composables/useTenantColors'
import { useProfileEditor } from '@/composables/useProfileEditor'
import { useMyPreferences } from '@/composables/useMyPreferences'
import { useFollowing } from '@/composables/useFollowing'
import { useSignatureUpload } from '@/composables/useSignatureUpload'
import userService from '@/services/user.service'
import { canHaveSignature } from '@/lib/signatureImage'
import { getInitials } from '@/lib/utils'

const { t, te } = useI18n()

// ─── Setup ────────────────────────────────────────────────────────────────────
const authStore = useAuthStore()
const toast = useToast()
const { primaryColor } = useTenantColors()

const {
  form,
  errors,
  passwordForm,
  editingField,
  tempValue,
  fieldSaving,
  savedField,
  nameInputRef,
  emailInputRef,
  phoneInputRef,
  userDocInputRef,
  passwordSaving,
  passwordJustSaved,
  loadUser,
  startEdit,
  cancelEdit,
  saveField,
  savePassword,
} = useProfileEditor(authStore, t, (msg) => toast.error(msg))

const {
  loading: prefsLoading,
  saving: prefsSaving,
  justSaved: prefsJustSaved,
  error: prefsError,
  trainingTypes: prefTrainingTypes,
  entities: prefEntities,
  selectedTrainingTypes: selectedPrefTypes,
  selectedEntityIds: selectedPrefEntities,
  isDirty: prefsDirty,
  load: loadPreferences,
  save: savePreferences,
} = useMyPreferences({ authStore, t })

const {
  loading: followingLoading,
  error: followingError,
  actionError: followingActionError,
  removingId,
  following,
  ensureLoaded: loadFollowing,
  unfollow,
} = useFollowing({ authStore, t })

// ─── Assinatura (instrutor/supervisor) ────────────────────────────────────────
const showSignature = computed(() => canHaveSignature(authStore.role))
const {
  preview: signaturePreview,
  errorKey: signatureErrorKey,
  errorMessage: signatureErrorMessage,
  saving: signatureSaving,
  justSaved: signatureJustSaved,
  isDirty: signatureDirty,
  select: selectSignature,
  clear: clearSignature,
  submit: saveSignature,
} = useSignatureUpload({ save: (signature) => userService.update(authStore.user.id, { signature }) })
const signatureError = computed(
  () => signatureErrorMessage.value || (signatureErrorKey.value ? t(signatureErrorKey.value) : ''),
)

// ─── Tabs (kept in ?tab= so a reload / shared link lands on the same tab) ─────
const route = useRoute()
const router = useRouter()

// Reasons are enum codes from the API; unknown ones show nothing (falls back to e-mail)
const reasonLabel = (reason) =>
  reason && te(`profile.following_reasons.${reason}`) ? t(`profile.following_reasons.${reason}`) : ''

const tabs = [
  {
    id: 'personal',
    label: 'profile.tab_personal',
    icon: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z',
  },
  {
    id: 'preferences',
    label: 'profile.tab_preferences',
    icon: 'M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z',
  },
  {
    id: 'social',
    label: 'profile.tab_social',
    icon: 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z',
  },
]
const tabIds = tabs.map((tab) => tab.id)
const activeTab = ref(tabIds.includes(route.query.tab) ? route.query.tab : 'personal')

watch(activeTab, (tab) => {
  router.replace({ query: { ...route.query, tab } })
  if (tab === 'social') loadFollowing()
})

// ─── Init ─────────────────────────────────────────────────────────────────────
onMounted(() => {
  loadUser()
  loadPreferences()
  if (activeTab.value === 'social') loadFollowing()
})
</script>

<style scoped>
.save-btn {
  background-color: v-bind('primaryColor');
}

.save-btn:hover:not(:disabled) {
  filter: brightness(0.9);
}

.tab-active {
  color: v-bind('primaryColor');
}

.avatar {
  background-color: v-bind('primaryColor');
}

.pref-selected {
  background-color: color-mix(in srgb, v-bind('primaryColor') 10%, transparent);
  border-color: v-bind('primaryColor');
  color: v-bind('primaryColor');
}

.confirm-btn {
  background-color: v-bind('primaryColor');
}

.confirm-btn:hover {
  filter: brightness(0.9);
}

.field-input {
  width: 100%;
  padding: 0.625rem 5rem 0.625rem 1rem;
  background-color: white;
  border: 1px solid #d4d4d8;
  border-radius: 0.5rem;
  font-size: 0.875rem;
  color: #18181b;
  transition: all 0.2s;
  outline: none;
}

.field-input:focus {
  border-color: v-bind('primaryColor');
  box-shadow: 0 0 0 3px color-mix(in srgb, v-bind('primaryColor') 20%, transparent);
}

:is(.dark) .field-input {
  background-color: #3f3f46;
  border-color: #71717a;
  color: #fafafa;
}

:is(.dark) .field-input::placeholder {
  color: #a1a1aa;
}

@keyframes scale-in {
  from { transform: scale(0); opacity: 0; }
  to   { transform: scale(1); opacity: 1; }
}

.animate-scale-in {
  animation: scale-in 0.2s ease-out;
}
</style>
