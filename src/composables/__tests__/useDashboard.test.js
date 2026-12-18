import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'
import { useDashboard } from '../useDashboard'

vi.mock('@/services/dashboard.service', () => ({
  default: {
    getStats: vi.fn(),
    getEnrollmentsByMonth: vi.fn(),
    getMostAcquiredCourses: vi.fn(),
    getMostCompletedCourses: vi.fn(),
    getUserActivityByMonth: vi.fn(),
  },
}))
import dashboardService from '@/services/dashboard.service'

// useI18n() throws when called outside a component's setup() — the
// composable is exercised directly here (no component), so stub it as the
// identity function: exportCsv/exportPdf tests assert against i18n keys
// instead of translated strings.
vi.mock('vue-i18n', () => ({
  useI18n: () => ({ t: (key) => key, locale: { value: 'pt' } }),
}))

vi.mock('@/lib/csvExport', () => ({
  sectionsToCsv: vi.fn(() => 'csv-content'),
  downloadTextFile: vi.fn(),
}))
import { sectionsToCsv, downloadTextFile } from '@/lib/csvExport'

vi.mock('@/lib/printExport', () => ({
  printCurrentPage: vi.fn(),
}))
import { printCurrentPage } from '@/lib/printExport'

beforeEach(() => vi.clearAllMocks())

describe('useDashboard', () => {
  // ── formatMonth ────────────────────────────────────────────────────────────
  describe('formatMonth', () => {
    it('formats a YYYY-MM string as a localized short label', () => {
      const { formatMonth } = useDashboard()
      const result = formatMonth('2024-03')
      // Just check it contains the year and is a non-empty string
      expect(result).toContain('2024')
      expect(result.length).toBeGreaterThan(0)
    })
  })

  // ── loadDashboardData ──────────────────────────────────────────────────────
  describe('loadDashboardData', () => {
    it('populates all state refs from service responses', async () => {
      const fakeStats = { total_users: 42, total_courses: 10 }
      const fakeEnrollments = [{ month: '2024-01', count: 5 }]
      const fakeCourses = { data: [{ id: 1 }] }
      const fakeCompleted = [{ id: 2 }]
      const fakeActivity = [{ month: '2024-01', count: 3 }]

      dashboardService.getStats.mockResolvedValue(fakeStats)
      dashboardService.getEnrollmentsByMonth.mockResolvedValue(fakeEnrollments)
      dashboardService.getMostAcquiredCourses.mockResolvedValue(fakeCourses)
      dashboardService.getMostCompletedCourses.mockResolvedValue(fakeCompleted)
      dashboardService.getUserActivityByMonth.mockResolvedValue(fakeActivity)

      const {
        loading,
        stats,
        enrollmentsByMonth,
        mostAcquiredCourses,
        mostCompletedCourses,
        userActivityByMonth,
        loadDashboardData,
      } = useDashboard()

      await loadDashboardData()

      expect(loading.value).toBe(false)
      expect(stats.value).toEqual(fakeStats)
      expect(enrollmentsByMonth.value).toEqual(fakeEnrollments)
      expect(mostAcquiredCourses.value).toEqual([{ id: 1 }])
      expect(mostCompletedCourses.value).toEqual(fakeCompleted)
      expect(userActivityByMonth.value).toEqual(fakeActivity)
    })

    it('sets loading false even when the service throws', async () => {
      dashboardService.getStats.mockRejectedValue(new Error('network'))
      dashboardService.getEnrollmentsByMonth.mockRejectedValue(new Error())
      dashboardService.getMostAcquiredCourses.mockRejectedValue(new Error())
      dashboardService.getMostCompletedCourses.mockRejectedValue(new Error())
      dashboardService.getUserActivityByMonth.mockRejectedValue(new Error())

      const { loading, loadDashboardData } = useDashboard()
      await loadDashboardData()
      expect(loading.value).toBe(false)
    })
  })

  // ── exportCsv / exportPdf ──────────────────────────────────────────────────
  describe('exportCsv', () => {
    it('monta as 5 seções (resumo + 2 séries mensais + 2 rankings) e dispara o download', () => {
      const { exportCsv } = useDashboard()
      exportCsv()

      expect(sectionsToCsv).toHaveBeenCalledTimes(1)
      const sections = sectionsToCsv.mock.calls[0][0]
      expect(sections).toHaveLength(5)
      expect(sections.map((s) => s.heading)).toEqual([
        'dashboard.export_summary_title',
        'dashboard.enrollments_by_month',
        'dashboard.active_users_by_month',
        'dashboard.most_acquired',
        'dashboard.most_completed',
      ])

      expect(downloadTextFile).toHaveBeenCalledTimes(1)
      const [filename, content] = downloadTextFile.mock.calls[0]
      expect(filename).toMatch(/^dashboard-\d{4}-\d{2}-\d{2}\.csv$/)
      expect(content).toBe('csv-content')
    })

    it('a seção de resumo tem os 14 indicadores, na ordem certa', () => {
      const { stats, exportCsv } = useDashboard()
      stats.value = {
        ...stats.value,
        total_users: 12,
        total_courses: 18,
      }
      exportCsv()

      const [summary] = sectionsToCsv.mock.calls[0][0]
      expect(summary.headers).toEqual(['dashboard.col_metric', 'dashboard.col_value'])
      expect(summary.rows).toHaveLength(14)
      expect(summary.rows[0]).toEqual(['dashboard.total_users', 12])
      expect(summary.rows[5]).toEqual(['dashboard.total_courses', 18])
    })

    it('as séries mensais e os rankings refletem o estado atual carregado', () => {
      const { enrollmentsByMonth, mostAcquiredCourses, exportCsv } = useDashboard()
      enrollmentsByMonth.value = [{ month: '2024-03', total: 7 }]
      mostAcquiredCourses.value = [{ name: 'Curso X', courses_acquired: 4 }]

      exportCsv()

      const sections = sectionsToCsv.mock.calls[0][0]
      const enrollmentsSection = sections.find((s) => s.heading === 'dashboard.enrollments_by_month')
      expect(enrollmentsSection.rows[0][1]).toBe(7)

      const rankingSection = sections.find((s) => s.heading === 'dashboard.most_acquired')
      expect(rankingSection.rows[0]).toEqual(['Curso X', 4])
    })
  })

  // ── métricas de pessoas por escopo ─────────────────────────────────────────
  describe('peopleRows / headlinePeople', () => {
    const loadStats = (dashboard) => {
      dashboard.stats.value = {
        ...dashboard.stats.value,
        total_users: 100,
        total_students: 60,
        total_trainers: 8,
        total_managers: 3,
        total_tenants: 2,
      }
    }

    it('escopo padrão (platform) lista as 5 métricas e destaca total_users', () => {
      const dashboard = useDashboard()
      loadStats(dashboard)
      expect(dashboard.peopleRows.value.map((r) => r.key)).toEqual([
        'total_users',
        'total_students',
        'total_trainers',
        'total_managers',
        'total_tenants',
      ])
      expect(dashboard.headlinePeople.value).toEqual({
        key: 'total_users',
        label: 'dashboard.total_users',
        value: 100,
      })
    })

    it('total_managers usa o rótulo dashboard.admins', () => {
      const dashboard = useDashboard()
      loadStats(dashboard)
      const row = dashboard.peopleRows.value.find((r) => r.key === 'total_managers')
      expect(row).toEqual({ key: 'total_managers', label: 'dashboard.admins', value: 3 })
    })

    it.each(['tenant', 'customer'])('escopo %s mostra só alunos e instrutores e destaca alunos', (scope) => {
      const dashboard = useDashboard({ scope })
      loadStats(dashboard)
      expect(dashboard.peopleRows.value.map((r) => r.key)).toEqual(['total_students', 'total_trainers'])
      expect(dashboard.headlinePeople.value.value).toBe(60)
    })

    it('escopo trainer mostra só total_students', () => {
      const dashboard = useDashboard({ scope: 'trainer' })
      loadStats(dashboard)
      expect(dashboard.peopleRows.value).toEqual([
        { key: 'total_students', label: 'dashboard.total_students', value: 60 },
      ])
    })

    it('reage quando o escopo (ref) muda', () => {
      const scope = ref('platform')
      const dashboard = useDashboard({ scope })
      loadStats(dashboard)
      expect(dashboard.peopleRows.value).toHaveLength(5)
      scope.value = 'trainer'
      expect(dashboard.peopleRows.value).toHaveLength(1)
    })
  })

  describe('exportCsv — por escopo', () => {
    it('o resumo só traz as métricas de pessoas do escopo (Manager: 2 + 9 fixas = 11 linhas)', () => {
      const { stats, exportCsv } = useDashboard({ scope: 'customer' })
      stats.value = { ...stats.value, total_students: 60, total_trainers: 8 }

      exportCsv()

      const [summary] = sectionsToCsv.mock.calls[0][0]
      expect(summary.rows).toHaveLength(11)
      expect(summary.rows[0]).toEqual(['dashboard.total_students', 60])
      expect(summary.rows[1]).toEqual(['dashboard.total_trainers', 8])
      expect(summary.rows.some((row) => row[0] === 'dashboard.total_users')).toBe(false)
      expect(summary.rows.some((row) => row[0] === 'dashboard.total_tenants')).toBe(false)
    })
  })

  describe('exportPdf', () => {
    it('chama printCurrentPage (impressão nativa do navegador, sem parâmetros)', () => {
      const { exportPdf } = useDashboard()
      exportPdf()
      expect(printCurrentPage).toHaveBeenCalledTimes(1)
    })
  })
})

// ── Granularidade dos gráficos de linha ──────────────────────────
describe('useDashboard — granularidade dos gráficos', () => {
  const dayEnrollments = [
    { month: '2026-10-28', total: 1 },
    { month: '2026-10-29', total: 4 },
  ]
  const weekActivity = [
    { month: '2026-10-19', active_users: 3 },
    { month: '2026-10-26', active_users: 5 },
  ]

  it('abre em "mês" nos dois gráficos, com os títulos de mês', () => {
    const { enrollmentsGranularity, activityGranularity, enrollmentsTitle, activityTitle } = useDashboard()

    expect(enrollmentsGranularity.value).toBe('month')
    expect(activityGranularity.value).toBe('month')
    expect(enrollmentsTitle.value).toBe('dashboard.enrollments_by_month')
    expect(activityTitle.value).toBe('dashboard.active_users_by_month')
  })

  it('carregamento inicial não manda granularity (o backend assume os últimos 6 meses)', async () => {
    dashboardService.getStats.mockResolvedValue({})
    dashboardService.getEnrollmentsByMonth.mockResolvedValue([])
    dashboardService.getMostAcquiredCourses.mockResolvedValue({ data: [] })
    dashboardService.getMostCompletedCourses.mockResolvedValue([])
    dashboardService.getUserActivityByMonth.mockResolvedValue([])
    const { loadDashboardData } = useDashboard()

    await loadDashboardData()

    expect(dashboardService.getEnrollmentsByMonth).toHaveBeenCalledWith(undefined)
    expect(dashboardService.getUserActivityByMonth).toHaveBeenCalledWith(undefined)
  })

  it('trocar matrículas para "dia" busca só essa série com granularity=day e troca título e rótulos', async () => {
    dashboardService.getEnrollmentsByMonth.mockResolvedValue(dayEnrollments)
    const { setEnrollmentsGranularity, enrollmentsGranularity, enrollmentsChartData, enrollmentsTitle, enrollmentsLoading } =
      useDashboard()

    const pending = setEnrollmentsGranularity('day')
    expect(enrollmentsLoading.value).toBe(true)
    await pending

    expect(dashboardService.getEnrollmentsByMonth).toHaveBeenCalledWith('day')
    expect(dashboardService.getUserActivityByMonth).not.toHaveBeenCalled()
    expect(enrollmentsGranularity.value).toBe('day')
    expect(enrollmentsTitle.value).toBe('dashboard.enrollments_by_day')
    expect(enrollmentsChartData.value).toEqual([
      { label: '28/10', title: '28/10', value: 1 },
      { label: '29/10', title: '29/10', value: 4 },
    ])
    expect(enrollmentsLoading.value).toBe(false)
  })

  it('"semana": rótulo curto no eixo (segunda-feira) e "semana de" no título', async () => {
    dashboardService.getUserActivityByMonth.mockResolvedValue(weekActivity)
    const { setActivityGranularity, activityChartData, activityTitle } = useDashboard()

    await setActivityGranularity('week')

    expect(dashboardService.getUserActivityByMonth).toHaveBeenCalledWith('week')
    expect(activityTitle.value).toBe('dashboard.active_users_by_week')
    expect(activityChartData.value[1]).toEqual({ label: '26/10', title: 'dashboard.week_of', value: 5 })
  })

  it('voltar para "mês" busca sem parâmetro e usa o rótulo mensal', async () => {
    dashboardService.getEnrollmentsByMonth.mockResolvedValueOnce(dayEnrollments).mockResolvedValueOnce([
      { month: '2024-03', total: 9 },
    ])
    const { setEnrollmentsGranularity, enrollmentsChartData } = useDashboard()
    await setEnrollmentsGranularity('day')

    await setEnrollmentsGranularity('month')

    expect(dashboardService.getEnrollmentsByMonth).toHaveBeenLastCalledWith(undefined)
    expect(enrollmentsChartData.value[0].label).toContain('2024')
    expect(enrollmentsChartData.value[0].value).toBe(9)
  })

  it('o gráfico de atividade e o de matrículas têm granularidades independentes', async () => {
    dashboardService.getEnrollmentsByMonth.mockResolvedValue(dayEnrollments)
    const { setEnrollmentsGranularity, enrollmentsGranularity, activityGranularity } = useDashboard()

    await setEnrollmentsGranularity('day')

    expect(enrollmentsGranularity.value).toBe('day')
    expect(activityGranularity.value).toBe('month')
  })

  it('escolher a mesma granularidade ou um valor inválido não busca nada', async () => {
    const { setEnrollmentsGranularity, enrollmentsGranularity } = useDashboard()

    await setEnrollmentsGranularity('month')
    await setEnrollmentsGranularity('year')

    expect(dashboardService.getEnrollmentsByMonth).not.toHaveBeenCalled()
    expect(enrollmentsGranularity.value).toBe('month')
  })

  it('falha na busca volta à granularidade anterior e mantém os dados', async () => {
    dashboardService.getEnrollmentsByMonth.mockRejectedValue(new Error('fail'))
    const { setEnrollmentsGranularity, enrollmentsGranularity, enrollmentsByMonth, enrollmentsLoading } = useDashboard()
    enrollmentsByMonth.value = [{ month: '2024-03', total: 2 }]

    await setEnrollmentsGranularity('day')

    expect(enrollmentsGranularity.value).toBe('month')
    expect(enrollmentsByMonth.value).toEqual([{ month: '2024-03', total: 2 }])
    expect(enrollmentsLoading.value).toBe(false)
  })

  it('resposta atrasada de uma escolha antiga é descartada', async () => {
    let resolveDay
    dashboardService.getEnrollmentsByMonth
      .mockReturnValueOnce(new Promise((resolve) => (resolveDay = resolve)))
      .mockResolvedValueOnce([{ month: '2026-10-26', total: 7 }])
    const { setEnrollmentsGranularity, enrollmentsGranularity, enrollmentsByMonth, enrollmentsLoading } = useDashboard()

    const first = setEnrollmentsGranularity('day')
    await setEnrollmentsGranularity('week')
    resolveDay(dayEnrollments)
    await first

    expect(enrollmentsGranularity.value).toBe('week')
    expect(enrollmentsByMonth.value).toEqual([{ month: '2026-10-26', total: 7 }])
    expect(enrollmentsLoading.value).toBe(false)
  })

  it('erro de uma busca antiga não desfaz a escolha mais recente', async () => {
    let rejectDay
    dashboardService.getEnrollmentsByMonth
      .mockReturnValueOnce(new Promise((_, reject) => (rejectDay = reject)))
      .mockResolvedValueOnce([{ month: '2026-10-26', total: 7 }])
    const { setEnrollmentsGranularity, enrollmentsGranularity } = useDashboard()

    const first = setEnrollmentsGranularity('day')
    await setEnrollmentsGranularity('week')
    rejectDay(new Error('late'))
    await first

    expect(enrollmentsGranularity.value).toBe('week')
  })

  it('o CSV usa o título e o cabeçalho de período da granularidade escolhida', async () => {
    dashboardService.getEnrollmentsByMonth.mockResolvedValue([{ month: '2026-10-26', total: 7 }])
    const { setEnrollmentsGranularity, exportCsv } = useDashboard()
    await setEnrollmentsGranularity('week')

    exportCsv()

    const sections = sectionsToCsv.mock.calls[0][0]
    const enrollments = sections[1]
    expect(enrollments.heading).toBe('dashboard.enrollments_by_week')
    expect(enrollments.headers).toEqual(['dashboard.col_period', 'dashboard.col_total'])
    expect(enrollments.rows).toEqual([['dashboard.week_of', 7]])
    expect(sections[2].headers[0]).toBe('dashboard.col_month')
  })

  it('o CSV traz as linhas de atividade na granularidade escolhida', async () => {
    dashboardService.getUserActivityByMonth.mockResolvedValue([{ month: '2026-10-29', active_users: 6 }])
    const { setActivityGranularity, exportCsv } = useDashboard()
    await setActivityGranularity('day')

    exportCsv()

    const activity = sectionsToCsv.mock.calls[0][0][2]
    expect(activity.heading).toBe('dashboard.active_users_by_day')
    expect(activity.rows).toEqual([['29/10', 6]])
  })

  it('formatPeriod e formatPeriodAxis: dia, semana e mês (mês é o padrão)', () => {
    const { formatPeriod, formatPeriodAxis } = useDashboard()

    expect(formatPeriodAxis('2026-10-05', 'day')).toBe('05/10')
    expect(formatPeriod('2026-10-05', 'day')).toBe('05/10')
    expect(formatPeriodAxis('2026-10-05', 'week')).toBe('05/10')
    expect(formatPeriod('2026-10-05', 'week')).toBe('dashboard.week_of')
    expect(formatPeriod('2024-03')).toContain('2024')
    expect(formatPeriodAxis('2024-03')).toContain('2024')
  })
})
