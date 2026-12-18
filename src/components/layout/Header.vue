<template>
  <header class="sticky top-4 z-40 bg-transparent mx-4">
    <div
      class="bg-white dark:bg-zinc-800 rounded-sm shadow max-w-full mx-auto px-6 h-14 flex items-center justify-between"
    >
      <nav class="flex items-center gap-2 text-sm font-medium">
        <template v-for="(crumb, index) in breadcrumbs" :key="index">
          <router-link
            v-if="index < breadcrumbs.length - 1"
            :to="crumb.path"
            class="text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
          >
            {{ crumb.label }}
          </router-link>

          <span v-else class="text-zinc-900 dark:text-zinc-100 font-semibold">
            {{ crumb.label }}
          </span>

          <svg
            v-if="index < breadcrumbs.length - 1"
            class="w-4 h-4 text-zinc-400 flex-shrink-0"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M9 5l7 7-7 7"
            />
          </svg>
        </template>
      </nav>

      <div class="flex items-center gap-4">
        <!-- Botão de Ajuda -->
        <button
          @click="openHelp"
          class="relative p-2 rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
          aria-label="Central de ajuda"
          title="Ajuda"
        >
          <svg
            class="w-5 h-5 text-zinc-600 dark:text-zinc-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        </button>

        <div class="h-8 w-px bg-zinc-300 dark:bg-zinc-600"></div>

        <div class="flex items-center gap-3">
          <div class="text-right hidden md:block">
            <p class="text-sm font-medium text-zinc-900 dark:text-zinc-100">
              {{ authStore.user?.name || 'Usuário' }}
            </p>
            <p class="text-xs text-zinc-600 dark:text-zinc-400">
              {{ authStore.user?.email || 'email@example.com' }}
            </p>
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger as-child>
              <button
                class="p-2 rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
                aria-label="Menu do usuário"
              >
                <svg
                  class="w-5 h-5 text-zinc-600 dark:text-zinc-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" class="w-56">
              <DropdownMenuLabel>{{ t('user_menu.my_account') }}</DropdownMenuLabel>
              <DropdownMenuSeparator />

              <DropdownMenuItem @click="router.push({ name: 'profile' })">
                <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                  />
                </svg>
                {{ t('user_menu.profile') }}
              </DropdownMenuItem>

              <DropdownMenuItem @click="router.push('/settings')">
                <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
                  />
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                  />
                </svg>
                {{ t('user_menu.settings') }}
              </DropdownMenuItem>

              <DropdownMenuItem @click="router.push('/purchase-history')">
                <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
                  />
                </svg>
                {{ t('user_menu.purchase_history') }}
              </DropdownMenuItem>

              <DropdownMenuItem @click="openHelp">
                <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                {{ t('user_menu.faq') }}
              </DropdownMenuItem>

              <DropdownMenuSeparator />

              <DropdownMenuItem @click="toggle">
                <svg v-if="isDark" class="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
                  <path
                    d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4 8a4 4 0 11-8 0 4 4 0 018 0zm-.464 4.95l.707.707a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414zm2.12-10.607a1 1 0 010 1.414l-.706.707a1 1 0 11-1.414-1.414l.707-.707a1 1 0 011.414 0zM17 11a1 1 0 100-2h-1a1 1 0 100 2h1zm-7 4a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zM5.05 6.464A1 1 0 106.465 5.05l-.708-.707a1 1 0 00-1.414 1.414l.707.707zm1.414 8.486l-.707.707a1 1 0 01-1.414-1.414l.707-.707a1 1 0 011.414 1.414zM4 11a1 1 0 100-2H3a1 1 0 000 2h1z"
                  />
                </svg>
                <svg v-else class="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M17.293 13.293A8 8 0 016.707 2.707a8.001 8.001 0 1010.586 10.586z" />
                </svg>
                {{ isDark ? t('user_menu.light_mode') : t('user_menu.dark_mode') }}
              </DropdownMenuItem>

              <DropdownMenuSub>
                <DropdownMenuSubTrigger>
                  <span class="mr-2 text-base leading-none">{{ currentLanguage.flag }}</span>
                  {{ currentLanguage.label }}
                </DropdownMenuSubTrigger>
                <DropdownMenuPortal>
                  <DropdownMenuSubContent>
                    <DropdownMenuItem
                      v-for="lang in languages"
                      :key="lang.code"
                      @click="setLanguage(lang.code)"
                      :class="{ 'font-semibold': locale === lang.code }"
                    >
                      <span class="mr-2 text-base leading-none">{{ lang.flag }}</span>
                      {{ lang.label }}
                    </DropdownMenuItem>
                  </DropdownMenuSubContent>
                </DropdownMenuPortal>
              </DropdownMenuSub>

              <DropdownMenuSeparator />

              <DropdownMenuItem @click="handleLogout" class="text-red-600 dark:text-red-400">
                <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                  />
                </svg>
                {{ t('user_menu.logout') }}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </div>
  </header>

  <!-- Drawer de ajuda (renderizado via Teleport no body) -->
  <HelpDrawer />
</template>

<script setup>
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth.store'
import { useDarkMode } from '@/composables/useDarkMode'
import { useLanguage } from '@/composables/useLanguage'
import { useHelp } from '@/composables/useHelp'
import { useI18n } from 'vue-i18n'
import { computed } from 'vue'
import HelpDrawer from '@/components/common/HelpDrawer.vue'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const { isDark, toggle } = useDarkMode()
const { openHelp } = useHelp()
const { t } = useI18n()
const { locale, languages, currentLanguage, setLanguage } = useLanguage()

const breadcrumbs = computed(() => {
  const name = route.name
  const h = t('breadcrumbs.home')
  const breadcrumbMap = {
    home: [{ label: h, path: '/' }],

    contact: [
      { label: h, path: '/' },
      { label: t('breadcrumbs.contact'), path: '/contact' },
    ],

    'courses-catalog': [
      { label: h, path: '/' },
      { label: t('breadcrumbs.courses'), path: '/courses' },
    ],

    news: [
      { label: h, path: '/' },
      { label: t('breadcrumbs.news'), path: '/news' },
    ],

    'trainings-public': [
      { label: h, path: '/' },
      { label: t('breadcrumbs.trainings'), path: '/categories' },
    ],

    'career-paths': [
      { label: h, path: '/' },
      { label: t('breadcrumbs.trainings_menu'), path: '/trainings/career-paths' },
      { label: t('breadcrumbs.career_paths'), path: '/trainings/career-paths' },
    ],

    bootcamps: [
      { label: h, path: '/' },
      { label: t('breadcrumbs.trainings_menu'), path: '/trainings/career-paths' },
      { label: t('breadcrumbs.bootcamps'), path: '/trainings/bootcamps' },
    ],

    specializations: [
      { label: h, path: '/' },
      { label: t('breadcrumbs.trainings_menu'), path: '/trainings/career-paths' },
      { label: t('breadcrumbs.specializations'), path: '/trainings/specializations' },
    ],

    technologies: [
      { label: h, path: '/' },
      { label: t('breadcrumbs.technologies'), path: '/technologies' },
    ],

    'technology-detail': [
      { label: h, path: '/' },
      { label: t('breadcrumbs.technologies'), path: '/technologies' },
      { label: route.params?.techId?.toString().replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) ?? '', path: route.fullPath },
    ],

    'b2c-plans': [
      { label: h, path: '/' },
      { label: t('breadcrumbs.for_people'), path: '/people/plans' },
      { label: t('breadcrumbs.plans'), path: '/people/plans' },
    ],
    'b2c-exams-info': [
      { label: h, path: '/' },
      { label: t('breadcrumbs.for_people'), path: '/people/plans' },
      { label: t('breadcrumbs.leveling_tests'), path: '/people/exams' },
    ],
    'b2c-trainings': [
      { label: h, path: '/' },
      { label: t('breadcrumbs.for_people'), path: '/people/plans' },
      { label: t('breadcrumbs.career_trails'), path: '/people/trainings' },
    ],
    'b2c-benefits': [
      { label: h, path: '/' },
      { label: t('breadcrumbs.for_people'), path: '/people/plans' },
      { label: t('breadcrumbs.benefits'), path: '/people/benefits' },
    ],
    'b2c-certificates': [
      { label: h, path: '/' },
      { label: t('breadcrumbs.for_people'), path: '/people/plans' },
      { label: t('breadcrumbs.certificates'), path: '/people/certificates' },
    ],

    'b2b-plans': [
      { label: h, path: '/' },
      { label: t('breadcrumbs.for_companies'), path: '/companies/plans' },
      { label: t('breadcrumbs.plans'), path: '/companies/plans' },
    ],
    'b2b-exams-info': [
      { label: h, path: '/' },
      { label: t('breadcrumbs.for_companies'), path: '/companies/plans' },
      { label: t('breadcrumbs.leveling_tests'), path: '/companies/exams' },
    ],
    'b2b-trainings': [
      { label: h, path: '/' },
      { label: t('breadcrumbs.for_companies'), path: '/companies/plans' },
      { label: t('breadcrumbs.trainings'), path: '/companies/trainings' },
    ],
    'b2b-analytics-info': [
      { label: h, path: '/' },
      { label: t('breadcrumbs.for_companies'), path: '/companies/plans' },
      { label: t('breadcrumbs.analytics'), path: '/companies/analytics' },
    ],
    'b2b-support': [
      { label: h, path: '/' },
      { label: t('breadcrumbs.for_companies'), path: '/companies/plans' },
      { label: t('breadcrumbs.support'), path: '/companies/support' },
    ],
    'b2b-success-stories': [
      { label: h, path: '/' },
      { label: t('breadcrumbs.for_companies'), path: '/companies/plans' },
      { label: t('breadcrumbs.success_stories'), path: '/companies/success-stories' },
    ],

    'student-progress': [
      { label: h, path: '/' },
      { label: t('breadcrumbs.my_progress'), path: '/student/progress' },
    ],
    'achievements': [
      { label: h, path: '/' },
      { label: t('breadcrumbs.my_achievements'), path: '/achievements' },
    ],

    'trainer-courses': [
      { label: h, path: '/' },
      { label: t('breadcrumbs.trainer'), path: '/trainer/courses' },
      { label: t('breadcrumbs.my_courses'), path: '/trainer/courses' },
    ],
    'trainer-students': [
      { label: h, path: '/' },
      { label: t('breadcrumbs.trainer'), path: '/trainer/courses' },
      { label: t('breadcrumbs.my_students'), path: '/trainer/students' },
    ],

    'admin-dashboard': [
      { label: h, path: '/' },
      { label: t('breadcrumbs.admin'), path: '/admin/dashboard' },
      { label: t('breadcrumbs.dashboard'), path: '/admin/dashboard' },
    ],

    'admin-trainings': [
      { label: h, path: '/' },
      { label: t('breadcrumbs.admin'), path: '/admin/dashboard' },
      { label: t('breadcrumbs.trainings'), path: '/admin/categories' },
    ],
    'admin-trainings-create': [
      { label: h, path: '/' },
      { label: t('breadcrumbs.admin'), path: '/admin/dashboard' },
      { label: t('breadcrumbs.trainings'), path: '/admin/categories' },
      { label: t('breadcrumbs.create'), path: '/admin/categories/create' },
    ],
    'admin-trainings-edit': [
      { label: h, path: '/' },
      { label: t('breadcrumbs.admin'), path: '/admin/dashboard' },
      { label: t('breadcrumbs.trainings'), path: '/admin/categories' },
      { label: t('breadcrumbs.edit'), path: route.fullPath },
    ],

    'admin-entities': [
      { label: h, path: '/' },
      { label: t('breadcrumbs.admin'), path: '/admin/dashboard' },
      { label: t('breadcrumbs.entities'), path: '/admin/entities' },
    ],

    'admin-tenants': [
      { label: h, path: '/' },
      { label: t('breadcrumbs.admin'), path: '/admin/dashboard' },
      { label: t('breadcrumbs.tenants'), path: '/admin/tenants' },
    ],

    'admin-courses': [
      { label: h, path: '/' },
      { label: t('breadcrumbs.admin'), path: '/admin/dashboard' },
      { label: t('breadcrumbs.courses'), path: '/admin/courses' },
    ],

    'admin-users': [
      { label: h, path: '/' },
      { label: t('breadcrumbs.admin'), path: '/admin/dashboard' },
      { label: t('breadcrumbs.users'), path: '/admin/users' },
    ],

    'admin-newsletters': [
      { label: h, path: '/' },
      { label: t('breadcrumbs.admin'), path: '/admin/dashboard' },
      { label: t('breadcrumbs.newsletters'), path: '/admin/newsletters' },
    ],

    'developer-logs': [
      { label: h, path: '/' },
      { label: t('breadcrumbs.system'), path: '/developer/logs' },
      { label: t('breadcrumbs.logs'), path: '/developer/logs' },
    ],
    'developer-api': [
      { label: h, path: '/' },
      { label: t('breadcrumbs.system'), path: '/developer/logs' },
      { label: t('breadcrumbs.api_integrations'), path: '/developer/api' },
    ],
    'developer-monitoring': [
      { label: h, path: '/' },
      { label: t('breadcrumbs.system'), path: '/developer/logs' },
      { label: t('breadcrumbs.monitoring'), path: '/developer/monitoring' },
    ],
    'developer-database': [
      { label: h, path: '/' },
      { label: t('breadcrumbs.system'), path: '/developer/logs' },
      { label: t('breadcrumbs.database'), path: '/developer/database' },
    ],
  }

  return breadcrumbMap[name] || [{ label: h, path: '/' }]
})

async function handleLogout() {
  try {
    await authStore.logout()
    router.push({ name: 'login' })
  } catch {
    router.push({ name: 'login' })
  }
}
</script>
