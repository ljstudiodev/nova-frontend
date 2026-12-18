import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import courseService from '@/services/course.service'
import trainingService from '@/services/training.service'
import userService from '@/services/user.service'

export const useCourseStore = defineStore('course', () => {
  const courses = ref([])
  const allCourses = ref([])
  const trainings = ref([])
  const instructors = ref([])
  const currentCourse = ref(null)
  const loading = ref(false)
  const error = ref(null)
  const pagination = ref({
    current_page: 1,
    last_page: 1,
    per_page: 15,
    total: 0,
  })

  const coursesList = computed(() => courses.value)
  const trainingsList = computed(() => trainings.value)
  const instructorsList = computed(() => instructors.value)
  const isLoading = computed(() => loading.value)
  const hasError = computed(() => error.value)

  async function fetchCourses(filters = {}) {
    loading.value = true
    error.value = null

    try {
      const response = await courseService.list(filters)

      if (response.data) {
        courses.value = response.data
      }

      if (response.meta) {
        pagination.value = {
          current_page: response.meta.current_page,
          last_page: response.meta.last_page,
          per_page: response.meta.per_page,
          total: response.meta.total,
        }
      }

      return response
    } catch (err) {
      error.value = err.response?.data?.message || 'Erro ao buscar cursos'
      throw err
    } finally {
      loading.value = false
    }
  }

  async function fetchAllCourses() {
    try {
      const response = await courseService.list({ perPage: 9999 })

      if (response.data) {
        allCourses.value = response.data
      }

      return response
    } catch (err) {
      throw err
    }
  }

  async function fetchCourse(id) {
    loading.value = true
    error.value = null

    try {
      const response = await courseService.show(id)
      currentCourse.value = response.data || response
      return response
    } catch (err) {
      error.value = err.response?.data?.message || 'Erro ao buscar curso'
      throw err
    } finally {
      loading.value = false
    }
  }

  async function createCourse(data) {
    loading.value = true
    error.value = null

    try {
      const response = await courseService.create(data)

      if (response.data) {
        courses.value.unshift(response.data)
      }

      return response
    } catch (err) {
      error.value = err.response?.data?.message || 'Erro ao criar curso'
      throw err
    } finally {
      loading.value = false
    }
  }

  async function updateCourse(id, data) {
    loading.value = true
    error.value = null

    try {
      const response = await courseService.update(id, data)

      const index = courses.value.findIndex((c) => c.id === id)
      if (index !== -1 && response.data) {
        courses.value[index] = response.data
      }

      return response
    } catch (err) {
      error.value = err.response?.data?.message || 'Erro ao atualizar curso'
      throw err
    } finally {
      loading.value = false
    }
  }

  async function deleteCourse(id) {
    loading.value = true
    error.value = null

    try {
      await courseService.delete(id)

      courses.value = courses.value.filter((c) => c.id !== id)

      return true
    } catch (err) {
      error.value = err.response?.data?.message || 'Erro ao deletar curso'
      throw err
    } finally {
      loading.value = false
    }
  }

  async function fetchTrainings() {
    try {
      const response = await trainingService.list()
      trainings.value = response.data || response
      return response
    } catch (err) {
      throw err
    }
  }

  async function fetchInstructors() {
    try {
      const response = await userService.listInstructors()
      instructors.value = response.data.data || response.data || []
      return response
    } catch (err) {
      throw err
    }
  }

  function clearError() {
    error.value = null
  }

  function resetCurrentCourse() {
    currentCourse.value = null
  }

  return {
    courses,
    allCourses,
    trainings,
    instructors,
    currentCourse,
    loading,
    error,
    pagination,

    coursesList,
    trainingsList,
    instructorsList,
    isLoading,
    hasError,

    fetchCourses,
    fetchAllCourses,
    fetchCourse,
    createCourse,
    updateCourse,
    deleteCourse,
    fetchTrainings,
    fetchInstructors,
    clearError,
    resetCurrentCourse,
  }
})
