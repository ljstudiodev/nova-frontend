import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth.store'
import DefaultLayout from '@/layouts/DefaultLayout.vue'
import LoginView from '@/views/auth/LoginView.vue'
import SignupView from '@/views/auth/SignupView.vue'
// Import estático de propósito: se o chunk de uma rota falhar ao baixar, a tela de
// erro precisa já estar no bundle principal, senão a própria falha a derrubaria.
import ServerErrorView from '@/views/errors/ServerErrorView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: LoginView,
      meta: { guest: true },
    },
    {
      path: '/signup',
      name: 'signup',
      component: SignupView,
      meta: { guest: true },
    },
    {
      path: '/reset-password',
      name: 'reset-password',
      component: () => import('@/views/auth/ResetPasswordView.vue'),
      meta: { guest: true },
    },
    {
      path: '/verify-email',
      name: 'verify-email',
      component: () => import('@/views/auth/VerifyEmailView.vue'),
      meta: { public: true },
    },
    {
      path: '/preferences',
      name: 'preferences',
      component: () => import('@/views/preferences/PreferencesView.vue'),
    },
    {
      path: '/',
      component: DefaultLayout,
      children: [
        {
          path: '',
          name: 'home',
          component: () => import('@/views/public/home/HomeView.vue'),
          meta: { public: true },
        },
        {
          path: 'error',
          name: 'server-error',
          component: ServerErrorView,
          meta: { public: true },
        },
        {
          path: 'admin/courses',
          name: 'admin-courses',
          component: () => import('@/views/courses/CoursesManageView.vue'),
          meta: { roles: ['Admin', 'Developer', 'Trainer'] },
        },
        {
          path: 'admin/courses/create',
          name: 'admin-courses-create',
          component: () => import('@/views/courses/CourseWizardView.vue'),
          // fullHeight: tela de fluxo — ocupa a altura da janela, sem rodapé e sem rolagem da página.
          meta: { roles: ['Admin', 'Developer', 'Trainer'], fullHeight: true },
        },
        {
          path: '/courses/:id',
          name: 'course-details',
          component: () => import('@/views/courses/CourseDetails.vue'),
          meta: { public: true },
        },
        {
          // Not public on purpose: a visitor is sent to the login page and returns to this screen.
          path: '/courses/:id/enroll',
          name: 'course-enroll',
          component: () => import('@/views/courses/CourseEnrollView.vue'),
        },
        {
          path: '/my-courses/:id',
          name: 'my-course-details',
          component: () => import('@/views/courses/MyCourseDetails.vue'),
        },
        {
          path: '/courses/:courseId/lessons/:lessonId',
          name: 'lesson-details',
          component: () => import('@/views/courses/LessonDetails.vue'),
        },
        {
          path: 'admin/courses/:id/edit',
          name: 'course-edit',
          component: () => import('@/views/courses/CourseEditView.vue'),
          meta: { roles: ['Admin', 'Developer', 'Trainer'] },
        },
        {
          path: 'admin/categories',
          name: 'admin-trainings',
          component: () => import('@/views/trainings/TrainingsManageView.vue'),
          meta: { roles: ['Admin', 'Developer'] },
        },
        {
          path: 'admin/categories/create',
          name: 'admin-trainings-create',
          component: () => import('@/views/trainings/TrainingCreateView.vue'),
          meta: { roles: ['Admin', 'Developer'] },
        },
        {
          path: 'admin/categories/:id/edit',
          name: 'admin-trainings-edit',
          component: () => import('@/views/trainings/TrainingEditView.vue'),
          meta: { roles: ['Admin', 'Developer'] },
        },
        // Treinamento virou Categoria: os endereços antigos continuam funcionando.
        { path: 'admin/trainings', redirect: (to) => ({ path: '/admin/categories', query: to.query }) },
        { path: 'admin/trainings/create', redirect: '/admin/categories/create' },
        { path: 'admin/trainings/:id/edit', redirect: (to) => `/admin/categories/${to.params.id}/edit` },
        {
          path: 'trails',
          name: 'trails',
          component: () => import('@/views/courses/TrailsManageView.vue'),
        },
        {
          path: 'trails/create',
          name: 'trails-create',
          component: () => import('@/views/courses/TrailWizardView.vue'),
        },
        {
          path: 'trails/:id',
          name: 'trails-view',
          component: () => import('@/views/courses/TrailDetailsView.vue'),
        },
        {
          path: 'trails/:id/edit',
          name: 'trails-edit',
          component: () => import('@/views/courses/TrailWizardView.vue'),
        },
        {
          path: 'exams/result/:courseId',
          name: 'exam-result',
          component: () => import('@/views/exams/ExamResultView.vue'),
        },
        {
          path: 'exams/:courseId',
          name: 'exam',
          component: () => import('@/views/exams/ExamView.vue'),
        },
        {
          path: 'exams/:courseId/lessons/:lessonId/:examId',
          name: 'exam-simple',
          component: () => import('@/views/exams/ExamSimpleView.vue'),
        },
        {
          path: 'contact',
          name: 'contact',
          component: () => import('@/views/public/contact/ContactView.vue'),
          meta: { public: true },
        },
        {
          path: 'my-courses',
          name: 'my-courses',
          component: () => import('@/views/courses/MyCoursesView.vue'),
        },
        {
          path: 'my-exam-attempts',
          name: 'my-exam-attempts',
          component: () => import('@/views/exams/MyExamAttemptsView.vue'),
        },
        {
          path: 'courses',
          name: 'courses-catalog',
          component: () => import('@/views/public/catalog/CoursesCatalogView.vue'),
          meta: { public: true },
        },
        {
          path: 'courses/popular',
          name: 'courses-popular',
          component: () => import('@/views/public/catalog/CoursesPopularView.vue'),
          meta: { public: true },
        },
        {
          path: 'courses/new',
          name: 'courses-new',
          component: () => import('@/views/public/catalog/CoursesNewView.vue'),
          meta: { public: true },
        },
        {
          path: 'courses/free',
          name: 'courses-free',
          component: () => import('@/views/public/catalog/CoursesFreeView.vue'),
          meta: { public: true },
        },
        {
          path: 'search',
          name: 'search',
          component: () => import('@/views/public/search/SearchView.vue'),
          meta: { public: true },
        },
        {
          path: 'cart',
          name: 'cart',
          component: () => import('@/views/cart/CartView.vue'),
          meta: { public: true },
        },
        {
          path: 'checkout',
          name: 'checkout',
          component: () => import('@/views/cart/CheckoutView.vue'),
        },
        {
          path: 'order-confirmation/:orderId',
          name: 'order-confirmation',
          component: () => import('@/views/cart/OrderConfirmationView.vue'),
        },
        {
          path: 'technologies',
          name: 'technologies',
          component: () => import('@/views/public/technologies/TechnologiesView.vue'),
          meta: { public: true },
        },
        {
          path: 'technologies/:techId',
          name: 'technology-detail',
          component: () => import('@/views/public/technologies/TechDetailView.vue'),
          meta: { public: true },
        },
        {
          path: 'people',
          redirect: { name: 'b2c-plans' },
        },
        {
          path: 'companies',
          redirect: { name: 'b2b-plans' },
        },
        {
          path: 'people/plans',
          name: 'b2c-plans',
          component: () => import('@/views/public/b2c/PlansView.vue'),
          meta: { public: true },
        },
        {
          path: 'people/exams',
          name: 'b2c-exams-info',
          component: () => import('@/views/public/b2c/ExamsInfoView.vue'),
          meta: { public: true },
        },
        {
          path: 'people/trainings',
          name: 'b2c-trainings',
          component: () => import('@/views/public/b2c/TrainingsView.vue'),
          meta: { public: true },
        },
        {
          path: 'people/benefits',
          name: 'b2c-benefits',
          component: () => import('@/views/public/b2c/BenefitsView.vue'),
          meta: { public: true },
        },
        {
          path: 'people/certificates',
          name: 'b2c-certificates',
          component: () => import('@/views/public/b2c/CertificatesView.vue'),
          meta: { public: true },
        },
        {
          path: 'companies/plans',
          name: 'b2b-plans',
          component: () => import('@/views/public/b2b/PlansView.vue'),
          meta: { public: true },
        },
        {
          path: 'companies/exams',
          name: 'b2b-exams-info',
          component: () => import('@/views/public/b2b/ExamsInfoView.vue'),
          meta: { public: true },
        },
        {
          path: 'companies/trainings',
          name: 'b2b-trainings',
          component: () => import('@/views/public/b2b/TrainingsView.vue'),
          meta: { public: true },
        },
        {
          path: 'companies/analytics',
          name: 'b2b-analytics-info',
          component: () => import('@/views/public/b2b/AnalyticsInfoView.vue'),
          meta: { public: true },
        },
        {
          path: 'companies/support',
          name: 'b2b-support',
          component: () => import('@/views/public/b2b/SupportView.vue'),
          meta: { public: true },
        },
        {
          path: 'companies/success-stories',
          name: 'b2b-success-stories',
          component: () => import('@/views/public/b2b/SuccessStoriesView.vue'),
          meta: { public: true },
        },
        {
          path: 'student/progress',
          name: 'student-progress',
          component: () => import('@/views/users/ProgressView.vue'),
          meta: { roles: ['student'] },
        },
        {
          path: 'achievements',
          name: 'achievements',
          component: () => import('@/views/achievements/AchievementsView.vue'),
        },
        {
          path: 'progress',
          redirect: { name: 'student-progress' },
        },
        {
          path: 'badges',
          redirect: { name: 'achievements' },
        },
        {
          path: 'student/badges',
          redirect: { name: 'achievements' },
        },
        {
          path: 'my-badges',
          redirect: { name: 'achievements' },
        },
        {
          path: 'admin/achievements',
          name: 'admin-achievements',
          component: () => import('@/views/achievements/AchievementsManageView.vue'),
          meta: { roles: ['Admin', 'Developer'] },
        },
        {
          path: 'profile',
          name: 'profile',
          component: () => import('@/views/users/ProfileView.vue'),
        },
        {
          path: 'my-certificates',
          name: 'my-certificates',
          component: () => import('@/views/certificates/MyCertificatesView.vue'),
        },
        {
          path: 'people/:id(\\d+)',
          name: 'person-profile',
          component: () => import('@/views/users/PersonProfileView.vue'),
        },
        {
          path: 'wishlist',
          name: 'wishlist',
          component: () => import('@/views/users/WishListView.vue'),
        },
        {
          path: 'news',
          name: 'news',
          component: () => import('@/views/public/news/NewsView.vue'),
          meta: { public: true },
        },
        {
          path: 'categories',
          name: 'trainings-public',
          component: () => import('@/views/public/trainings/TrainingsPublicView.vue'),
          meta: { public: true },
        },
        { path: 'trainings', redirect: (to) => ({ path: '/categories', query: to.query }) },
        {
          path: 'trainings/career-paths',
          name: 'career-paths',
          component: () => import('@/views/public/trainings/CareerPathsView.vue'),
          meta: { public: true },
        },
        {
          path: 'trainings/bootcamps',
          name: 'bootcamps',
          component: () => import('@/views/public/trainings/BootcampsView.vue'),
          meta: { public: true },
        },
        {
          path: 'trainings/specializations',
          name: 'specializations',
          component: () => import('@/views/public/trainings/SpecializationsView.vue'),
          meta: { public: true },
        },
        {
          path: 'trainer/students',
          name: 'trainer-students',
          component: () => import('@/views/users/StudentsManageView.vue'),
          meta: { roles: ['trainer'] },
        },
        {
          path: 'instructor/courses',
          redirect: { name: 'trainer-students' },
        },
        {
          path: 'instructor/students',
          redirect: { name: 'trainer-students' },
        },
        {
          path: 'admin/dashboard',
          name: 'admin-dashboard',
          component: () => import('@/views/dashboard/DashboardView.vue'),
          meta: { roles: ['Admin', 'Developer', 'Trainer', 'Director', 'Manager'] },
        },
        {
          path: 'admin/entities',
          name: 'admin-entities',
          component: () => import('@/views/entities/EntitiesManageView.vue'),
          meta: { roles: ['Admin', 'Developer'] },
        },
        {
          path: 'admin/tenants',
          name: 'admin-tenants',
          component: () => import('@/views/tenants/TenantsManageView.vue'),
          meta: { roles: ['Admin', 'Developer'] },
        },
        {
          // — Developer é Admin com permissões extras, então também acessa Clientes.
          // — Director gerencia os clientes do tenant; Manager só vê/edita o próprio.
          path: 'admin/customers',
          name: 'admin-customers',
          component: () => import('@/views/customers/CustomersManageView.vue'),
          meta: { roles: ['Admin', 'Developer', 'Director', 'Manager'] },
        },
        {
          path: 'admin/groups',
          name: 'admin-groups',
          component: () => import('@/views/groups/GroupsManageView.vue'),
          meta: { roles: ['Admin', 'Developer'] },
        },
        {
          path: 'admin/users',
          name: 'admin-users',
          component: () => import('@/views/users/UsersManageView.vue'),
          meta: { roles: ['Admin', 'Developer', 'Director', 'Manager'] },
        },
        {
          path: 'admin/newsletters',
          name: 'admin-newsletters',
          component: () => import('@/views/newsletters/NewslettersManageView.vue'),
          // — o backend libera criar/editar/excluir newsletters para estes perfis
          meta: { roles: ['Admin', 'Developer', 'Trainer', 'Director', 'Manager'] },
        },
        {
          path: 'admin/courses/:courseId/exams/create',
          name: 'exam-create',
          component: () => import('@/views/exams/ExamCreateView.vue'),
          meta: { roles: ['Admin', 'Developer', 'Trainer'] },
        },
        {
          path: 'admin/courses/:courseId/exams/:examId/edit',
          name: 'exam-edit',
          component: () => import('@/views/exams/ExamEditView.vue'),
          meta: { roles: ['Admin', 'Developer', 'Trainer'] },
        },
        {
          path: 'admin/system/api',
          name: 'admin-system-api',
          component: () => import('@/views/system/ApiView.vue'),
          meta: { roles: ['Admin', 'Developer'] },
        },
        {
          path: 'admin/system/database',
          name: 'admin-system-database',
          component: () => import('@/views/system/DatabaseView.vue'),
          meta: { roles: ['Admin', 'Developer'] },
        },
        {
          path: 'admin/system/logs',
          name: 'admin-system-logs',
          component: () => import('@/views/system/LogsView.vue'),
          meta: { roles: ['Admin', 'Developer'] },
        },
        {
          path: 'admin/system/monitoring',
          name: 'admin-system-monitoring',
          component: () => import('@/views/system/MonitoringView.vue'),
          meta: { roles: ['Admin', 'Developer'] },
        },
        {
          path: 'terms',
          name: 'terms',
          component: () => import('@/views/legal/LegalView.vue'),
          meta: { public: true, legalDoc: 'terms' },
        },
        {
          path: 'privacy',
          name: 'privacy',
          component: () => import('@/views/legal/LegalView.vue'),
          meta: { public: true, legalDoc: 'privacy' },
        },
        {
          path: 'about',
          name: 'about',
          component: () => import('@/views/public/about/AboutView.vue'),
          meta: { public: true },
        },
        {
          path: 'entities',
          name: 'entities-catalog',
          component: () => import('@/views/public/catalog/EntitiesCatalogView.vue'),
          meta: { public: true },
        },
        {
          path: 'my-trainings',
          name: 'my-trainings',
          component: () => import('@/views/trainings/MyTrainingsView.vue'),
        },
        {
          path: 'dev',
          name: 'dev-toast-preview',
          component: () => import('@/views/dev/DevToastPreviewView.vue'),
          meta: { public: true },
          beforeEnter: () => import.meta.env.DEV || '/',
        },
        {
          path: 'unauthorized',
          name: 'unauthorized',
          component: () => import('@/views/errors/UnauthorizedView.vue'),
          meta: { public: true },
        },
        {
          path: ':pathMatch(.*)*',
          name: 'not-found',
          component: () => import('@/views/errors/NotFoundView.vue'),
          meta: { public: true },
        },
      ],
    },
  ],
})

// Rotas são privadas por padrão — só ficam acessíveis a um visitante sem
// login se declararem `meta: { public: true }`. Isso evita que uma rota
// nova, esquecida sem meta nenhum, fique exposta por acidente (o inverso —
// "pública por padrão, opt-out por rota" — foi o que causou o bug anterior
// aqui: o pai `/` tinha `requiresAuth: true` e, como `to.matched` inclui os
// registros pai + filho, `.some()` fazia TODA rota herdar isso, inclusive as
// que deveriam ser públicas).
router.beforeEach((to, from, next) => {
  const authStore = useAuthStore()

  const isPublic = to.matched.some((record) => record.meta.public)
  const isGuestOnly = to.meta.guest
  const requiredRoles = to.meta.roles

  if (!isPublic && !isGuestOnly && !authStore.isAuthenticated) {
    next({
      path: '/login',
      query: { redirect: to.fullPath },
    })
    return
  }

  if (isGuestOnly && authStore.isAuthenticated) {
    const redirectTo = to.query.redirect || '/'
    next(redirectTo)
    return
  }

  // Se chegou até aqui e a rota não é pública, o usuário já está
  // autenticado (o primeiro `if` acima teria barrado o contrário).
  //
  // hasAnyRole normaliza case dos dois lados (o backend manda "Student"/
  // "Trainer" capitalizado, mas algumas rotas declaram meta.roles em
  // minúsculo, ex: student/progress → ['student']) — uma comparação crua
  // aqui barraria um Student de verdade da própria tela dele. Mesmo helper
  // já usado corretamente em Sidebar.vue.
  if (!isPublic && requiredRoles && requiredRoles.length > 0) {
    if (!authStore.hasAnyRole(requiredRoles)) {
      next('/unauthorized')
      return
    }
  }

  next()
})

export default router
