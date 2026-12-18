<template>
  <div
    v-if="isOpen"
    class="fixed inset-0 bg-black bg-opacity-50 dark:bg-opacity-70 flex items-center justify-center z-50 p-4"
  >
    <div
      class="bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-500 rounded-xl shadow-2xl dark:shadow-black/50 w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]"
    >
      <!-- Header -->
      <div class="modal-header relative text-white px-7 py-5 flex-shrink-0">
        <div class="relative z-10 flex items-center justify-between">
          <div class="flex items-center gap-4">
            <div class="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center border-2 border-white/30 flex-shrink-0">
              <PhMedal class="w-6 h-6 text-white" weight="fill" />
            </div>
            <div>
              <h2 class="text-xl font-bold drop-shadow-sm">
                {{ isEditing ? t('achievements_manage.modal_edit_title') : t('achievements_manage.modal_create_title') }}
              </h2>
              <p class="text-white/70 text-sm mt-0.5">
                {{ isEditing ? (form.name || '...') : t('achievements_manage.modal_create_subtitle') }}
              </p>
            </div>
          </div>
          <button
            @click="handleClose"
            class="text-white/70 hover:text-white transition p-1 rounded-lg hover:bg-white/10"
          >
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      <!-- Body -->
      <ModalBody>
        <div class="p-7 space-y-5">
        <!-- Family key -->
        <div>
          <FormSelect
            v-if="!isCreatingNewFamily"
            v-model="form.family_key"
            :icon="formIcons.tag"
            :label="t('achievements_manage.field_family_key')"
            :options="familyOptions"
            option-value="value"
            option-label="label"
            :placeholder="t('achievements_manage.select_placeholder')"
            required
            :error="errors.family_key"
          />
          <FormInput
            v-else
            v-model="form.family_key"
            :icon="formIcons.tag"
            :label="t('achievements_manage.field_family_key')"
            :placeholder="t('achievements_manage.field_family_key_placeholder')"
            required
            :error="errors.family_key"
          />
          <div class="flex justify-end mt-1.5">
            <button
              type="button"
              @click="toggleNewFamily"
              class="text-xs font-medium transition hover:underline"
              :style="{ color: primaryColor }"
            >
              {{ isCreatingNewFamily ? t('achievements_manage.choose_existing_family') : t('achievements_manage.create_new_family') }}
            </button>
          </div>
        </div>

        <!-- Name -->
        <FormInput
          v-model="form.name"
          :icon="formIcons.trophy"
          :label="t('achievements_manage.field_name')"
          :placeholder="t('achievements_manage.field_name_placeholder')"
          required
          :error="errors.name"
        />

        <!-- Description -->
        <FormTextarea
          v-model="form.description"
          :icon="formIcons.textLeft"
          :label="t('achievements_manage.field_description')"
          :placeholder="t('achievements_manage.field_description_placeholder')"
          :rows="2"
          required
          :error="errors.description"
        />

        <!-- Appearance: live preview (the real badge component) + level/icon/color,
             grouped in one minimal card so it reads as a single decision instead of
             three disconnected fields. -->
        <div>
          <p class="text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 mb-3">{{ t('achievements_manage.section_appearance') }}</p>
          <div class="appearance-card rounded-md bg-white dark:bg-zinc-800 shadow-sm p-5">

          <!-- Collapsed by default: just the label above and the preview. Hovering swaps
               the badge's own icon for a pencil (no overlay); clicking toggles the rows. -->
          <div class="flex justify-center" :class="isAppearanceExpanded ? 'mb-5' : 'mb-1'">
            <button
              type="button"
              class="appearance-preview-trigger group relative rounded-full transition"
              @click="isAppearanceExpanded = !isAppearanceExpanded"
            >
              <AchievementBadge
                :icon-key="form.icon_key"
                :level="form.level"
                :background-color="form.background_color"
                :size="72"
              />
              <span class="pencil-hint absolute inset-0 z-20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition">
                <PhPencilSimple class="w-7 h-7 text-zinc-400 dark:text-zinc-200" weight="fill" />
              </span>
            </button>
          </div>

          <div v-if="isAppearanceExpanded" class="space-y-1">
            <!-- Level: colored pills, one per tier -->
            <div class="appearance-row">
              <span class="appearance-label">{{ t('achievements_manage.field_level') }}</span>
              <div class="flex gap-2">
                <button
                  v-for="lvl in levels"
                  :key="lvl"
                  type="button"
                  @click="form.level = lvl"
                  class="level-pill w-7 h-7 rounded-full transition"
                  :class="form.level === lvl ? 'level-pill-selected' : 'opacity-50 hover:opacity-90'"
                  :style="{ background: levelGradient(lvl) }"
                  :title="levelLabel(lvl)"
                  :aria-label="levelLabel(lvl)"
                ></button>
              </div>
            </div>

            <!-- Icon: swatch that opens the picker grid -->
            <div class="appearance-row relative" ref="iconDropdownRef">
              <span class="appearance-label">{{ t('achievements_manage.field_icon') }}</span>
              <button
                type="button"
                @click="isIconDropdownOpen = !isIconDropdownOpen"
                class="swatch-trigger w-9 h-9 rounded-lg flex items-center justify-center transition"
              >
                <component :is="selectedIconComponent" class="w-4 h-4 text-zinc-500 dark:text-zinc-300" weight="fill" />
              </button>

              <div
                v-if="isIconDropdownOpen"
                class="absolute right-0 top-full mt-2 z-20 w-fit p-3 bg-white dark:bg-zinc-700 border border-zinc-200 dark:border-zinc-600 rounded-lg shadow-xl"
              >
                <div class="grid grid-cols-[repeat(6,2.25rem)] gap-2 max-h-48 overflow-y-auto overflow-x-hidden">
                  <button
                    v-for="key in iconKeys"
                    :key="key"
                    type="button"
                    @click="selectIcon(key)"
                    class="icon-option w-9 h-9 rounded-lg flex items-center justify-center transition"
                    :class="form.icon_key === key
                      ? 'icon-option-selected'
                      : 'bg-zinc-100 dark:bg-zinc-600 hover:bg-zinc-200 dark:hover:bg-zinc-500'"
                  >
                    <component
                      :is="achievementIcons[key]"
                      class="w-5 h-5"
                      :class="form.icon_key === key ? 'text-white' : 'text-zinc-500 dark:text-zinc-200'"
                      weight="fill"
                    />
                  </button>
                </div>
              </div>
            </div>

            <!-- Background color: PLATINUM only — Bronze/Silver/Gold always
                 render on white (see AchievementBadge's resolvedBackground),
                 so picking a color for them would just be ignored. -->
            <div v-if="form.level === 'PLATINUM'" class="appearance-row">
              <span class="appearance-label">{{ t('achievements_manage.field_background_color') }}</span>
              <ColorPalettePicker
                v-model="form.background_color"
                :palette="backgroundPalette"
                swatch-only
                :include-defaults="false"
              />
            </div>
          </div>

          <p v-if="errors.level || errors.icon_key || errors.background_color" class="field-error mt-3">
            {{ errors.level || errors.icon_key || errors.background_color }}
          </p>
          </div>
        </div>

        <!-- Criteria -->
        <div>
          <div class="flex items-center justify-between mb-2">
            <p class="text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 mb-3 !mb-0">{{ t('achievements_manage.field_criteria') }} *</p>
            <button
              type="button"
              @click="addCriterion"
              class="add-criterion-link text-xs font-medium transition hover:underline"
            >
              + {{ t('achievements_manage.add_criterion') }}
            </button>
          </div>
          <p class="text-xs text-zinc-500 dark:text-zinc-400 mb-2" data-testid="criteria-all-required">
            {{ t('achievements_manage.criteria_all_required') }}
          </p>
          <p v-if="errors.criteria" class="field-error mb-2">{{ errors.criteria }}</p>

          <div
            v-for="(criterion, index) in form.criteria"
            :key="index"
            class="flex items-center gap-2 mb-3"
          >
            <div class="flex-1">
              <FormSelect
                v-model="criterion.metric"
                :icon="formIcons.star"
                :label="t('achievements_manage.field_metric')"
                :options="metricOptions"
                option-value="value"
                option-label="label"
                :placeholder="t('achievements_manage.select_placeholder')"
              />
            </div>
            <div class="w-36">
              <FormInput
                :model-value="criterion.target_value"
                type="number"
                :icon="formIcons.hash"
                :label="t('achievements_manage.field_target_value')"
                @update:model-value="criterion.target_value = Number($event)"
              />
            </div>
            <button
              type="button"
              @click="removeCriterion(index)"
              :disabled="form.criteria.length === 1"
              class="h-[52px] w-10 flex items-center justify-center flex-shrink-0 text-zinc-400 hover:text-red-500 dark:hover:text-red-400 transition rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 disabled:opacity-30 disabled:hover:bg-transparent"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          </div>
        </div>

        <!-- Feedback -->
        <div v-if="errorMessage"
          class="flex items-start gap-3 text-red-700 dark:text-red-300 text-sm p-4 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800">
          <svg class="w-4 h-4 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
              d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          {{ errorMessage }}
        </div>
        </div>
      </ModalBody>

      <!-- Footer -->
      <div class="flex-shrink-0 flex items-center justify-end gap-3 px-7 py-4 border-t border-zinc-200 dark:border-zinc-600 bg-zinc-50 dark:bg-zinc-800/80 flex-shrink-0">
        <button
          @click="handleClose"
          :disabled="loading"
          class="px-5 py-2.5 bg-zinc-200 dark:bg-zinc-600 hover:bg-zinc-300 dark:hover:bg-zinc-500 text-zinc-800 dark:text-zinc-100 rounded-lg transition disabled:opacity-50 text-sm font-medium"
        >
          {{ t('achievements_manage.cancel') }}
        </button>
        <button
          @click="handleSave"
          :disabled="loading"
          class="submit-button px-5 py-2.5 text-white rounded-lg transition disabled:opacity-50 text-sm font-medium flex items-center gap-2"
        >
          <svg v-if="loading" class="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
          </svg>
          {{ loading ? t('achievements_manage.saving') : isEditing ? t('achievements_manage.save_changes') : t('achievements_manage.create') }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { formIcons } from '@/config/formIcons'
import ModalBody from '@/components/modals/ModalBody.vue'
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { PhMedal, PhPencilSimple } from '@phosphor-icons/vue'
import { useTenantColors } from '@/composables/useTenantColors'
import { FormSelect, ColorPalettePicker, FormInput, FormTextarea } from '@/components/forms'
import { AchievementBadge } from '@/components/achievements'
import { ACHIEVEMENT_ICONS, ACHIEVEMENT_ICON_KEYS, getAchievementIcon } from '@/lib/achievementIcons'
import { levelGradient } from '@/lib/achievementLevels'
import { ACHIEVEMENT_BACKGROUND_PALETTE } from '@/lib/achievementColors'

const { t } = useI18n()
const { primaryColor } = useTenantColors()

const levels = ['BRONZE', 'SILVER', 'GOLD', 'PLATINUM']
const metrics = ['COURSES_COMPLETED', 'TRAILS_COMPLETED', 'TRAININGS_COMPLETED', 'EXAMS_PASSED', 'EXAM_MIN_SCORE', 'VIDEO_ACTIVE_DAYS']
const achievementIcons = ACHIEVEMENT_ICONS
const iconKeys = ACHIEVEMENT_ICON_KEYS
const backgroundPalette = ACHIEVEMENT_BACKGROUND_PALETTE

const props = defineProps({
  isOpen: { type: Boolean, default: false },
  achievement: { type: Object, default: null },
  existingFamilies: { type: Array, default: () => [] },
  onSave: { type: Function, required: true },
})

const metricOptions = computed(() => metrics.map((metric) => ({ value: metric, label: metricLabel(metric) })))
// `value` stays the raw slug (used for grouping/matching); `label` is just
// capitalized for display — the key itself is intentionally lowercase.
const familyOptions = computed(() =>
  props.existingFamilies.map((family) => ({
    value: family,
    label: family.charAt(0).toUpperCase() + family.slice(1),
  })),
)

// ── Icon dropdown ──
const isIconDropdownOpen = ref(false)
const iconDropdownRef = ref(null)
const selectedIconComponent = computed(() => getAchievementIcon(form.value.icon_key))

// ── Appearance section: collapsed by default, expands on click ──
const isAppearanceExpanded = ref(false)

function selectIcon(key) {
  form.value.icon_key = key
  isIconDropdownOpen.value = false
}

function handleClickOutsideIconDropdown(event) {
  if (iconDropdownRef.value && !iconDropdownRef.value.contains(event.target)) {
    isIconDropdownOpen.value = false
  }
}

onMounted(() => {
  document.addEventListener('click', handleClickOutsideIconDropdown)
})

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutsideIconDropdown)
})

const emit = defineEmits(['close', 'saved'])

const isEditing = computed(() => !!props.achievement?.id)

const emptyCriterion = () => ({ metric: metrics[0], target_value: 1 })

const form = ref({
  family_key: '',
  name: '',
  description: '',
  level: '',
  icon_key: iconKeys[0],
  background_color: '#ffffff',
  is_active: true,
  criteria: [emptyCriterion()],
})
const errors = ref({})
const loading = ref(false)
const errorMessage = ref('')

// Background color only applies to PLATINUM (see AchievementBadge) — reset
// it to white whenever the admin picks a different level, so a color chosen
// earlier doesn't linger unseen in the payload.
watch(
  () => form.value.level,
  (level) => {
    if (level !== 'PLATINUM') form.value.background_color = '#ffffff'
  },
)

/**
 * true  → family_key digitado à mão (família nova)
 * false → family_key escolhido no <select> (família já existente)
 */
const isCreatingNewFamily = ref(false)

function toggleNewFamily() {
  isCreatingNewFamily.value = !isCreatingNewFamily.value
  if (isCreatingNewFamily.value) form.value.family_key = ''
}

watch(
  () => props.isOpen,
  (open) => {
    if (!open) return
    errors.value = {}
    errorMessage.value = ''
    isIconDropdownOpen.value = false
    isAppearanceExpanded.value = false
    if (props.achievement) {
      form.value = {
        family_key: props.achievement.family_key || '',
        name: props.achievement.name || '',
        description: props.achievement.description || '',
        level: props.achievement.level || '',
        icon_key: props.achievement.icon_key || iconKeys[0],
        background_color: props.achievement.background_color || '#ffffff',
        is_active: props.achievement.is_active ?? true,
        criteria: props.achievement.criteria?.length
          ? props.achievement.criteria.map((c) => ({ id: c.id, metric: c.metric, target_value: c.target_value }))
          : [emptyCriterion()],
      }
      // Se a família da conquista editada não está mais na lista (caso raro),
      // cai para o modo texto livre pra não perder o valor.
      isCreatingNewFamily.value = !props.existingFamilies.includes(form.value.family_key)
    } else {
      form.value = {
        family_key: '',
        name: '',
        description: '',
        level: '',
        icon_key: iconKeys[0],
        background_color: '#ffffff',
        is_active: true,
        criteria: [emptyCriterion()],
      }
      // Padrão: escolher uma família já existente. O admin clica em
      // "+ Criar nova família" quando quiser digitar uma nova.
      isCreatingNewFamily.value = false
    }
  },
)

function levelLabel(level) {
  return t(`achievements_manage.level_${level.toLowerCase()}`)
}

function metricLabel(metric) {
  return t(`achievements_manage.metric_${metric.toLowerCase()}`)
}

function addCriterion() {
  form.value.criteria.push(emptyCriterion())
}

function removeCriterion(index) {
  if (form.value.criteria.length > 1) form.value.criteria.splice(index, 1)
}

function validate() {
  const e = {}
  if (!form.value.family_key?.trim()) e.family_key = t('achievements_manage.error_family_key_required')
  if (!form.value.name?.trim()) e.name = t('achievements_manage.error_name_required')
  if (!form.value.description?.trim()) e.description = t('achievements_manage.error_description_required')
  if (!form.value.level) e.level = t('achievements_manage.error_level_required')
  if (!form.value.icon_key) e.icon_key = t('achievements_manage.error_icon_required')
  if (!form.value.background_color) e.background_color = t('achievements_manage.error_background_color_required')
  if (!form.value.criteria.length || form.value.criteria.some((c) => !c.metric || !c.target_value || c.target_value < 1)) {
    e.criteria = t('achievements_manage.error_criteria_invalid')
  }
  errors.value = e
  return Object.keys(e).length === 0
}

async function handleSave() {
  if (!validate()) return
  loading.value = true
  errorMessage.value = ''
  try {
    const payload = {
      family_key: form.value.family_key.trim(),
      name: form.value.name.trim(),
      description: form.value.description.trim(),
      level: form.value.level,
      icon_key: form.value.icon_key,
      background_color: form.value.background_color,
      is_active: form.value.is_active,
      criteria: form.value.criteria,
    }
    await props.onSave(payload, props.achievement?.id)
    emit('saved')
  } catch {
    errorMessage.value = t('achievements_manage.error_save')
  } finally {
    loading.value = false
  }
}

function handleClose() {
  if (!loading.value) emit('close')
}
</script>

<style scoped>
.modal-header {
  position: relative;
  background-color: v-bind('primaryColor');
}

.icon-option-selected {
  background-color: v-bind('primaryColor');
}

/* Hover on the preview trigger fades out the badge's own icon (rendered inside
   the child AchievementBadge component) and fades in the pencil hint sitting
   on top of it — a straight swap, no dark overlay. */
.appearance-preview-trigger:hover :deep(.badge-circle svg) {
  opacity: 0;
}

.appearance-row {
  @apply flex items-center justify-between py-2;
}

.appearance-row + .appearance-row {
  @apply border-t border-zinc-200/70 dark:border-zinc-700/70;
}

.appearance-label {
  @apply text-sm text-zinc-600 dark:text-zinc-300;
}

.level-pill-selected {
  box-shadow: 0 0 0 2px white, 0 0 0 3.5px v-bind('primaryColor');
}

.dark .level-pill-selected {
  box-shadow: 0 0 0 2px rgb(39 39 42), 0 0 0 3.5px v-bind('primaryColor');
}

.swatch-trigger {
  @apply bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-600 hover:border-zinc-300 dark:hover:border-zinc-500;
}

.field-error {
  @apply text-red-600 dark:text-red-400 text-xs mt-1;
}

.add-criterion-link {
  color: v-bind('primaryColor');
}

.submit-button {
  background-color: v-bind('primaryColor');
}

.submit-button:hover:not(:disabled) {
  filter: brightness(0.9);
}

.dark .submit-button {
  filter: brightness(0.9);
}
</style>
