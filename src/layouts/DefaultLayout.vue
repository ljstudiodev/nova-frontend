<template>
  <div
    class="flex flex-col overflow-x-clip bg-zinc-100 dark:bg-zinc-800"
    :class="fullHeight ? 'h-screen overflow-y-hidden' : 'min-h-screen overflow-y-visible'"
    data-testid="default-layout"
  >
    <!-- overflow-x-clip here, not on some inner content wrapper: this is the
         one ancestor that's already the full viewport width, so it only
         clips the ~scrollbar-width sliver a `100vw` full-bleed section (see
         HeroSection.vue) spills past the right edge, without also clipping
         the full-bleed itself back down to an inner max-width container.
         `clip` instead of `hidden` so this doesn't register as a scroll
         container and break Sidebar's `position: sticky` header. The
         explicit `overflow-y-visible` matters just as much: per spec, an
         element with overflow-x set to anything but 'visible' has its
         overflow-y silently force-computed to 'auto' if left unset — which
         *does* count as a scroll container and breaks sticky all the same.
         Without stating overflow-y here too, this div would still make the
         header stick to itself instead of the viewport. -->
    <AnnouncementBar />
    <Sidebar />

    <!-- fullHeight (meta da rota): a tela usa a altura que sobra e se organiza sozinha; sem rodapé. -->
    <main
      class="flex-1 pb-[calc(3.5rem+env(safe-area-inset-bottom))] lg:pb-0"
      :class="{ 'min-h-0': fullHeight }"
    >
      <div class="max-w-[1340px] mx-auto p-6 pt-0" :class="{ 'h-full': fullHeight }">
        <RouterView />
      </div>
    </main>

    <Footer v-if="!fullHeight" />

    <AchievementUnlockedToast
      :badge="current"
      :count="groupedCount"
      @close="closeToast"
      @open="openGrouped"
    />
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import { AnnouncementBar, Footer, Sidebar } from '@/components/layout'
import { AchievementUnlockedToast } from '@/components/achievements'
import { useAchievementNotifier } from '@/composables/useAchievementNotifier'

const { current, groupedCount, closeToast, openGrouped } = useAchievementNotifier()

// Telas de fluxo (ex.: criar curso) pedem a altura da janela, sem rodapé nem rolagem da página.
const route = useRoute()
const fullHeight = computed(() => route.meta?.fullHeight === true)
</script>
