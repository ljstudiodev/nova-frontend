<template>
  <header
    class="bg-zinc-800 border-b border-zinc-800 sticky top-0 z-50 transition-all duration-300"
    :class="{ 'is-scrolled': isScrolled }"
  >
    <div
      class="border-b border-zinc-900 bg-gradient-to-b from-zinc-800 to-zinc-900 shadow-lg relative z-[60]"
    >
      <div class="max-w-[1340px] mx-auto px-6">
        <div class="flex items-center justify-between gap-4 h-20 lg:h-16">
          <RouterLink to="/" class="flex items-center gap-3 cursor-pointer flex-shrink-0">
            <LogoSwap
              :src="tenantLogoUrl || '/images/nova/logo.png'"
              :alt="tenantStore.tenantName"
              :loading="tenantLogoLoading"
              :animated="!tenantStore.isDefaultTenant"
            />
          </RouterLink>

          <!-- Moved to the mobile bottom subbar (search tab) below lg — kept
               here for desktop. -->
          <div class="hidden lg:block flex-1 max-w-2xl">
            <div class="relative" ref="searchTriggerRef">
              <font-awesome-icon
                :icon="['fas', 'search']"
                class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400 z-20"
              />
              <input
                v-model="searchQuery"
                type="text"
                :placeholder="t('nav.search_placeholder')"
                class="w-full h-10 pl-12 pr-4 bg-zinc-800 border border-zinc-600 text-sm text-zinc-50 placeholder-zinc-400 focus:outline-none focus:border-zinc-500 focus:bg-zinc-600 transition-colors relative z-10"
                :class="isSearchDropdownOpen ? 'rounded-t-lg' : 'rounded-lg'"
                @focus="onSearchFocus"
                @input="onSearchInput"
                @keyup.enter="handleSearch"
              />

              <!-- Dropdown "grudado" no campo — sem gap, cantos de cima retos
                   e -mt-px pra sobrepor a borda inferior do input, lendo como
                   uma extensão dele em vez de um elemento flutuante à parte.
                   Sem texto mostra os cursos mais populares (mais adquiridos
                   no mês); com texto, cursos relacionados ao termo digitado
                   (debounced). Falha silenciosa pra visitante sem sessão —
                   ver useHeaderSearch.js. -->
              <div
                v-if="isSearchDropdownOpen"
                ref="searchDropdownRef"
                class="absolute left-0 right-0 top-full -mt-px bg-zinc-800 border border-t-0 border-zinc-700 rounded-b-lg shadow-xl overflow-hidden z-0 max-h-96 overflow-y-auto"
              >
                <div v-if="isLoadingSuggestions" class="px-4 py-3 text-sm text-zinc-400">
                  {{ t('nav.search_loading') }}
                </div>

                <template v-else-if="suggestions.length > 0">
                  <p class="px-4 pt-3 pb-1 text-xs font-semibold uppercase tracking-wide text-zinc-500">
                    {{ searchQuery.trim() ? t('nav.search_related') : t('nav.search_popular') }}
                  </p>
                  <button
                    v-for="course in suggestions"
                    :key="course.id"
                    type="button"
                    @click="goToSuggestion(course)"
                    class="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-zinc-700 transition-colors"
                  >
                    <font-awesome-icon :icon="['fas', 'book-open']" class="w-4 h-4 text-zinc-400 flex-shrink-0" />
                    <span class="text-sm text-zinc-50 truncate">{{ course.name }}</span>
                  </button>
                </template>

                <div v-else class="px-4 py-3 text-sm text-zinc-400">
                  {{ t('nav.search_no_results') }}
                </div>
              </div>
            </div>
          </div>

          <div class="flex items-center gap-2 flex-shrink-0">
            <template v-if="authStore.isAuthenticated">
              <RouterLink
                to="/trails"
                data-tour="trails"
                class="hidden lg:flex items-center gap-2 h-10 px-3 rounded-lg text-sm font-medium text-zinc-50 hover:bg-zinc-700 transition-colors whitespace-nowrap"
              >
                <font-awesome-icon :icon="['fas', 'route']" class="w-4 h-4" />
                <span>{{ t('nav.my_trails') }}</span>
              </RouterLink>

              <RouterLink
                to="/my-courses"
                data-tour="my-courses"
                class="hidden lg:flex items-center gap-2 h-10 px-3 rounded-lg text-sm font-medium text-zinc-50 hover:bg-zinc-700 transition-colors whitespace-nowrap"
              >
                <font-awesome-icon :icon="['fas', 'book-open']" class="w-4 h-4" />
                <span>{{ t('nav.my_courses') }}</span>
              </RouterLink>
            </template>

            <!-- Cart dropdown is 384px wide (w-96) — wider than most phone
                 viewports, so on mobile it moves into the hamburger drawer
                 as a plain link instead. -->
            <div class="hidden lg:block">
              <CartDropdown />
            </div>

            <!-- Botão de Ajuda: escondido no mobile, sem espaço pra mais um ícone na topbar. -->
            <button
              @click="openHelp"
              class="hidden lg:flex items-center justify-center w-10 h-10 text-zinc-300 hover:text-white hover:bg-zinc-700 rounded-lg transition-colors"
              aria-label="Central de ajuda"
              title="Ajuda"
            >
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </button>

            <!-- Its content (profile, dark mode, language, help, logout, etc.)
                 is covered on mobile by the hamburger drawer instead. -->
            <div v-if="authStore.isAuthenticated" class="hidden lg:block">
              <UserDropdown />
            </div>

            <div v-else class="hidden lg:flex items-center gap-2">
              <div class="relative">
                <RouterLink
                  to="/login"
                  class="flex items-center h-10 px-3 rounded-lg text-sm font-medium text-zinc-50 hover:bg-zinc-700 transition-colors whitespace-nowrap"
                >
                  {{ t('nav.login') }}
                </RouterLink>

                <CheckoutLoginBalloon
                  v-if="checkoutBalloonVisible"
                  :login-route="checkoutLoginRoute"
                  @dismiss="dismissCheckoutBalloon"
                />
              </div>
              <RouterLink
                to="/signup"
                class="flex items-center h-10 px-4 rounded-lg text-sm font-medium text-white bg-red-600 hover:bg-red-700 transition-colors whitespace-nowrap"
              >
                {{ t('nav.create_account') }}
              </RouterLink>

              <!-- Language switcher, same trigger/list pattern as the one in
                   UserDropdown.vue and SignupView.vue, just self-contained
                   here via useDropdown() instead of living inside a bigger
                   account menu (there's no account menu to live inside for
                   a guest). -->
              <div class="relative" ref="guestLangTriggerRef">
                <button
                  @click="toggleGuestLang"
                  class="flex items-center gap-1.5 h-10 px-2.5 rounded-lg text-zinc-50 hover:bg-zinc-700 transition-colors"
                  :aria-label="t('auth.language')"
                >
                  <span :class="`fi fi-${currentLanguage.countryCode}`" style="font-size: 1.1rem;"></span>
                  <svg
                    class="w-3 h-3 text-zinc-400 transition-transform"
                    :class="{ 'rotate-180': isGuestLangOpen }"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                <div
                  v-if="isGuestLangOpen"
                  ref="guestLangDropdownRef"
                  class="absolute right-0 mt-1 bg-zinc-800 border border-zinc-700 rounded-lg shadow-lg overflow-hidden min-w-[130px] z-50"
                >
                  <button
                    v-for="lang in languages"
                    :key="lang.code"
                    @click="selectGuestLanguage(lang.code)"
                    class="w-full flex items-center gap-2 px-3 py-2 text-sm transition-colors"
                    :class="locale === lang.code
                      ? 'bg-zinc-700 text-zinc-50 font-semibold'
                      : 'text-zinc-400 hover:bg-zinc-700 hover:text-zinc-50'"
                  >
                    <span :class="`fi fi-${lang.countryCode}`" style="font-size: 1.1rem;"></span>
                    <span>{{ lang.label }}</span>
                  </button>
                </div>
              </div>
            </div>

            <!-- No mobile o "Entrar" fica dentro do menu, então o balão de aviso
                 do checkout sai do botão do menu (e some quando o menu abre). -->
            <div class="relative lg:hidden">
              <button
                @click="toggleMobileMenu"
                class="flex items-center justify-center w-10 h-10 text-zinc-50 hover:text-zinc-400 transition-colors"
                :aria-label="mobileMenuOpen ? t('nav.close_menu') : t('nav.menu')"
              >
                <font-awesome-icon :icon="['fas', mobileMenuOpen ? 'times' : 'bars']" class="w-5 h-5" />
              </button>

              <CheckoutLoginBalloon
                v-if="checkoutBalloonVisible && !mobileMenuOpen"
                align="right"
                :login-route="checkoutLoginRoute"
                @dismiss="dismissCheckoutBalloon"
              />
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="hidden lg:block bg-zinc-850 shadow-inner secondary-nav transition-all duration-300 overflow-hidden">
      <div class="max-w-[1340px] mx-auto px-6">
        <nav class="flex items-center justify-center gap-6 h-12 overflow-x-auto scrollbar-hide">
          <RouterLink
            to="/news"
            data-tour="news"
            class="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-zinc-50 hover:text-[var(--color-primary)] transition-colors whitespace-nowrap"
          >
            {{ t('nav.news') }}
          </RouterLink>

          <MegaMenu data-tour="trainings" :label="t('nav.trainings_menu')" link-to="/trainings/career-paths">
            <template #default="{ close }">
              <RouterLink
                to="/trainings/career-paths"
                @click="close"
                class="text-sm font-medium text-zinc-300 hover:text-[var(--color-primary)] transition-colors whitespace-nowrap"
              >
                {{ t('nav.career_paths') }}
              </RouterLink>
              <RouterLink
                to="/trainings/bootcamps"
                @click="close"
                class="text-sm font-medium text-zinc-300 hover:text-[var(--color-primary)] transition-colors whitespace-nowrap"
              >
                {{ t('nav.bootcamps') }}
              </RouterLink>
              <RouterLink
                to="/trainings/specializations"
                @click="close"
                class="text-sm font-medium text-zinc-300 hover:text-[var(--color-primary)] transition-colors whitespace-nowrap"
              >
                {{ t('nav.specializations') }}
              </RouterLink>
            </template>
          </MegaMenu>

          <MegaMenu v-if="showCoursesMenu" data-tour="courses" :label="t('nav.courses')" link-to="/courses">
            <template #default="{ close }">
              <RouterLink
                to="/courses"
                @click="close"
                class="text-sm font-medium text-zinc-300 hover:text-[var(--color-primary)] transition-colors whitespace-nowrap"
              >
                {{ t('nav.all_courses') }}
              </RouterLink>
              <RouterLink
                to="/courses/popular"
                @click="close"
                class="text-sm font-medium text-zinc-300 hover:text-[var(--color-primary)] transition-colors whitespace-nowrap"
              >
                {{ t('nav.most_popular') }}
              </RouterLink>
              <RouterLink
                to="/courses/new"
                @click="close"
                class="text-sm font-medium text-zinc-300 hover:text-[var(--color-primary)] transition-colors whitespace-nowrap"
              >
                {{ t('nav.new_courses') }}
              </RouterLink>
              <RouterLink
                to="/courses/free"
                @click="close"
                class="text-sm font-medium text-zinc-300 hover:text-[var(--color-primary)] transition-colors whitespace-nowrap"
              >
                {{ t('nav.free_courses') }}
              </RouterLink>
            </template>
          </MegaMenu>

          <MegaMenu :label="t('nav.technologies')" link-to="/technologies">
            <template #default="{ close }">
              <RouterLink
                to="/technologies"
                @click="close"
                class="text-sm font-medium text-zinc-300 hover:text-[var(--color-primary)] transition-colors whitespace-nowrap"
              >
                {{ t('nav.all_technologies') }}
              </RouterLink>
              <RouterLink
                to="/technologies/area-1"
                @click="close"
                class="text-sm font-medium text-zinc-300 hover:text-[var(--color-primary)] transition-colors whitespace-nowrap"
              >
                {{ t('nav.tech_area_1') }}
              </RouterLink>
              <RouterLink
                to="/technologies/area-2"
                @click="close"
                class="text-sm font-medium text-zinc-300 hover:text-[var(--color-primary)] transition-colors whitespace-nowrap"
              >
                {{ t('nav.tech_area_2') }}
              </RouterLink>
              <RouterLink
                to="/technologies/area-3"
                @click="close"
                class="text-sm font-medium text-zinc-300 hover:text-[var(--color-primary)] transition-colors whitespace-nowrap"
              >
                {{ t('nav.tech_area_3') }}
              </RouterLink>
              <RouterLink
                to="/technologies/area-4"
                @click="close"
                class="text-sm font-medium text-zinc-300 hover:text-[var(--color-primary)] transition-colors whitespace-nowrap"
              >
                {{ t('nav.tech_area_4') }}
              </RouterLink>
              <RouterLink
                to="/technologies/area-5"
                @click="close"
                class="text-sm font-medium text-zinc-300 hover:text-[var(--color-primary)] transition-colors whitespace-nowrap"
              >
                {{ t('nav.tech_area_5') }}
              </RouterLink>
            </template>
          </MegaMenu>

          <MegaMenu :label="t('nav.for_people')" link-to="/people">
            <template #default="{ close }">
              <RouterLink
                to="/people/plans"
                @click="close"
                class="text-sm font-medium text-zinc-300 hover:text-[var(--color-primary)] transition-colors whitespace-nowrap"
              >
                {{ t('nav.individual_plans') }}
              </RouterLink>
              <RouterLink
                to="/people/benefits"
                @click="close"
                class="text-sm font-medium text-zinc-300 hover:text-[var(--color-primary)] transition-colors whitespace-nowrap"
              >
                {{ t('nav.benefits') }}
              </RouterLink>
              <RouterLink
                to="/people/exams"
                @click="close"
                class="text-sm font-medium text-zinc-300 hover:text-[var(--color-primary)] transition-colors whitespace-nowrap"
              >
                {{ t('nav.leveling_exams') }}
              </RouterLink>
              <RouterLink
                to="/people/certificates"
                @click="close"
                class="text-sm font-medium text-zinc-300 hover:text-[var(--color-primary)] transition-colors whitespace-nowrap"
              >
                {{ t('nav.certificates') }}
              </RouterLink>
            </template>
          </MegaMenu>

          <MegaMenu :label="t('nav.for_companies')" link-to="/companies">
            <template #default="{ close }">
              <RouterLink
                to="/companies/plans"
                @click="close"
                class="text-sm font-medium text-zinc-300 hover:text-[var(--color-primary)] transition-colors whitespace-nowrap"
              >
                {{ t('nav.business_plans') }}
              </RouterLink>
              <RouterLink
                to="/companies/trainings"
                @click="close"
                class="text-sm font-medium text-zinc-300 hover:text-[var(--color-primary)] transition-colors whitespace-nowrap"
              >
                {{ t('nav.corporate_trainings') }}
              </RouterLink>
              <RouterLink
                to="/companies/analytics"
                @click="close"
                class="text-sm font-medium text-zinc-300 hover:text-[var(--color-primary)] transition-colors whitespace-nowrap"
              >
                {{ t('nav.analytics') }}
              </RouterLink>
              <RouterLink
                to="/companies/support"
                @click="close"
                class="text-sm font-medium text-zinc-300 hover:text-[var(--color-primary)] transition-colors whitespace-nowrap"
              >
                {{ t('nav.dedicated_support') }}
              </RouterLink>
              <RouterLink
                to="/companies/success-stories"
                @click="close"
                class="text-sm font-medium text-zinc-300 hover:text-[var(--color-primary)] transition-colors whitespace-nowrap"
              >
                {{ t('nav.success_stories') }}
              </RouterLink>
            </template>
          </MegaMenu>

          <MegaMenu
            v-if="authStore.hasAnyRole(['admin', 'developer'])"
            :label="t('nav.administration')"
            link-to="/admin/dashboard"
            is-premium
          >
            <template #default="{ close }">
              <RouterLink
                to="/admin/dashboard"
                @click="close"
                class="text-sm font-medium text-zinc-300 hover:text-[var(--color-primary)] transition-colors whitespace-nowrap"
              >
                {{ t('nav.dashboard') }}
              </RouterLink>
              <RouterLink
                to="/admin/courses"
                @click="close"
                class="text-sm font-medium text-zinc-300 hover:text-[var(--color-primary)] transition-colors whitespace-nowrap"
              >
                {{ t('nav.courses') }}
              </RouterLink>
              <RouterLink
                to="/admin/categories"
                @click="close"
                class="text-sm font-medium text-zinc-300 hover:text-[var(--color-primary)] transition-colors whitespace-nowrap"
              >
                {{ t('nav.trainings') }}
              </RouterLink>
              <RouterLink
                to="/admin/entities"
                @click="close"
                class="text-sm font-medium text-zinc-300 hover:text-[var(--color-primary)] transition-colors whitespace-nowrap"
              >
                {{ t('nav.entities') }}
              </RouterLink>
              <RouterLink
                to="/admin/tenants"
                @click="close"
                class="text-sm font-medium text-zinc-300 hover:text-[var(--color-primary)] transition-colors whitespace-nowrap"
              >
                {{ t('nav.tenants') }}
              </RouterLink>
              <RouterLink
                v-if="authStore.hasAnyRole(['admin', 'developer'])"
                to="/admin/customers"
                @click="close"
                class="text-sm font-medium text-zinc-300 hover:text-[var(--color-primary)] transition-colors whitespace-nowrap"
              >
                {{ t('nav.customers') }}
              </RouterLink>
              <RouterLink
                to="/admin/groups"
                @click="close"
                class="text-sm font-medium text-zinc-300 hover:text-[var(--color-primary)] transition-colors whitespace-nowrap"
              >
                {{ t('nav.groups') }}
              </RouterLink>
              <RouterLink
                to="/admin/users"
                @click="close"
                class="text-sm font-medium text-zinc-300 hover:text-[var(--color-primary)] transition-colors whitespace-nowrap"
              >
                {{ t('nav.users') }}
              </RouterLink>
              <RouterLink
                to="/admin/newsletters"
                @click="close"
                class="text-sm font-medium text-zinc-300 hover:text-[var(--color-primary)] transition-colors whitespace-nowrap"
              >
                {{ t('nav.newsletters') }}
              </RouterLink>
              <RouterLink
                to="/admin/achievements"
                @click="close"
                class="text-sm font-medium text-zinc-300 hover:text-[var(--color-primary)] transition-colors whitespace-nowrap"
              >
                {{ t('nav.achievements') }}
              </RouterLink>
              <RouterLink
                to="/admin/system/logs"
                @click="close"
                class="text-sm font-medium text-zinc-300 hover:text-[var(--color-primary)] transition-colors whitespace-nowrap"
              >
                {{ t('nav.system_logs') }}
              </RouterLink>
              <RouterLink
                to="/admin/system/monitoring"
                @click="close"
                class="text-sm font-medium text-zinc-300 hover:text-[var(--color-primary)] transition-colors whitespace-nowrap"
              >
                {{ t('nav.system_monitoring') }}
              </RouterLink>
            </template>
          </MegaMenu>

          <MegaMenu
            v-if="authStore.hasAnyRole(['trainer'])"
            :label="t('nav.trainer_area')"
            link-to="/admin/dashboard"
            is-premium
          >
            <template #default="{ close }">
              <RouterLink
                to="/admin/dashboard"
                @click="close"
                class="text-sm font-medium text-zinc-300 hover:text-[var(--color-primary)] transition-colors whitespace-nowrap"
              >
                {{ t('nav.dashboard') }}
              </RouterLink>
              <RouterLink
                to="/admin/courses"
                @click="close"
                class="text-sm font-medium text-zinc-300 hover:text-[var(--color-primary)] transition-colors whitespace-nowrap"
              >
                {{ t('nav.courses') }}
              </RouterLink>
              <RouterLink
                to="/trainer/students"
                @click="close"
                class="text-sm font-medium text-zinc-300 hover:text-[var(--color-primary)] transition-colors whitespace-nowrap"
              >
                {{ t('nav.my_students') }}
              </RouterLink>
              <RouterLink
                to="/admin/newsletters"
                @click="close"
                class="text-sm font-medium text-zinc-300 hover:text-[var(--color-primary)] transition-colors whitespace-nowrap"
              >
                {{ t('nav.newsletters') }}
              </RouterLink>
            </template>
          </MegaMenu>

          <MegaMenu
            v-if="authStore.hasAnyRole(['director', 'manager'])"
            :label="t('nav.management_area')"
            link-to="/admin/dashboard"
            is-premium
          >
            <template #default="{ close }">
              <RouterLink
                to="/admin/dashboard"
                @click="close"
                class="text-sm font-medium text-zinc-300 hover:text-[var(--color-primary)] transition-colors whitespace-nowrap"
              >
                {{ t('nav.dashboard') }}
              </RouterLink>
              <RouterLink
                to="/admin/users"
                @click="close"
                class="text-sm font-medium text-zinc-300 hover:text-[var(--color-primary)] transition-colors whitespace-nowrap"
              >
                {{ t('nav.users') }}
              </RouterLink>
              <RouterLink
                to="/admin/customers"
                @click="close"
                class="text-sm font-medium text-zinc-300 hover:text-[var(--color-primary)] transition-colors whitespace-nowrap"
              >
                {{ t('nav.customers') }}
              </RouterLink>
              <RouterLink
                to="/admin/newsletters"
                @click="close"
                class="text-sm font-medium text-zinc-300 hover:text-[var(--color-primary)] transition-colors whitespace-nowrap"
              >
                {{ t('nav.newsletters') }}
              </RouterLink>
            </template>
          </MegaMenu>
        </nav>
      </div>
    </div>

    <!-- Mobile-only subbar: quick access to cart, trails, courses and
         profile — the desktop secondary nav above is hidden on mobile
         (hover-only MegaMenus, full nav lives in the hamburger drawer
         instead). Pinned to the bottom of the viewport (not part of the
         sticky header's own flow) like a native app's tab bar — `fixed`
         here anchors to the viewport regardless of being nested inside the
         sticky header, since nothing in between applies a transform.
         `translateZ(0)` forces its own compositing layer, which works
         around a known iOS Safari glitch where fixed bottom bars can
         visibly jump/reflow during pinch-zoom or the address bar
         collapsing/expanding, keeping it locked in place across zoom
         levels and viewport sizes. -->
    <div
      class="lg:hidden fixed bottom-0 left-0 right-0 z-40 w-full bg-zinc-850 border-t border-zinc-900 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.3)]"
      style="transform: translateZ(0)"
    >
      <nav class="flex items-stretch justify-around h-14" style="padding-bottom: env(safe-area-inset-bottom)">
        <RouterLink
          to="/cart"
          class="relative flex flex-col items-center justify-center gap-0.5 flex-1 text-zinc-300 hover:text-white active:text-white transition-colors"
        >
          <font-awesome-icon :icon="['fas', 'shopping-cart']" class="w-4 h-4" />
          <span class="text-[10px] font-medium">{{ t('nav.cart') }}</span>
          <span
            v-if="cartStore.itemsCount > 0"
            class="absolute top-1 right-1/4 w-4 h-4 bg-red-600 text-white text-[9px] font-bold rounded-full flex items-center justify-center"
          >
            {{ cartStore.itemsCount }}
          </span>
        </RouterLink>

        <RouterLink
          to="/trails"
          data-tour="trails"
          class="flex flex-col items-center justify-center gap-0.5 flex-1 text-zinc-300 hover:text-white active:text-white transition-colors"
        >
          <font-awesome-icon :icon="['fas', 'route']" class="w-4 h-4" />
          <span class="text-[10px] font-medium">{{ t('nav.my_trails') }}</span>
        </RouterLink>

        <RouterLink
          to="/my-courses"
          data-tour="my-courses"
          class="flex flex-col items-center justify-center gap-0.5 flex-1 text-zinc-300 hover:text-white active:text-white transition-colors"
        >
          <font-awesome-icon :icon="['fas', 'book-open']" class="w-4 h-4" />
          <span class="text-[10px] font-medium">{{ t('nav.my_courses') }}</span>
        </RouterLink>

        <RouterLink
          :to="{ name: 'search' }"
          class="flex flex-col items-center justify-center gap-0.5 flex-1 text-zinc-300 hover:text-white active:text-white transition-colors"
        >
          <font-awesome-icon :icon="['fas', 'search']" class="w-4 h-4" />
          <span class="text-[10px] font-medium">{{ t('nav.search') }}</span>
        </RouterLink>
      </nav>
    </div>

    <Transition name="fade">
      <div
        v-if="mobileMenuOpen"
        @click="closeMobileMenu"
        class="fixed top-20 left-0 right-0 bottom-0 bg-black/50 z-40 lg:hidden"
      ></div>
    </Transition>

    <!-- Starts right below the topbar (top-20 = the mobile topbar's own h-20)
         instead of the full viewport height — it used to start at the very
         top and only look like it began lower because the topbar's higher
         z-index painted over it, which read as the header being "behind"
         the drawer's backdrop for a moment. -->
    <Transition name="slide">
      <div
        v-if="mobileMenuOpen"
        class="fixed top-20 left-0 right-0 bottom-0 w-full bg-zinc-800 shadow-xl z-50 lg:hidden overflow-y-auto"
      >
        <div class="px-4 pt-5 pb-8">
          <!-- Profile summary — avatar, name, email and a shortcut to edit
               the profile, mirroring what UserDropdown shows on desktop
               (which is hidden here). First thing in the drawer, above
               navigation, since "who am I logged in as" is the most
               orienting info on a mobile menu. For a visitor there's no
               profile to show — just the two entry points into a session. -->
          <div
            v-if="authStore.isAuthenticated"
            class="flex flex-col items-center text-center gap-3 rounded-2xl bg-zinc-700/25 px-4 py-6 mb-4"
          >
            <div class="w-16 h-16 rounded-full bg-zinc-700 flex items-center justify-center text-xl font-bold text-zinc-50">
              {{ userInitials }}
            </div>
            <div>
              <p class="text-base font-semibold text-zinc-50">{{ userName }}</p>
              <p class="text-sm text-zinc-400">{{ userEmail }}</p>
            </div>
            <RouterLink
              to="/profile"
              @click="closeMobileMenu"
              class="px-4 py-2 rounded-lg text-sm font-medium text-white transition-opacity active:opacity-80"
              :style="{ background: primaryColor }"
            >
              {{ t('user_menu.edit_profile') }}
            </RouterLink>
          </div>

          <div v-else class="flex items-center gap-3 rounded-2xl bg-zinc-700/25 px-4 py-5 mb-4">
            <RouterLink
              to="/login"
              @click="closeMobileMenu"
              class="flex-1 text-center px-4 py-2.5 rounded-lg text-sm font-medium text-zinc-50 bg-zinc-700/60 active:bg-zinc-700 transition-colors"
            >
              {{ t('nav.login') }}
            </RouterLink>
            <RouterLink
              to="/signup"
              @click="closeMobileMenu"
              class="flex-1 text-center px-4 py-2.5 rounded-lg text-sm font-medium text-white bg-red-600 active:bg-red-700 transition-colors"
            >
              {{ t('nav.create_account') }}
            </RouterLink>
          </div>

          <!-- Same links as the desktop secondary nav / MegaMenus, but as a
               tap-friendly accordion — MegaMenu opens on hover, which
               doesn't fire reliably on touch, so it can't be reused as-is
               here. Grouped card + left-aligned icon/label rows, matching
               how native settings/nav sheets are actually built (a
               centered list reads oddly once labels vary in length). -->
          <nav class="rounded-2xl bg-zinc-700/25 divide-y divide-zinc-900/40 overflow-hidden">
            <template v-for="item in mobileNavItems" :key="item.key || item.to">
              <RouterLink
                v-if="!item.links"
                :to="item.to"
                @click="closeMobileMenu"
                class="flex items-center gap-3 px-4 py-3.5 active:bg-zinc-700/50 transition-colors"
              >
                <span class="mobile-nav-icon">
                  <font-awesome-icon :icon="['fas', item.icon]" class="w-4 h-4" />
                </span>
                <span class="text-[15px] font-medium text-zinc-100">{{ item.label }}</span>
              </RouterLink>

              <div v-else>
                <button
                  type="button"
                  @click="toggleMobileSection(item.key)"
                  class="w-full flex items-center gap-3 px-4 py-3.5 active:bg-zinc-700/50 transition-colors"
                >
                  <span class="mobile-nav-icon">
                    <font-awesome-icon :icon="['fas', item.icon]" class="w-4 h-4" />
                  </span>
                  <span class="text-[15px] font-medium text-zinc-100">{{ item.label }}</span>
                  <!-- Plus/minus toggle: two bars, one fixed (horizontal) and
                       one that rotates 90°→0° — at 90° it forms the "+"
                       stroke, at 0° it lands on top of the fixed bar and
                       reads as "−". -->
                  <span class="relative ml-auto w-3.5 h-3.5 flex-shrink-0">
                    <span class="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-[2px] bg-zinc-500 rounded-full"></span>
                    <span
                      class="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-[2px] bg-zinc-500 rounded-full transition-transform duration-200"
                      :class="openMobileSection === item.key ? 'rotate-0' : 'rotate-90'"
                    ></span>
                  </span>
                </button>

                <!-- Plain indented list — no rail/dots, just generous
                     spacing and a muted-to-bright color shift on press. The
                     grid-rows trick animates smoothly to the content's real
                     height on open/close without any JS measuring, which is
                     most of what makes an accordion feel polished instead
                     of an abrupt v-show toggle. -->
                <div
                  class="grid transition-[grid-template-rows] duration-300 ease-in-out"
                  :style="{ gridTemplateRows: openMobileSection === item.key ? '1fr' : '0fr' }"
                >
                  <div class="overflow-hidden">
                    <div class="bg-zinc-900/20 py-1">
                      <RouterLink
                        v-for="link in item.links"
                        :key="link.to"
                        :to="link.to"
                        @click="closeMobileMenu"
                        class="flex items-center justify-between gap-2 py-3.5 pl-6 pr-4 text-sm font-medium text-zinc-400 active:text-white transition-colors"
                      >
                        {{ link.label }}
                        <font-awesome-icon :icon="['fas', 'chevron-right']" class="w-3 h-3 text-zinc-600 flex-shrink-0" />
                      </RouterLink>
                    </div>
                  </div>
                </div>
              </div>
            </template>
          </nav>

          <!-- Account/preferences — covers what UserDropdown handles on
               desktop, so it can stay hidden on mobile without losing
               access to any of this. Same card treatment as the nav above,
               its own group so it reads as a distinct section. -->
          <nav class="mt-4 rounded-2xl bg-zinc-700/25 divide-y divide-zinc-900/40 overflow-hidden">
            <div class="flex items-center gap-3 px-4 py-3.5">
              <span class="mobile-nav-icon">
                <font-awesome-icon :icon="['fas', 'moon']" class="w-4 h-4" />
              </span>
              <span class="text-[15px] font-medium text-zinc-100">{{ t('user_menu.dark_mode') }}</span>
              <ToggleSwitch v-model="isDark" class="ml-auto" />
            </div>

            <div>
              <button
                type="button"
                @click="toggleMobileSection('language')"
                class="w-full flex items-center gap-3 px-4 py-3.5 active:bg-zinc-700/50 transition-colors"
              >
                <span class="mobile-nav-icon">
                  <span :class="`fi fi-${currentLanguage.countryCode}`" style="font-size: 1.1rem;"></span>
                </span>
                <span class="text-[15px] font-medium text-zinc-100">{{ currentLanguage.label }}</span>
                <span class="relative ml-auto w-3.5 h-3.5 flex-shrink-0">
                  <span class="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-[2px] bg-zinc-500 rounded-full"></span>
                  <span
                    class="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-[2px] bg-zinc-500 rounded-full transition-transform duration-200"
                    :class="openMobileSection === 'language' ? 'rotate-0' : 'rotate-90'"
                  ></span>
                </span>
              </button>

              <div
                class="grid transition-[grid-template-rows] duration-300 ease-in-out"
                :style="{ gridTemplateRows: openMobileSection === 'language' ? '1fr' : '0fr' }"
              >
                <div class="overflow-hidden">
                  <div class="bg-zinc-900/20 py-1">
                    <button
                      v-for="lang in languages"
                      :key="lang.code"
                      type="button"
                      @click="setLanguage(lang.code)"
                      class="w-full flex items-center gap-3 py-3.5 pl-6 pr-4 text-sm transition-colors"
                      :class="locale === lang.code ? 'text-white font-semibold' : 'text-zinc-400 active:text-white'"
                    >
                      <span :class="`fi fi-${lang.countryCode}`" style="font-size: 1rem;"></span>
                      {{ lang.label }}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              @click="handleMobileHelp"
              class="w-full flex items-center gap-3 px-4 py-3.5 active:bg-zinc-700/50 transition-colors"
            >
              <span class="mobile-nav-icon">
                <font-awesome-icon :icon="['fas', 'question-circle']" class="w-4 h-4" />
              </span>
              <span class="text-[15px] font-medium text-zinc-100">{{ t('user_menu.help_center') }}</span>
            </button>
          </nav>

          <!-- Logout isolated in its own card, same convention as iOS/Android
               settings screens — a destructive/session-ending action reads
               better set apart from routine navigation. Nothing to log out
               of for a visitor. -->
          <button
            v-if="authStore.isAuthenticated"
            type="button"
            @click="handleMobileLogout"
            class="w-full mt-4 flex items-center gap-3 px-4 py-3.5 rounded-2xl bg-zinc-700/25 text-red-400 active:bg-red-950/40 transition-colors"
          >
            <span class="mobile-nav-icon !text-red-400">
              <font-awesome-icon :icon="['fas', 'sign-out-alt']" class="w-4 h-4" />
            </span>
            <span class="text-[15px] font-medium">{{ t('user_menu.logout') }}</span>
          </button>
        </div>
      </div>
    </Transition>
  </header>

  <!-- Drawer de ajuda -->
  <HelpDrawer />
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { RouterLink, useRouter, useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useTenantStore } from '@/stores/tenant.store'
import { useCartStore } from '@/stores/cart.store'
import { useAuthStore } from '@/stores/auth.store'
import { useTenantColors } from '@/composables/useTenantColors'
import { useBlobImage } from '@/composables/useBlobImage'
import { useDarkMode } from '@/composables/useDarkMode'
import { useLanguage } from '@/composables/useLanguage'
import { useDropdown } from '@/composables/useDropdown'
import { useHeaderSearch } from '@/composables/useHeaderSearch'
import { useCheckoutLoginBalloon } from '@/composables/useCheckoutLoginBalloon'
import { CartDropdown, CheckoutLoginBalloon } from '@/components/cart'
import { MegaMenu, UserDropdown } from '@/components/common'
import ToggleSwitch from '@/components/common/ToggleSwitch.vue'
import LogoSwap from '@/components/common/LogoSwap.vue'
import HelpDrawer from '@/components/common/HelpDrawer.vue'
import { useHelp } from '@/composables/useHelp'
import { isCoursesMenuVisible } from '@/config/features'

const router = useRouter()
const route = useRoute()
const tenantStore = useTenantStore()
const cartStore = useCartStore()
const authStore = useAuthStore()

// A logo gravada pelo webhook do Azure não é uma URL carregável: pede a URL de leitura (só para quem está logado)
const { url: tenantLogoUrl, loading: tenantLogoLoading } = useBlobImage({
  stored: () => tenantStore.tenantLogo,
  originId: () => tenantStore.tenantId,
  origin: 'tenants',
  inputAlias: 'logo',
})
const showCoursesMenu = computed(() => isCoursesMenuVisible(authStore.role))

// Balão que avisa, saindo do "Entrar", que é preciso entrar pra finalizar a compra
// (só na tela do carrinho, pra visitante com itens) — ver useCheckoutLoginBalloon.
const {
  visible: checkoutBalloonVisible,
  dismiss: dismissCheckoutBalloon,
  loginRoute: checkoutLoginRoute,
} = useCheckoutLoginBalloon({ authStore, cartStore, route })
const { openHelp } = useHelp()
const { primaryColor, secondaryColor } = useTenantColors()
const { isDark } = useDarkMode()
const { locale, languages, currentLanguage, setLanguage: setLang } = useLanguage()
const { t } = useI18n()

// Guest topbar language switcher (desktop only) — a standalone trigger since
// there's no account menu to nest it inside when nobody's logged in.
const {
  isOpen: isGuestLangOpen,
  triggerRef: guestLangTriggerRef,
  dropdownRef: guestLangDropdownRef,
  toggle: toggleGuestLang,
  close: closeGuestLang,
} = useDropdown()

function selectGuestLanguage(code) {
  setLang(code)
  closeGuestLang()
}

// Dropdown de sugestões da busca do header — mesmo padrão do guest language
// switcher acima (useDropdown cuida de abrir/fechar, clique fora e Escape).
const {
  isOpen: isSearchDropdownOpen,
  triggerRef: searchTriggerRef,
  dropdownRef: searchDropdownRef,
  open: openSearchDropdown,
  close: closeSearchDropdown,
} = useDropdown()

const {
  suggestions,
  isLoadingSuggestions,
  handleInput: loadSuggestionsDebounced,
  handleFocus: loadSuggestionsNow,
  clearSuggestions,
} = useHeaderSearch()

// Same logic as UserDropdown's profile header (which is hidden on mobile) —
// duplicated rather than shared since it's a handful of lines and pulling in
// a whole extra composable for it isn't worth it.
const userName = computed(() => authStore.user?.name || 'Usuário')
const userEmail = computed(() => authStore.user?.email || '')
const userInitials = computed(() => {
  if (!authStore.user?.name) return 'U'
  const names = authStore.user.name.split(' ')
  if (names.length >= 2) {
    return (names[0][0] + names[1][0]).toUpperCase()
  }
  return authStore.user.name.substring(0, 2).toUpperCase()
})

const searchQuery = ref('')
const mobileMenuOpen = ref(false)
const isScrolled = ref(false)
let scrollTimeout = null

// Mirrors the desktop secondary nav / MegaMenu content as a flat list the
// mobile drawer can render as a tap-friendly accordion. "My trails"/"My
// courses" live in the bottom subbar instead now, not duplicated here.
const mobileNavItems = computed(() => [
  { to: '/news', label: t('nav.news'), icon: 'newspaper' },
  {
    key: 'trainings',
    label: t('nav.trainings_menu'),
    icon: 'graduation-cap',
    links: [
      { to: '/trainings/career-paths', label: t('nav.career_paths') },
      { to: '/trainings/bootcamps', label: t('nav.bootcamps') },
      { to: '/trainings/specializations', label: t('nav.specializations') },
    ],
  },
  ...(showCoursesMenu.value
    ? [
        {
          key: 'courses',
          label: t('nav.courses'),
          icon: 'book-open',
          links: [
            { to: '/courses', label: t('nav.all_courses') },
            { to: '/courses/popular', label: t('nav.most_popular') },
            { to: '/courses/new', label: t('nav.new_courses') },
            { to: '/courses/free', label: t('nav.free_courses') },
          ],
        },
      ]
    : []),
  {
    key: 'technologies',
    label: t('nav.technologies'),
    icon: 'microchip',
    links: [
      { to: '/technologies', label: t('nav.all_technologies') },
      { to: '/technologies/area-1', label: t('nav.tech_area_1') },
      { to: '/technologies/area-2', label: t('nav.tech_area_2') },
      { to: '/technologies/area-3', label: t('nav.tech_area_3') },
      { to: '/technologies/area-4', label: t('nav.tech_area_4') },
      { to: '/technologies/area-5', label: t('nav.tech_area_5') },
    ],
  },
  {
    key: 'people',
    label: t('nav.for_people'),
    icon: 'user',
    links: [
      { to: '/people/plans', label: t('nav.individual_plans') },
      { to: '/people/benefits', label: t('nav.benefits') },
      { to: '/people/exams', label: t('nav.leveling_exams') },
      { to: '/people/certificates', label: t('nav.certificates') },
    ],
  },
  {
    key: 'companies',
    label: t('nav.for_companies'),
    icon: 'building',
    links: [
      { to: '/companies/plans', label: t('nav.business_plans') },
      { to: '/companies/trainings', label: t('nav.corporate_trainings') },
      { to: '/companies/analytics', label: t('nav.analytics') },
      { to: '/companies/support', label: t('nav.dedicated_support') },
      { to: '/companies/success-stories', label: t('nav.success_stories') },
    ],
  },
  {
    key: 'administration',
    label: t('nav.administration'),
    icon: 'shield-halved',
    roles: ['admin', 'developer'],
    links: [
      { to: '/admin/dashboard', label: t('nav.dashboard') },
      { to: '/admin/courses', label: t('nav.courses') },
      { to: '/admin/categories', label: t('nav.trainings') },
      { to: '/admin/entities', label: t('nav.entities') },
      { to: '/admin/tenants', label: t('nav.tenants') },
      // — Admin e Developer, como o resto desta seção
      ...(authStore.hasAnyRole(['admin', 'developer']) ? [{ to: '/admin/customers', label: t('nav.customers') }] : []),
      { to: '/admin/groups', label: t('nav.groups') },
      { to: '/admin/users', label: t('nav.users') },
      { to: '/admin/newsletters', label: t('nav.newsletters') },
      { to: '/admin/achievements', label: t('nav.achievements') },
      { to: '/admin/system/logs', label: t('nav.system_logs') },
      { to: '/admin/system/monitoring', label: t('nav.system_monitoring') },
    ],
  },
  {
    key: 'trainer-area',
    label: t('nav.trainer_area'),
    icon: 'chalkboard-user',
    roles: ['trainer'],
    links: [
      { to: '/admin/dashboard', label: t('nav.dashboard') },
      { to: '/admin/courses', label: t('nav.courses') },
      { to: '/trainer/students', label: t('nav.my_students') },
      { to: '/admin/newsletters', label: t('nav.newsletters') },
    ],
  },
  {
    key: 'management-area',
    label: t('nav.management_area'),
    icon: 'chart-line',
    roles: ['director', 'manager'],
    links: [
      { to: '/admin/dashboard', label: t('nav.dashboard') },
      { to: '/admin/users', label: t('nav.users') },
      { to: '/admin/customers', label: t('nav.customers') },
      { to: '/admin/newsletters', label: t('nav.newsletters') },
    ],
  },
].filter((item) => !item.roles || authStore.hasAnyRole(item.roles)))

const openMobileSection = ref(null)
function toggleMobileSection(key) {
  openMobileSection.value = openMobileSection.value === key ? null : key
}

function setLanguage(code) {
  setLang(code)
  openMobileSection.value = null
}

function handleMobileHelp() {
  closeMobileMenu()
  openHelp()
}

async function handleMobileLogout() {
  try {
    await authStore.logout()
  } finally {
    closeMobileMenu()
    router.push({ name: 'login' })
  }
}

const handleScroll = () => {
  const currentScrollY = window.scrollY

  if (scrollTimeout) {
    clearTimeout(scrollTimeout)
  }

  scrollTimeout = setTimeout(() => {
    isScrolled.value = currentScrollY > 5
  }, 200)
}

const handleSearch = () => {
  if (searchQuery.value.trim()) {
    closeSearchDropdown()
    router.push({ name: 'search', query: { q: searchQuery.value } })
  }
}

const onSearchFocus = () => {
  openSearchDropdown()
  loadSuggestionsNow(searchQuery.value)
}

const onSearchInput = () => {
  if (!isSearchDropdownOpen.value) openSearchDropdown()
  loadSuggestionsDebounced(searchQuery.value)
}

const goToSuggestion = (course) => {
  closeSearchDropdown()
  clearSuggestions()
  searchQuery.value = ''
  router.push({ name: 'course-details', params: { id: course.id } })
}

const toggleMobileMenu = () => {
  mobileMenuOpen.value = !mobileMenuOpen.value
  if (mobileMenuOpen.value) {
    document.body.style.overflow = 'hidden'
  } else {
    document.body.style.overflow = ''
    openMobileSection.value = null
  }
}

const closeMobileMenu = () => {
  mobileMenuOpen.value = false
  document.body.style.overflow = ''
  openMobileSection.value = null
}

onMounted(() => {
  window.addEventListener('scroll', handleScroll, { passive: true })
})

onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll)
  if (scrollTimeout) {
    clearTimeout(scrollTimeout)
  }
})
</script>

<style scoped>
/* Fixed-width slot (no badge/box) for every row's icon in the mobile
   drawer — keeps a consistent left anchor so labels of different lengths
   still line up, without the boxed-icon look. */
.mobile-nav-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 1.5rem;
  color: #a1a1aa;
}

/* Tailwind has no "850" step (zinc jumps 800 → 900), so bg-zinc-850 never
   generated real CSS — every element using it (this one included) rendered
   with a transparent background. Defining it ourselves fixes all of them
   at once, using the same tone already established for the 850 gradient
   stops below. */
.bg-zinc-850 {
  background-color: #27272a;
}

.from-zinc-850 {
  --tw-gradient-from: #27272a;
}

.to-zinc-850 {
  --tw-gradient-to: #1f1f23;
}

.scrollbar-hide {
  -ms-overflow-style: none;
  scrollbar-width: none;
}

.scrollbar-hide::-webkit-scrollbar {
  display: none;
}

header {
  box-shadow:
    0 4px 6px -1px rgba(0, 0, 0, 0.3),
    0 2px 4px -1px rgba(0, 0, 0, 0.2);
}

.shadow-inner {
  box-shadow: inset 0 2px 4px 0 rgba(0, 0, 0, 0.4);
}

.is-scrolled .secondary-nav {
  max-height: 0;
  opacity: 0;
}

.secondary-nav {
  max-height: 48px;
  opacity: 1;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.slide-enter-active,
.slide-leave-active {
  transition: transform 0.3s ease;
}

.slide-enter-from,
.slide-leave-to {
  transform: translateY(-100%);
}
</style>
