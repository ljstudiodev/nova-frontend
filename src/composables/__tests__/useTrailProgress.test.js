import { describe, it, expect, vi, beforeEach } from 'vitest'
import { useTrailProgress } from '../useTrailProgress'

// ─── Mock useCourseStructure ───────────────────────────────────────────────────

const mockLoadNodes = vi.fn()
const mockCalculateProgress = vi.fn()

vi.mock('@/composables/useCourseStructure', () => ({
  useCourseStructure: () => ({
    loadNodes: mockLoadNodes,
    calculateProgress: mockCalculateProgress,
  }),
}))

// ─── Factory helpers ───────────────────────────────────────────────────────────

const makeCourse = (overrides = {}) => ({
  id: 1,
  name: 'Course A',
  duration: '8h',
  lessons_count: 20,
  dependency: null,
  ...overrides,
})

const makeTrail = (courses = [makeCourse()]) => ({
  id: 10,
  name: 'Trail X',
  courses,
})

const makeTrailStore = (trail = makeTrail()) => ({
  fetchTrail: vi.fn().mockResolvedValue({ data: trail }),
})

const makeUserCoursesStore = (enrolledData = {}) => ({
  loadFromLocalStorage: vi.fn(),
  getCourse: vi.fn((id) => enrolledData[id] ?? null),
})

const makeRoute = (id = '10') => ({ params: { id } })
const makeToast = () => ({ error: vi.fn() })

function makeTrailProgress(overrides = {}) {
  const trailStore = overrides.trailStore ?? makeTrailStore()
  const userCoursesStore = overrides.userCoursesStore ?? makeUserCoursesStore()
  const route = overrides.route ?? makeRoute()
  const toast = overrides.toast ?? makeToast()
  const tp = useTrailProgress({ trailStore, userCoursesStore, route, toast })
  return { ...tp, trailStore, userCoursesStore, toast }
}

beforeEach(() => {
  vi.clearAllMocks()
  mockLoadNodes.mockResolvedValue(undefined)
  mockCalculateProgress.mockReturnValue(0)
})

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('useTrailProgress – initial state', () => {
  it('starts with isLoading true', () => {
    const { isLoading } = makeTrailProgress()
    expect(isLoading.value).toBe(true)
  })

  it('starts with null trail', () => {
    const { trail } = makeTrailProgress()
    expect(trail.value).toBeNull()
  })
})

// ─── loadTrail ────────────────────────────────────────────────────────────────

describe('loadTrail', () => {
  it('calls loadFromLocalStorage and fetchTrail with route param id', async () => {
    const trailStore = makeTrailStore()
    const userCoursesStore = makeUserCoursesStore()
    const route = makeRoute('42')
    const { loadTrail } = makeTrailProgress({ trailStore, userCoursesStore, route })
    await loadTrail()
    expect(userCoursesStore.loadFromLocalStorage).toHaveBeenCalled()
    expect(trailStore.fetchTrail).toHaveBeenCalledWith('42')
  })

  it('sets trail.value from response.data', async () => {
    const trail = makeTrail()
    const { loadTrail, trail: trailRef } = makeTrailProgress({ trailStore: makeTrailStore(trail) })
    await loadTrail()
    expect(trailRef.value).toEqual(trail)
  })

  it('sets isLoading to false when done', async () => {
    const { loadTrail, isLoading } = makeTrailProgress()
    await loadTrail()
    expect(isLoading.value).toBe(false)
  })

  it('calls loadNodes + calculateProgress for each course', async () => {
    const courses = [makeCourse({ id: 1 }), makeCourse({ id: 2 })]
    const { loadTrail } = makeTrailProgress({ trailStore: makeTrailStore(makeTrail(courses)) })
    await loadTrail()
    expect(mockLoadNodes).toHaveBeenCalledWith(1)
    expect(mockLoadNodes).toHaveBeenCalledWith(2)
    expect(mockCalculateProgress).toHaveBeenCalledTimes(2)
  })

  it('stores per-course progress in coursesProgress', async () => {
    mockCalculateProgress
      .mockReturnValueOnce(50)
      .mockReturnValueOnce(100)
    const courses = [makeCourse({ id: 1 }), makeCourse({ id: 2 })]
    const { loadTrail, coursesProgress } = makeTrailProgress({
      trailStore: makeTrailStore(makeTrail(courses)),
    })
    await loadTrail()
    expect(coursesProgress.value[1]).toBe(50)
    expect(coursesProgress.value[2]).toBe(100)
  })

  it('stores 0 progress when loadNodes throws', async () => {
    mockLoadNodes.mockRejectedValue(new Error('fail'))
    const { loadTrail, coursesProgress } = makeTrailProgress()
    await loadTrail()
    expect(coursesProgress.value[1]).toBe(0)
  })

  it('shows toast error when fetchTrail throws', async () => {
    const trailStore = makeTrailStore()
    trailStore.fetchTrail.mockRejectedValue(new Error('network'))
    const toast = makeToast()
    const { loadTrail } = makeTrailProgress({ trailStore, toast })
    await loadTrail()
    expect(toast.error).toHaveBeenCalled()
  })

  it('sets isLoading to false even when fetchTrail throws', async () => {
    const trailStore = makeTrailStore()
    trailStore.fetchTrail.mockRejectedValue(new Error('network'))
    const { loadTrail, isLoading } = makeTrailProgress({ trailStore })
    await loadTrail()
    expect(isLoading.value).toBe(false)
  })
})

// ─── enrichedCourses computed ──────────────────────────────────────────────────

describe('enrichedCourses', () => {
  it('returns empty array before trail is loaded', () => {
    const { enrichedCourses } = makeTrailProgress()
    expect(enrichedCourses.value).toEqual([])
  })

  it('maps progress values onto each course', async () => {
    mockCalculateProgress.mockReturnValue(60)
    const { loadTrail, enrichedCourses } = makeTrailProgress()
    await loadTrail()
    expect(enrichedCourses.value[0].progress).toBe(60)
  })

  it('sets status "completed" when progress >= 100', async () => {
    mockCalculateProgress.mockReturnValue(100)
    const { loadTrail, enrichedCourses } = makeTrailProgress()
    await loadTrail()
    expect(enrichedCourses.value[0].status).toBe('completed')
  })

  it('sets status "in-progress" when 0 < progress < 100', async () => {
    mockCalculateProgress.mockReturnValue(40)
    const { loadTrail, enrichedCourses } = makeTrailProgress()
    await loadTrail()
    expect(enrichedCourses.value[0].status).toBe('in-progress')
  })

  it('sets status "saved" when progress is 0', async () => {
    mockCalculateProgress.mockReturnValue(0)
    const { loadTrail, enrichedCourses } = makeTrailProgress()
    await loadTrail()
    expect(enrichedCourses.value[0].status).toBe('saved')
  })

  it('uses enrolledCourse duration/lessons_count when available', async () => {
    const enrolled = { 1: { duration: '12h', lessons_count: 30 } }
    const userCoursesStore = makeUserCoursesStore(enrolled)
    const { loadTrail, enrichedCourses } = makeTrailProgress({ userCoursesStore })
    await loadTrail()
    expect(enrichedCourses.value[0].duration).toBe('12h')
    expect(enrichedCourses.value[0].lessons_count).toBe(30)
  })

  it('falls back to course.duration and course.lessons_count', async () => {
    const course = makeCourse({ duration: '5h', lessons_count: 10 })
    const { loadTrail, enrichedCourses } = makeTrailProgress({
      trailStore: makeTrailStore(makeTrail([course])),
    })
    await loadTrail()
    expect(enrichedCourses.value[0].duration).toBe('5h')
    expect(enrichedCourses.value[0].lessons_count).toBe(10)
  })

  it('marks course locked when dependency progress < 100', async () => {
    mockCalculateProgress.mockReturnValue(50)
    const courses = [
      makeCourse({ id: 1, name: 'Intro' }),
      makeCourse({ id: 2, dependency: { id: 1 } }),
    ]
    const { loadTrail, enrichedCourses } = makeTrailProgress({
      trailStore: makeTrailStore(makeTrail(courses)),
    })
    await loadTrail()
    expect(enrichedCourses.value[1].isLocked).toBe(true)
    expect(enrichedCourses.value[1].dependencyName).toBe('Intro')
  })

  it('marks course unlocked when dependency progress is 100', async () => {
    mockCalculateProgress.mockReturnValue(100)
    const courses = [
      makeCourse({ id: 1 }),
      makeCourse({ id: 2, dependency: { id: 1 } }),
    ]
    const { loadTrail, enrichedCourses } = makeTrailProgress({
      trailStore: makeTrailStore(makeTrail(courses)),
    })
    await loadTrail()
    expect(enrichedCourses.value[1].isLocked).toBe(false)
  })

  it('falls back to "Curso anterior" when dependency course not found', async () => {
    mockCalculateProgress.mockReturnValue(0)
    const courses = [makeCourse({ id: 2, dependency: { id: 99 } })]
    const { loadTrail, enrichedCourses } = makeTrailProgress({
      trailStore: makeTrailStore(makeTrail(courses)),
    })
    await loadTrail()
    expect(enrichedCourses.value[0].dependencyName).toBe('Curso anterior')
  })
})

// ─── overallProgress computed ─────────────────────────────────────────────────

describe('overallProgress', () => {
  it('returns 0 when no courses', () => {
    const { overallProgress } = makeTrailProgress()
    expect(overallProgress.value).toBe(0)
  })

  it('returns average across courses', async () => {
    mockCalculateProgress.mockReturnValueOnce(60).mockReturnValueOnce(80)
    const courses = [makeCourse({ id: 1 }), makeCourse({ id: 2 })]
    const { loadTrail, overallProgress } = makeTrailProgress({
      trailStore: makeTrailStore(makeTrail(courses)),
    })
    await loadTrail()
    expect(overallProgress.value).toBe(70)
  })
})

// ─── completedCourses computed ────────────────────────────────────────────────

describe('completedCourses', () => {
  it('counts courses with progress >= 100', async () => {
    mockCalculateProgress
      .mockReturnValueOnce(100)
      .mockReturnValueOnce(50)
      .mockReturnValueOnce(100)
    const courses = [makeCourse({ id: 1 }), makeCourse({ id: 2 }), makeCourse({ id: 3 })]
    const { loadTrail, completedCourses } = makeTrailProgress({
      trailStore: makeTrailStore(makeTrail(courses)),
    })
    await loadTrail()
    expect(completedCourses.value).toBe(2)
  })
})

// ─── progressSegments computed ────────────────────────────────────────────────

describe('progressSegments', () => {
  it('returns empty array for 0 or 1 course', () => {
    const { progressSegments } = makeTrailProgress()
    expect(progressSegments.value).toEqual([])
  })

  it('returns N-1 segments for N courses', async () => {
    const courses = [makeCourse({ id: 1 }), makeCourse({ id: 2 }), makeCourse({ id: 3 })]
    const { loadTrail, progressSegments } = makeTrailProgress({
      trailStore: makeTrailStore(makeTrail(courses)),
    })
    await loadTrail()
    expect(progressSegments.value).toHaveLength(2)
  })

  it('segment for completed course gets green gradient color', async () => {
    mockCalculateProgress.mockReturnValueOnce(100).mockReturnValueOnce(0)
    const courses = [makeCourse({ id: 1 }), makeCourse({ id: 2 })]
    const { loadTrail, progressSegments } = makeTrailProgress({
      trailStore: makeTrailStore(makeTrail(courses)),
    })
    await loadTrail()
    expect(progressSegments.value[0].color).toBe('bg-gradient-to-b from-green-500 to-green-600')
  })

  it('segment for in-progress course gets in-progress color', async () => {
    mockCalculateProgress.mockReturnValueOnce(50).mockReturnValueOnce(0)
    const courses = [makeCourse({ id: 1 }), makeCourse({ id: 2 })]
    const { loadTrail, progressSegments } = makeTrailProgress({
      trailStore: makeTrailStore(makeTrail(courses)),
    })
    await loadTrail()
    expect(progressSegments.value[0].color).toBe('segment-in-progress')
  })

  it('segment for not-started course gets zinc color', async () => {
    mockCalculateProgress.mockReturnValueOnce(0).mockReturnValueOnce(0)
    const courses = [makeCourse({ id: 1 }), makeCourse({ id: 2 })]
    const { loadTrail, progressSegments } = makeTrailProgress({
      trailStore: makeTrailStore(makeTrail(courses)),
    })
    await loadTrail()
    expect(progressSegments.value[0].color).toBe('bg-zinc-200 dark:bg-zinc-700')
  })

  it('segments have correct top and height CSS values', async () => {
    mockCalculateProgress.mockReturnValue(0)
    const courses = [makeCourse({ id: 1 }), makeCourse({ id: 2 }), makeCourse({ id: 3 })]
    const { loadTrail, progressSegments } = makeTrailProgress({
      trailStore: makeTrailStore(makeTrail(courses)),
    })
    await loadTrail()
    expect(progressSegments.value[0].top).toBe('32px')
    expect(progressSegments.value[0].height).toBe('227px')
    expect(progressSegments.value[1].top).toBe('259px')
  })
})
