<template>
  <Teleport to="body">
    <!-- Overlay -->
    <Transition name="help-overlay">
      <div v-if="isOpen" class="fixed inset-0 z-50 bg-black/30" @click="closeHelp" />
    </Transition>

    <!-- Drawer -->
    <Transition name="help-drawer">
      <aside
        v-if="isOpen"
        class="fixed top-0 right-0 z-50 h-full w-full max-w-sm bg-white dark:bg-zinc-900 shadow-2xl flex flex-col"
        role="dialog"
        aria-label="Ajuda"
      >
        <!-- Header -->
        <div class="flex-shrink-0 border-b border-zinc-200 dark:border-zinc-700">
          <!-- Linha título -->
          <div class="relative flex items-center justify-center px-5 py-4">
            <button
              v-if="activeArticle"
              @click="backToList"
              class="absolute left-5 p-1 rounded text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors"
              aria-label="Voltar"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <h2 class="text-base font-semibold text-zinc-800 dark:text-zinc-100">Ajuda</h2>
            <button
              @click="closeHelp"
              class="absolute right-5 p-1 rounded text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors"
              aria-label="Fechar"
            >
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <!-- Busca -->
          <div class="px-5 pb-5 pt-2">
            <div class="relative">
              <svg
                class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                v-model="searchQuery"
                type="text"
                placeholder="Buscar artigos de ajuda"
                class="search-input w-full pl-9 pr-8 py-2 text-sm border border-zinc-300 dark:border-zinc-600 rounded-md bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none transition"
              />
              <button
                v-if="searchQuery"
                @click="searchQuery = ''"
                class="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300"
              >
                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>
        </div>

        <!-- Corpo -->
        <div class="flex-1 overflow-y-auto">
          <!-- ── LISTA ─────────────────────────────────────────────────── -->
          <template v-if="!activeArticle">

            <!-- Resultados de busca -->
            <div v-if="isSearching" class="px-5 py-2">
              <template v-if="hasResults">
                <!-- Grupo 1: título -->
                <template v-if="searchGroups.byTitle.length">
                  <ArticleCard
                    v-for="article in searchGroups.byTitle"
                    :key="article.id"
                    :article="article"
                    :query="searchQuery"
                    @click="openArticle(article)"
                  />
                </template>

                <!-- Grupo 2: resumo -->
                <template v-if="searchGroups.bySummary.length">
                  <ArticleCard
                    v-for="article in searchGroups.bySummary"
                    :key="article.id"
                    :article="article"
                    :query="searchQuery"
                    @click="openArticle(article)"
                  />
                </template>

                <!-- Grupo 3: conteúdo interno — com separador -->
                <template v-if="searchGroups.byContent.length">
                  <div class="flex items-center gap-3 mt-4 mb-1">
                    <div class="flex-1 h-px bg-zinc-200 dark:bg-zinc-700" />
                    <span class="text-xs text-zinc-400 dark:text-zinc-500 whitespace-nowrap">
                      Artigos que mencionam "{{ searchQuery }}"
                    </span>
                    <div class="flex-1 h-px bg-zinc-200 dark:bg-zinc-700" />
                  </div>
                  <ArticleCard
                    v-for="article in searchGroups.byContent"
                    :key="article.id"
                    :article="article"
                    :query="searchQuery"
                    @click="openArticle(article)"
                  />
                </template>
              </template>

              <div v-else class="text-center py-16">
                <p class="text-sm text-zinc-500 dark:text-zinc-400">
                  Nenhum resultado para "<strong>{{ searchQuery }}</strong
                  >"
                </p>
              </div>
            </div>

            <!-- Lista plana -->
            <div v-else class="px-5 py-2">
              <ArticleCard
                v-for="article in filteredArticles"
                :key="article.id"
                :article="article"
                @click="openArticle(article)"
              />
            </div>
          </template>

          <!-- ── ARTIGO ────────────────────────────────────────────────── -->
          <template v-else>
            <div class="px-5 py-5">
              <!-- Categoria -->
              <p
                class="text-xs font-semibold tracking-wider text-zinc-400 dark:text-zinc-500 uppercase mb-1"
              >
                {{ activeArticle.category }}
              </p>

              <!-- Título -->
              <h3 class="text-base font-bold text-zinc-900 dark:text-zinc-100 mb-1">
                {{ activeArticle.title }}
              </h3>

              <!-- Meta -->
              <p class="text-xs text-zinc-400 dark:text-zinc-500 mb-4">Artigo de ajuda</p>

              <!-- Conteúdo -->
              <div class="space-y-5">
                <div
                  v-for="(block, i) in activeArticle.content"
                  :key="i"
                  class="pb-5 border-b border-zinc-100 dark:border-zinc-800 last:border-0"
                >
                  <h4 class="text-sm font-semibold text-zinc-800 dark:text-zinc-200 mb-1.5">
                    {{ block.heading }}
                  </h4>
                  <p class="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                    {{ block.text }}
                  </p>
                </div>
              </div>

              <!-- Foi útil? -->
              <div class="mt-8 pt-5 border-t border-zinc-200 dark:border-zinc-700 text-center">
                <p class="text-xs text-zinc-500 dark:text-zinc-400 mb-3">
                  {{
                    isLiked(activeArticle.id) ? 'Obrigado pelo feedback!' : 'Este artigo foi útil?'
                  }}
                </p>
                <div class="flex gap-2 justify-center">
                  <button
                    @click="toggleLike(activeArticle.id)"
                    class="like-btn flex items-center gap-1.5 px-4 py-1.5 text-xs rounded border transition-colors"
                    :class="isLiked(activeArticle.id) ? 'liked' : 'not-liked'"
                  >
                    <svg
                      class="w-3.5 h-3.5"
                      :fill="isLiked(activeArticle.id) ? 'currentColor' : 'none'"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5"
                      />
                    </svg>
                    Sim, foi útil
                  </button>
                </div>
              </div>
            </div>
          </template>
        </div>

        <!-- Footer -->
        <div
          class="px-5 py-3 border-t border-zinc-200 dark:border-zinc-700 flex-shrink-0 bg-zinc-50 dark:bg-zinc-800/60"
        >
          <div
            class="flex items-center justify-center gap-4 text-xs text-zinc-400 dark:text-zinc-500"
          >
            <a
              href="/contact"
              class="hover:underline hover:text-zinc-600 dark:hover:text-zinc-300 transition-colors"
              @click="closeHelp"
            >
              Fale com o suporte
            </a>
            <span>·</span>
            <a
              href="/terms"
              class="hover:underline hover:text-zinc-600 dark:hover:text-zinc-300 transition-colors"
              @click="closeHelp"
            >
              Termos de uso
            </a>
            <span>·</span>
            <a
              href="/privacy"
              class="hover:underline hover:text-zinc-600 dark:hover:text-zinc-300 transition-colors"
              @click="closeHelp"
            >
              Privacidade
            </a>
          </div>
        </div>
      </aside>
    </Transition>
  </Teleport>
</template>

<script setup>
import { computed } from 'vue'
import { useHelp } from '@/composables/useHelp'
import { useTenantColors } from '@/composables/useTenantColors'
import ArticleCard from './HelpArticleCard.vue'

const { primaryColor, lightenColor } = useTenantColors()
const primaryColorBg = computed(() => lightenColor(primaryColor.value, 85))

const {
  isOpen,
  searchQuery,
  activeArticle,
  openArticle,
  backToList,
  closeHelp,
  filteredArticles,
  searchGroups,
  hasResults,
  isSearching,
  toggleLike,
  isLiked,
} = useHelp()

defineExpose({ isOpen })
</script>

<style scoped>
/* Search focus ring usa cor do tenant */
.search-input:focus {
  border-color: v-bind('primaryColor');
}

/* Botão de like — estado normal */
.like-btn.not-liked {
  border-color: rgb(212 212 216); /* zinc-300 */
  color: rgb(82 82 91); /* zinc-600 */
}
.like-btn.not-liked:hover {
  border-color: v-bind('primaryColor');
  color: v-bind('primaryColor');
}

/* Botão de like — estado ativo */
.like-btn.liked {
  border-color: v-bind('primaryColor');
  color: v-bind('primaryColor');
  background-color: v-bind('primaryColorBg');
}

.help-overlay-enter-active,
.help-overlay-leave-active {
  transition: opacity 0.2s ease;
}
.help-overlay-enter-from,
.help-overlay-leave-to {
  opacity: 0;
}

.help-drawer-enter-active,
.help-drawer-leave-active {
  transition: transform 0.25s cubic-bezier(0.4, 0, 0.2, 1);
}
.help-drawer-enter-from,
.help-drawer-leave-to {
  transform: translateX(100%);
}
</style>
