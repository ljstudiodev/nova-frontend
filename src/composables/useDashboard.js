import { ref, computed, unref } from 'vue'
import { useI18n } from 'vue-i18n'
import dashboardService from '@/services/dashboard.service'
import { sectionsToCsv, downloadTextFile } from '@/lib/csvExport'
import { printCurrentPage } from '@/lib/printExport'
import { getDashboardScopeConfig } from '@/composables/useDashboardScope'

const PEOPLE_LABEL_KEYS = {
  total_users: 'dashboard.total_users',
  total_students: 'dashboard.total_students',
  total_trainers: 'dashboard.total_trainers',
  total_managers: 'dashboard.admins',
  total_tenants: 'dashboard.total_tenants',
}

export const GRANULARITIES = ['day', 'week', 'month']

const SERIES_TITLE_KEYS = {
  enrollments: {
    day: 'dashboard.enrollments_by_day',
    week: 'dashboard.enrollments_by_week',
    month: 'dashboard.enrollments_by_month',
  },
  activity: {
    day: 'dashboard.active_users_by_day',
    week: 'dashboard.active_users_by_week',
    month: 'dashboard.active_users_by_month',
  },
}

// "month" é o padrão do backend: sem parâmetro ele devolve os últimos 6 meses.
const granularityParam = (granularity) => (granularity === 'month' ? undefined : granularity)

/**
 * useDashboard — data fetching and formatting helpers for DashboardView.
 *
 * Encapsulates all direct calls to dashboardService and derived formatting
 * functions so the view is left as pure orchestration.
 *
 * @param {Object} [options]
 * @param {import('vue').Ref<string>|string} [options.scope='platform']  Escopo do
 *   dashboard (ver useDashboardScope) — define quais métricas de "Pessoas" existem.
 */
export function useDashboard({ scope = 'platform' } = {}) {
  const { t } = useI18n()

  // ─── State ────────────────────────────────────────────────────────────────
  const loading = ref(false)

  const stats = ref({
    total_users: 0,
    total_students: 0,
    total_trainers: 0,
    total_managers: 0,
    total_courses: 0,
    total_nodes: 0,
    total_lessons: 0,
    average_lessons_per_course: 0,
    total_enrollments: 0,
    completion_rate: 0,
    total_tenants: 0,
    total_exams: 0,
    total_exam_attempts: 0,
    exam_pass_rate: 0,
  })

  const mostAcquiredCourses = ref([])
  const mostCompletedCourses = ref([])
  const enrollmentsByMonth = ref([])
  const userActivityByMonth = ref([])

  // Granularidade (dia/semana/mês) de cada gráfico de linha; mês é o padrão ao abrir a tela.
  const enrollmentsGranularity = ref('month')
  const activityGranularity = ref('month')
  const enrollmentsLoading = ref(false)
  const activityLoading = ref(false)

  // ─── People metrics (depend on the dashboard scope) ──────────────────────
  const scopeConfig = computed(() => getDashboardScopeConfig(unref(scope)))

  const toPeopleRow = (key) => ({
    key,
    label: t(PEOPLE_LABEL_KEYS[key]),
    value: stats.value[key],
  })

  const peopleRows = computed(() => scopeConfig.value.peopleMetricKeys.map(toPeopleRow))
  const headlinePeople = computed(() => toPeopleRow(scopeConfig.value.headlinePeopleKey))

  // ─── Load ─────────────────────────────────────────────────────────────────
  const loadDashboardData = async () => {
    loading.value = true
    try {
      const [
        statsData,
        enrollmentsData,
        coursesData,
        completedCoursesData,
        activityData,
      ] = await Promise.all([
        dashboardService.getStats(),
        dashboardService.getEnrollmentsByMonth(granularityParam(enrollmentsGranularity.value)),
        dashboardService.getMostAcquiredCourses('month', 5),
        dashboardService.getMostCompletedCourses(),
        dashboardService.getUserActivityByMonth(granularityParam(activityGranularity.value)),
      ])

      stats.value = statsData
      enrollmentsByMonth.value = enrollmentsData
      mostAcquiredCourses.value = coursesData.data || []
      mostCompletedCourses.value = completedCoursesData
      userActivityByMonth.value = activityData
    } catch {
      // errors are surfaced via empty state in the dashboard widgets
    } finally {
      loading.value = false
    }
  }

  // ─── Helpers ──────────────────────────────────────────────────────────────
  /**
   * Formats a "YYYY-MM" string as a short localized date label.
   * @param {string} monthStr  e.g. "2024-03"
   * @returns {string}         e.g. "mar. 2024"
   */
  const formatMonth = (monthStr) => {
    const [year, month] = monthStr.split('-')
    const date = new Date(year, month - 1)
    return date.toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' })
  }

  /** "2026-10-29" → "29/10" */
  const formatDay = (dayStr) => {
    const [, month, day] = dayStr.split('-')
    return `${day}/${month}`
  }

  /** Rótulo curto do eixo: mês ("mar. 2024"), dia ou segunda-feira da semana ("29/10"). */
  const formatPeriodAxis = (value, granularity = 'month') =>
    granularity === 'month' ? formatMonth(value) : formatDay(value)

  /** Rótulo completo (tooltip e CSV): a semana vira "semana de 26/10". */
  const formatPeriod = (value, granularity = 'month') =>
    granularity === 'week' ? t('dashboard.week_of', { date: formatDay(value) }) : formatPeriodAxis(value, granularity)

  // ─── Charts ───────────────────────────────────────────────────────────────
  const toChartData = (entries, valueKey, granularity) =>
    entries.map((entry) => ({
      label: formatPeriodAxis(entry.month, granularity),
      title: formatPeriod(entry.month, granularity),
      value: entry[valueKey],
    }))

  const enrollmentsChartData = computed(() =>
    toChartData(enrollmentsByMonth.value, 'total', enrollmentsGranularity.value),
  )
  const activityChartData = computed(() =>
    toChartData(userActivityByMonth.value, 'active_users', activityGranularity.value),
  )

  const enrollmentsTitle = computed(() => t(SERIES_TITLE_KEYS.enrollments[enrollmentsGranularity.value]))
  const activityTitle = computed(() => t(SERIES_TITLE_KEYS.activity[activityGranularity.value]))

  /**
   * Troca a granularidade de um gráfico e busca só a série dele. Se a busca falhar, volta à
   * granularidade anterior (os dados antigos continuam na tela); respostas atrasadas são descartadas.
   */
  const makeSeriesSwitcher = (fetchSeries, granularity, data, loadingFlag) => {
    let latest = 0
    return async (next) => {
      if (!GRANULARITIES.includes(next) || next === granularity.value) return
      const previous = granularity.value
      const current = ++latest
      granularity.value = next
      loadingFlag.value = true
      try {
        const result = await fetchSeries(granularityParam(next))
        if (current === latest) data.value = result
      } catch {
        if (current === latest) granularity.value = previous
      } finally {
        if (current === latest) loadingFlag.value = false
      }
    }
  }

  const setEnrollmentsGranularity = makeSeriesSwitcher(
    (granularity) => dashboardService.getEnrollmentsByMonth(granularity),
    enrollmentsGranularity,
    enrollmentsByMonth,
    enrollmentsLoading,
  )
  const setActivityGranularity = makeSeriesSwitcher(
    (granularity) => dashboardService.getUserActivityByMonth(granularity),
    activityGranularity,
    userActivityByMonth,
    activityLoading,
  )

  // ─── Export ───────────────────────────────────────────────────────────────
  // The two export formats serve different purposes: CSV is a structured
  // data dump (exportCsv, built from buildExportSections below); PDF is the
  // dashboard itself — cards, icons, colors, charts and all — turned into a
  // PDF through the browser's own print pipeline (exportPdf → printExport.js),
  // so the text stays real/selectable instead of being a screenshot.

  /**
   * Assembles every dataset the dashboard shows into the generic
   * {heading, headers, rows} shape the CSV exporter consumes.
   * @returns {Array<{heading: string, headers: string[], rows: Array<Array<string|number>>}>}
   */
  const buildExportSections = () => [
    {
      heading: t('dashboard.export_summary_title'),
      headers: [t('dashboard.col_metric'), t('dashboard.col_value')],
      rows: [
        ...peopleRows.value.map((row) => [row.label, row.value]),
        [t('dashboard.total_courses'), stats.value.total_courses],
        [t('dashboard.total_modules'), stats.value.total_nodes],
        [t('dashboard.total_lessons'), stats.value.total_lessons],
        [t('dashboard.avg_lessons'), stats.value.average_lessons_per_course],
        [t('dashboard.total_enrollments'), stats.value.total_enrollments],
        [`${t('dashboard.completion_rate')} (%)`, stats.value.completion_rate],
        [t('dashboard.total_exams'), stats.value.total_exams],
        [t('dashboard.total_exam_attempts'), stats.value.total_exam_attempts],
        [`${t('dashboard.exam_pass_rate')} (%)`, stats.value.exam_pass_rate],
      ],
    },
    {
      heading: enrollmentsTitle.value,
      headers: [periodHeader(enrollmentsGranularity.value), t('dashboard.col_total')],
      rows: enrollmentsByMonth.value.map((entry) => [
        formatPeriod(entry.month, enrollmentsGranularity.value),
        entry.total,
      ]),
    },
    {
      heading: activityTitle.value,
      headers: [periodHeader(activityGranularity.value), t('dashboard.col_active_users')],
      rows: userActivityByMonth.value.map((entry) => [
        formatPeriod(entry.month, activityGranularity.value),
        entry.active_users,
      ]),
    },
    {
      heading: t('dashboard.most_acquired'),
      headers: [t('dashboard.col_course'), t('dashboard.col_acquisitions')],
      rows: mostAcquiredCourses.value.map((course) => [course.name, course.courses_acquired]),
    },
    {
      heading: t('dashboard.most_completed'),
      headers: [t('dashboard.col_course'), t('dashboard.col_completions')],
      rows: mostCompletedCourses.value.map((course) => [course.name, course.completions]),
    },
  ]

  const periodHeader = (granularity) =>
    granularity === 'month' ? t('dashboard.col_month') : t('dashboard.col_period')

  const exportCsv = () => {
    const csv = sectionsToCsv(buildExportSections())
    downloadTextFile(`dashboard-${new Date().toISOString().slice(0, 10)}.csv`, csv)
  }

  const exportPdf = () => {
    printCurrentPage()
  }

  return {
    loading,
    stats,
    mostAcquiredCourses,
    mostCompletedCourses,
    enrollmentsByMonth,
    userActivityByMonth,
    enrollmentsGranularity,
    activityGranularity,
    enrollmentsLoading,
    activityLoading,
    enrollmentsChartData,
    activityChartData,
    enrollmentsTitle,
    activityTitle,
    setEnrollmentsGranularity,
    setActivityGranularity,
    peopleRows,
    headlinePeople,
    loadDashboardData,
    formatMonth,
    formatPeriod,
    formatPeriodAxis,
    exportCsv,
    exportPdf,
  }
}
