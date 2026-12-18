import { ref, computed } from 'vue'
import { useAuthStore } from '@/stores/auth.store'
import courseService from '@/services/course.service'

/**
 * useTrainerStudents — loads the Trainer's own courses and, per selected
 * course, the enrolled students (from `CourseResource.students`, gated
 * server-side to the course's instructor).
 */
export function useTrainerStudents() {
  const authStore = useAuthStore()

  const courses = ref([])
  const selectedCourseId = ref(null)
  const students = ref([])

  const loadingCourses = ref(false)
  const loadingStudents = ref(false)
  const coursesError = ref(null)
  const studentsError = ref(null)

  // Não existe endpoint paginado de alunos — CourseResource.students já vem
  // completo, então busca e status são filtrados aqui, no cliente, em vez
  // de reenviados pra API (ao contrário do padrão de fetchCourses/etc).
  const search = ref('')
  const statusFilter = ref(null)

  const hasCourses = computed(() => courses.value.length > 0)

  const hasActiveFilters = computed(() => search.value.trim() !== '' || statusFilter.value !== null)

  const filteredStudents = computed(() => {
    const query = search.value.trim().toLowerCase()
    return students.value.filter((student) => {
      const matchesQuery =
        !query ||
        student.name?.toLowerCase().includes(query) ||
        student.email?.toLowerCase().includes(query)
      const matchesStatus =
        statusFilter.value === null || Boolean(student.is_completed) === (statusFilter.value === 'completed')
      return matchesQuery && matchesStatus
    })
  })

  const clearFilters = () => {
    search.value = ''
    statusFilter.value = null
  }

  const loadCourses = async () => {
    loadingCourses.value = true
    coursesError.value = null
    try {
      const response = await courseService.list({
        instructor_id: authStore.user?.id,
        perPage: 'all',
      })
      courses.value = response.data || response || []
      if (courses.value.length && !selectedCourseId.value) {
        await selectCourse(courses.value[0].id)
      }
    } catch (err) {
      coursesError.value = err.response?.data?.message || 'Erro ao carregar seus cursos.'
    } finally {
      loadingCourses.value = false
    }
  }

  const loadStudents = async (courseId) => {
    if (!courseId) {
      students.value = []
      return
    }
    loadingStudents.value = true
    studentsError.value = null
    try {
      const response = await courseService.show(courseId)
      const course = response.data || response
      students.value = course.students || []
    } catch (err) {
      studentsError.value = err.response?.data?.message || 'Erro ao carregar os alunos deste curso.'
      students.value = []
    } finally {
      loadingStudents.value = false
    }
  }

  const selectCourse = async (courseId) => {
    selectedCourseId.value = courseId
    clearFilters()
    await loadStudents(courseId)
  }

  return {
    courses,
    selectedCourseId,
    students,
    search,
    statusFilter,
    filteredStudents,
    hasActiveFilters,
    loadingCourses,
    loadingStudents,
    coursesError,
    studentsError,
    hasCourses,
    loadCourses,
    selectCourse,
    clearFilters,
  }
}
