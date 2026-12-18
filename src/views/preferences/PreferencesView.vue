<template>
  <div
    class="relative min-h-screen overflow-hidden bg-stone-50 font-barlow text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100"
    :style="brandStyle"
  >
    <!-- Fundo: só um toque de cor, sem competir com o conteúdo -->
    <div class="pointer-events-none absolute inset-0" aria-hidden="true">
      <div class="tint tint-a"></div>
      <div class="tint tint-b"></div>
    </div>

    <Transition name="step" mode="out-in">
      <!-- ══ Boas-vindas ═════════════════════════════════════════════ -->
      <main
        v-if="isWelcome"
        key="welcome"
        class="relative z-10 flex min-h-screen flex-col items-center justify-center px-5 py-10 text-center"
      >
        <div class="flex flex-col items-center gap-5">
          <!-- The opacity is on the wrapper: the entrance animation of the image ends at opacity 1 -->
          <div v-if="showAppBrand" class="opacity-60">
            <img
              :src="appBrandLogo"
              alt="Nova Training"
              class="rise h-7 w-auto select-none"
              style="--d: 0.5s"
              draggable="false"
              data-testid="app-brand"
            />
          </div>
          <div class="logo-stage">
            <img
              v-if="logoVisible"
              :src="logoUrl"
              :alt="logoAlt"
              class="logo-img relative max-h-48 w-[min(82vw,32rem)] select-none object-contain"
              :class="{ 'logo-on-light': usesTenantLogo }"
              draggable="false"
              data-testid="tenant-logo"
              @error="onTenantLogoError"
            />
          </div>
        </div>

        <p class="brand-eyebrow rise mt-14 text-sm font-semibold uppercase tracking-[0.3em]" style="--d: 1.1s">
          {{ t('preferences.welcome_eyebrow') }}
        </p>

        <h1 class="rise mt-4 text-4xl font-semibold leading-tight sm:text-6xl" style="--d: 1.25s">
          <span v-if="firstName" class="block font-normal text-zinc-500 dark:text-zinc-400">
            {{ t('preferences.welcome_greeting', { name: firstName }) }}
          </span>
          <span class="block">{{ t('preferences.welcome_title') }}</span>
        </h1>

        <p class="rise mt-6 max-w-xl text-xl leading-relaxed text-zinc-500 dark:text-zinc-400" style="--d: 1.4s">
          {{ t('preferences.welcome_subtitle') }}
        </p>

        <div class="rise mt-12 flex flex-col items-center gap-4" style="--d: 1.55s">
          <button type="button" class="cta group" data-testid="start-btn" @click="next">
            {{ t('preferences.welcome_cta') }}
            <PhArrowRight class="h-5 w-5 transition-transform group-hover:translate-x-0.5" weight="bold" />
          </button>
        </div>
      </main>

      <!-- ══ Etapas 1 e 2: cabeçalho e rodapé fixos, só o miolo troca ══ -->
      <div v-else key="questions" class="relative z-10 flex h-screen flex-col">
        <header class="flex shrink-0 flex-col items-center gap-2 px-5 pb-2 pt-6">
          <img
            v-if="showAppBrand"
            :src="appBrandLogo"
            alt="Nova Training"
            class="h-4 w-auto select-none opacity-60"
            draggable="false"
            data-testid="app-brand-header"
          />
          <img
            v-if="logoVisible"
            :src="logoUrl"
            :alt="logoAlt"
            class="h-12 w-auto max-w-[60vw] select-none object-contain"
            :class="{ 'logo-on-light': usesTenantLogo }"
            draggable="false"
            data-testid="tenant-logo-header"
            @error="onTenantLogoError"
          />
          <div v-else class="h-12" aria-hidden="true"></div>
        </header>

        <main class="flex flex-1 flex-col overflow-y-auto">
          <div class="mx-auto my-auto w-full max-w-5xl px-5 py-8">
            <Transition name="step" mode="out-in">
              <div :key="step">
                <div class="mb-10 text-center">
                  <h2 class="text-3xl font-semibold leading-tight sm:text-5xl">
                    {{ step === 'areas' ? t('preferences.areas_title') : t('preferences.tech_question') }}
                  </h2>
                  <p class="mt-3 text-lg text-zinc-500 dark:text-zinc-400">
                    {{ step === 'areas' ? t('preferences.areas_subtitle') : t('preferences.tech_subtitle') }}
                  </p>
                </div>

                <div v-if="loading" class="flex justify-center py-14">
                  <div class="brand-spinner h-9 w-9 animate-spin rounded-full border-2 border-zinc-200 dark:border-zinc-600"></div>
                </div>

                <template v-else>
                  <!-- Áreas de interesse -->
                  <div v-if="step === 'areas'" class="flex flex-wrap justify-center gap-3.5" data-testid="areas-list">
                    <button
                      v-for="(type, i) in trainingTypes"
                      :key="type.value"
                      type="button"
                      class="chip rise"
                      :class="{ 'chip-on': isTrainingTypeSelected(type) }"
                      :style="{ '--d': `${0.04 * i}s` }"
                      :aria-pressed="isTrainingTypeSelected(type)"
                      @click="toggleTrainingType(type)"
                    >
                      <span class="chip-check">
                        <PhCheck v-if="isTrainingTypeSelected(type)" class="h-3.5 w-3.5" weight="bold" />
                      </span>
                      {{ type.label }}
                    </button>
                  </div>

                  <!-- Tecnologias -->
                  <div
                    v-else
                    class="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4"
                    data-testid="entities-list"
                  >
                    <button
                      v-for="(entity, i) in entities"
                      :key="entity.id"
                      type="button"
                      class="tile rise"
                      :class="{ 'tile-on': isEntitySelected(entity.id) }"
                      :style="{
                        '--d': `${0.03 * i}s`,
                        '--c': entity.dominant_color || 'var(--brand)',
                      }"
                      :aria-pressed="isEntitySelected(entity.id)"
                      @click="toggleEntity(entity.id)"
                    >
                      <span class="flex h-12 w-12 items-center justify-center overflow-hidden rounded-lg border border-zinc-100 bg-white">
                        <img
                          v-if="entity.logo && !logoErrors.has(entity.id)"
                          :src="entity.logo"
                          :alt="entity.name"
                          class="h-7 w-7 object-contain"
                          @error="onLogoError(entity.id)"
                        />
                        <PhBuilding
                          v-else-if="logoErrors.has(entity.id)"
                          class="h-6 w-6 text-zinc-400"
                          weight="duotone"
                        />
                        <span v-else class="text-xl font-bold" :style="{ color: entity.dominant_color || '#3f3f46' }">
                          {{ entity.name?.charAt(0) }}
                        </span>
                      </span>
                      <span class="mt-3.5 text-lg font-medium text-zinc-700 dark:text-zinc-200">{{ entity.name }}</span>
                      <span v-if="isEntitySelected(entity.id)" class="tile-badge">
                        <PhCheck class="h-3 w-3" weight="bold" />
                      </span>
                    </button>
                  </div>
                </template>

                <p
                  v-if="error"
                  class="mx-auto mt-6 max-w-md rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-center text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300"
                >
                  {{ error }}
                </p>
              </div>
            </Transition>
          </div>
        </main>

        <footer class="shrink-0 border-t border-zinc-200/70 bg-stone-50/90 backdrop-blur dark:border-zinc-700 dark:bg-zinc-800/90">
          <div class="mx-auto w-full max-w-5xl px-5 pb-4 pt-4">
            <div
              class="mx-auto flex w-full max-w-xs items-center gap-2"
              role="progressbar"
              :aria-valuenow="stepIndex"
              :aria-valuemin="1"
              :aria-valuemax="totalQuestionSteps"
            >
              <span
                v-for="n in totalQuestionSteps"
                :key="n"
                class="h-1.5 flex-1 rounded-full transition-colors duration-500"
                :class="n <= stepIndex ? 'brand-progress-on' : 'bg-zinc-200 dark:bg-zinc-700'"
              ></span>
            </div>
            <p class="mt-2 text-center text-sm text-zinc-400">
              {{ t('preferences.step_label', { current: stepIndex, total: totalQuestionSteps }) }}
            </p>

            <div class="mt-4 flex items-center justify-between gap-4">
              <div class="flex items-center">
                <button
                  type="button"
                  class="inline-flex items-center gap-1.5 text-base text-zinc-500 transition-colors hover:text-zinc-900 dark:hover:text-white"
                  data-testid="back-btn"
                  @click="back"
                >
                  <PhArrowLeft class="h-5 w-5" weight="bold" />
                  {{ t('preferences.back') }}
                </button>
              </div>

              <button v-if="!isLastStep" type="button" class="cta group" data-testid="next-btn" @click="next">
                {{ t('preferences.continue_btn') }}
                <PhArrowRight class="h-5 w-5 transition-transform group-hover:translate-x-0.5" weight="bold" />
              </button>
              <button
                v-else
                type="button"
                class="cta"
                data-testid="finish-btn"
                :disabled="saving || !hasSelection"
                @click="handleSubmit"
              >
                {{ saving ? t('preferences.saving') : t('preferences.finish_btn') }}
              </button>
            </div>
          </div>
        </footer>
      </div>
    </Transition>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { PhArrowLeft, PhArrowRight, PhBuilding, PhCheck } from '@phosphor-icons/vue'
import { usePreferences } from '@/composables/usePreferences'
import { useTenantBranding } from '@/composables/useTenantBranding'

const {
  logoUrl,
  logoAlt,
  logoVisible,
  usesTenantLogo,
  showAppBrand,
  appBrandLogo,
  brandStyle,
  onLogoError: onTenantLogoError,
} = useTenantBranding()

const router = useRouter()
const route = useRoute()
const { t } = useI18n()

const logoErrors = ref(new Set())
const onLogoError = (id) => {
  logoErrors.value = new Set(logoErrors.value.add(id))
}

const {
  loading,
  saving,
  error,
  trainingTypes,
  entities,
  step,
  stepIndex,
  isWelcome,
  isLastStep,
  totalQuestionSteps,
  firstName,
  hasSelection,
  next,
  back,
  isTrainingTypeSelected,
  toggleTrainingType,
  isEntitySelected,
  toggleEntity,
  loadData,
  submit: handleSubmit,
} = usePreferences({ router, route, t })

// Os dados carregam enquanto a animação de boas-vindas toca.
onMounted(loadData)
</script>

<style scoped>
/* ── Fundo ─────────────────────────────────────────────────────────── */
.tint {
  position: absolute;
  border-radius: 9999px;
  filter: blur(120px);
  opacity: 0.35;
}
.tint-a {
  top: -16rem;
  left: -12rem;
  width: 36rem;
  height: 36rem;
  background: radial-gradient(circle, color-mix(in srgb, var(--brand) 35%, white) 0%, transparent 70%);
}
.tint-b {
  right: -14rem;
  bottom: -18rem;
  width: 38rem;
  height: 38rem;
  background: radial-gradient(circle, color-mix(in srgb, var(--brand-secondary) 35%, white) 0%, transparent 70%);
}
.dark .tint {
  opacity: 0.12;
}

/* ── Logo: surge com calma ─────────────────────────────────────────── */
.logo-stage {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
}
.logo-img {
  opacity: 0;
  animation: logo-in 1s ease-out 0.15s forwards;
}

/* ── Cores do tenant ───────────────────────────────────────────────── */
.brand-eyebrow {
  color: var(--brand-strong);
}
.brand-spinner {
  border-top-color: var(--brand);
}
.brand-progress-on {
  background-color: var(--brand);
}
@keyframes logo-in {
  from {
    opacity: 0;
    transform: translateY(8px) scale(0.97);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

/* ── Entrada dos textos ────────────────────────────────────────────── */
.rise {
  opacity: 0;
  transform: translateY(8px);
  animation: rise 0.55s ease-out var(--d, 0s) forwards;
}
@keyframes rise {
  to {
    opacity: 1;
    transform: none;
  }
}

/* ── Botão principal ───────────────────────────────────────────────── */
.cta {
  @apply inline-flex items-center justify-center gap-2 rounded-xl px-8 py-3.5 text-base font-medium text-white shadow-sm transition-colors duration-200;
  background-color: var(--brand);
}
.cta:hover:not(:disabled) {
  background-color: var(--brand-hover);
}
.cta:disabled {
  @apply cursor-not-allowed opacity-40;
}

/* ── Áreas (chips) ─────────────────────────────────────────────────── */
.chip {
  @apply inline-flex items-center gap-3 rounded-full border border-zinc-200 bg-white py-3 pl-3.5 pr-6 text-base text-zinc-600 shadow-sm transition-colors duration-200 dark:border-zinc-700 dark:bg-zinc-750 dark:text-zinc-300;
}
.chip:hover {
  @apply border-zinc-300 text-zinc-900 dark:border-zinc-600 dark:text-white;
}
.chip-check {
  @apply flex h-6 w-6 items-center justify-center rounded-full border border-zinc-300 text-white transition-colors duration-200 dark:border-zinc-600;
}
.chip-on {
  border-color: color-mix(in srgb, var(--brand) 45%, white);
  background: color-mix(in srgb, var(--brand) 8%, white);
  color: var(--brand-strong);
}
.dark .chip-on {
  border-color: color-mix(in srgb, var(--brand) 55%, #18181b);
  background: color-mix(in srgb, var(--brand) 16%, #18181b);
}
.chip-on:hover {
  border-color: var(--brand);
  color: var(--brand-strong);
}
.dark .chip-on:hover {
  border-color: var(--brand);
}
.chip-on .chip-check {
  border-color: var(--brand);
  background-color: var(--brand);
}

/* ── Tecnologias (cards) ───────────────────────────────────────────── */
.tile {
  @apply relative flex flex-col items-center rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm transition-colors duration-200 dark:border-zinc-700 dark:bg-zinc-750;
}
.tile:hover {
  @apply border-zinc-300 dark:border-zinc-600;
}
.tile-on,
.tile-on:hover {
  border-color: var(--c);
  background: color-mix(in srgb, var(--c) 7%, white);
}
.dark .tile-on,
.dark .tile-on:hover {
  background: color-mix(in srgb, var(--c) 14%, #18181b);
}
.tile-badge {
  @apply absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full text-white;
  background: var(--c);
}

/* ── Transição entre etapas ────────────────────────────────────────── */
.step-enter-active,
.step-leave-active {
  transition: opacity 0.3s ease, transform 0.3s ease;
}
.step-enter-from {
  opacity: 0;
  transform: translateY(10px);
}
.step-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

/* Quem prefere menos movimento recebe tudo já no estado final. */
@media (prefers-reduced-motion: reduce) {
  .logo-img,
  .rise {
    animation: none;
    opacity: 1;
    transform: none;
  }
  .step-enter-active,
  .step-leave-active {
    transition: none;
  }
}
</style>
