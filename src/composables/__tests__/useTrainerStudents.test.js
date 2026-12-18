import { describe, it, expect, vi, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useTrainerStudents } from '../useTrainerStudents'
import courseService from '@/services/course.service'
import { useAuthStore } from '@/stores/auth.store'

vi.mock('@/services/course.service', () => ({
  default: { list: vi.fn(), show: vi.fn() },
}))

vi.mock('@/stores/auth.store', () => ({
  useAuthStore: vi.fn(() => ({ user: { id: 42, name: 'Trainer' }, isAuthenticated: true })),
}))

beforeEach(() => {
  setActivePinia(createPinia())
  vi.clearAllMocks()
  useAuthStore.mockReturnValue({ user: { id: 42, name: 'Trainer' }, isAuthenticated: true })
})

describe('useTrainerStudents — loadCourses', () => {
  it('filters courses by the logged-in trainer', async () => {
    courseService.list.mockResolvedValue({ data: [] })
    const { loadCourses } = useTrainerStudents()
    await loadCourses()
    expect(courseService.list).toHaveBeenCalledWith({ instructor_id: 42, perPage: 'all' })
  })

  it('auto-selects the first course and loads its students', async () => {
    courseService.list.mockResolvedValue({ data: [{ id: 1, name: 'Curso 1' }, { id: 2, name: 'Curso 2' }] })
    courseService.show.mockResolvedValue({ data: { id: 1, students: [{ id: 10, name: 'Aluno' }] } })

    const { loadCourses, courses, selectedCourseId, students } = useTrainerStudents()
    await loadCourses()

    expect(courses.value).toHaveLength(2)
    expect(selectedCourseId.value).toBe(1)
    expect(students.value).toEqual([{ id: 10, name: 'Aluno' }])
  })

  it('does not attempt to select a course when the trainer has none', async () => {
    courseService.list.mockResolvedValue({ data: [] })
    const { loadCourses, selectedCourseId } = useTrainerStudents()
    await loadCourses()
    expect(selectedCourseId.value).toBeNull()
    expect(courseService.show).not.toHaveBeenCalled()
  })

  it('sets coursesError on failure', async () => {
    courseService.list.mockRejectedValue(new Error('fail'))
    const { loadCourses, coursesError } = useTrainerStudents()
    await loadCourses()
    expect(coursesError.value).toBeTruthy()
  })
})

describe('useTrainerStudents — selectCourse / loadStudents', () => {
  it('populates students from CourseResource.students', async () => {
    courseService.show.mockResolvedValue({ data: { id: 5, students: [{ id: 1, name: 'A' }] } })
    const { selectCourse, students, selectedCourseId } = useTrainerStudents()
    await selectCourse(5)
    expect(selectedCourseId.value).toBe(5)
    expect(students.value).toEqual([{ id: 1, name: 'A' }])
  })

  it('limpa os filtros de busca/status ao trocar de curso', async () => {
    courseService.show.mockResolvedValue({ data: { id: 5, students: [] } })
    const { selectCourse, search, statusFilter } = useTrainerStudents()
    search.value = 'ana'
    statusFilter.value = 'completed'
    await selectCourse(5)
    expect(search.value).toBe('')
    expect(statusFilter.value).toBeNull()
  })

  it('defaults to an empty list when the course has no students field', async () => {
    courseService.show.mockResolvedValue({ data: { id: 5 } })
    const { selectCourse, students } = useTrainerStudents()
    await selectCourse(5)
    expect(students.value).toEqual([])
  })

  it('sets studentsError and clears students on failure', async () => {
    courseService.show.mockRejectedValue(new Error('fail'))
    const { selectCourse, students, studentsError } = useTrainerStudents()
    await selectCourse(5)
    expect(studentsError.value).toBeTruthy()
    expect(students.value).toEqual([])
  })

  it('clears students without calling the API when courseId is falsy', async () => {
    const { selectCourse, students } = useTrainerStudents()
    await selectCourse(null)
    expect(courseService.show).not.toHaveBeenCalled()
    expect(students.value).toEqual([])
  })
})

describe('useTrainerStudents — filteredStudents / hasActiveFilters', () => {
  const populate = async () => {
    courseService.show.mockResolvedValue({
      data: {
        id: 5,
        students: [
          { id: 1, name: 'Ana Silva', email: 'ana@ex.com', is_completed: true },
          { id: 2, name: 'Bruno Costa', email: 'bruno@ex.com', is_completed: false },
        ],
      },
    })
    const instance = useTrainerStudents()
    await instance.selectCourse(5)
    return instance
  }

  it('sem filtros, devolve todos os alunos', async () => {
    const { filteredStudents, hasActiveFilters } = await populate()
    expect(filteredStudents.value).toHaveLength(2)
    expect(hasActiveFilters.value).toBe(false)
  })

  it('filtra por nome, sem diferenciar maiúsculas/minúsculas', async () => {
    const { filteredStudents, search } = await populate()
    search.value = 'ana'
    expect(filteredStudents.value).toEqual([
      expect.objectContaining({ name: 'Ana Silva' }),
    ])
  })

  it('filtra por e-mail', async () => {
    const { filteredStudents, search } = await populate()
    search.value = 'bruno@ex.com'
    expect(filteredStudents.value).toEqual([
      expect.objectContaining({ name: 'Bruno Costa' }),
    ])
  })

  it('filtra por status', async () => {
    const { filteredStudents, statusFilter } = await populate()
    statusFilter.value = 'in_progress'
    expect(filteredStudents.value).toEqual([
      expect.objectContaining({ name: 'Bruno Costa' }),
    ])
  })

  it('combina busca e status', async () => {
    const { filteredStudents, search, statusFilter } = await populate()
    search.value = 'ana'
    statusFilter.value = 'in_progress'
    expect(filteredStudents.value).toEqual([])
  })

  it('hasActiveFilters reflete busca ou status preenchidos', async () => {
    const { hasActiveFilters, search, statusFilter } = await populate()
    search.value = 'ana'
    expect(hasActiveFilters.value).toBe(true)
    search.value = ''
    statusFilter.value = 'completed'
    expect(hasActiveFilters.value).toBe(true)
  })

  it('clearFilters reseta busca e status', async () => {
    const { clearFilters, search, statusFilter, hasActiveFilters } = await populate()
    search.value = 'ana'
    statusFilter.value = 'completed'
    clearFilters()
    expect(search.value).toBe('')
    expect(statusFilter.value).toBeNull()
    expect(hasActiveFilters.value).toBe(false)
  })
})
