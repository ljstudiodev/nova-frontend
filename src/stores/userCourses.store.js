import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import paymentService from '@/services/payment.service'

export const useUserCoursesStore = defineStore('userCourses', () => {
  const enrolledCourses = ref([])
  const isLoading = ref(false)

  const coursesCount = computed(() => enrolledCourses.value.length)

  const inProgressCourses = computed(() => {
    return enrolledCourses.value.filter((course) => course.status === 'in-progress')
  })

  const completedCourses = computed(() => {
    return enrolledCourses.value.filter((course) => course.status === 'completed')
  })

  const savedCourses = computed(() => {
    return enrolledCourses.value.filter((course) => course.status === 'saved')
  })

  const enrollCourse = (course) => {
    const existingCourse = enrolledCourses.value.find((c) => c.id === course.id)

    if (!existingCourse) {
      enrolledCourses.value.push({
        ...course,
        progress: 0,
        status: 'in-progress',
        enrolledAt: new Date().toISOString(),
        duration: course.duration || '10h',
        lessons_count: course.lessons_count || 25,
      })

      saveToLocalStorage()
    }
  }

  /**
   * Enrolls the user in a free course through the backend and, once the API accepts it,
   * mirrors the enrollment locally so the UI reacts right away. The server list
   * (GET /users/{id}/courses) stays the source of truth; the local entry is replaced by it.
   * Rejects when the API refuses (e.g. the course is not free).
   */
  const enrollFreeCourse = async (course, userId) => {
    const payment = await paymentService.enrollInFreeCourse({ userId, courseId: course.id })
    enrollCourse(course)
    return payment
  }

  const enrollMultipleCourses = (courses) => {
    courses.forEach((course) => {
      enrollCourse(course)
    })
  }

  const updateProgress = (courseId, progress) => {
    const course = enrolledCourses.value.find((c) => c.id === courseId)

    if (course) {
      course.progress = Math.min(100, Math.max(0, progress))

      if (course.progress >= 100) {
        course.status = 'completed'
      } else if (course.progress > 0) {
        course.status = 'in-progress'
      }

      saveToLocalStorage()
    }
  }

  const updateStatus = (courseId, status) => {
    const course = enrolledCourses.value.find((c) => c.id === courseId)

    if (course) {
      course.status = status
      saveToLocalStorage()
    }
  }

  const getCompletedLessonsCount = (courseId) => {
    try {
      const key = `course_${courseId}_completed_lessons`
      const saved = localStorage.getItem(key)
      return saved ? JSON.parse(saved).length : 0
    } catch (e) {
      return 0
    }
  }

  const calculateCourseProgress = (courseId) => {
    const course = enrolledCourses.value.find((c) => c.id === courseId)
    if (!course) return 0

    const totalLessons = course.lessons_count || 1
    const completedLessons = getCompletedLessonsCount(courseId)

    return Math.round((completedLessons / totalLessons) * 100)
  }

  const markLessonCompleted = (courseId, lessonId) => {
    try {
      const key = `course_${courseId}_completed_lessons`
      const saved = localStorage.getItem(key)
      const completedLessons = saved ? JSON.parse(saved) : []

      if (!completedLessons.includes(lessonId)) {
        completedLessons.push(lessonId)
        localStorage.setItem(key, JSON.stringify(completedLessons))

        const progress = calculateCourseProgress(courseId)
        updateProgress(courseId, progress)

        return true
      }
      return false
    } catch {
      return false
    }
  }

  const isLessonCompleted = (courseId, lessonId) => {
    try {
      const key = `course_${courseId}_completed_lessons`
      const saved = localStorage.getItem(key)
      const completedLessons = saved ? JSON.parse(saved) : []
      return completedLessons.includes(lessonId)
    } catch (e) {
      return false
    }
  }

  /**
   * Replaces the list with the one coming from the server (the source of truth) and
   * refreshes the browser cache with it, so a later cache read never resurrects courses
   * the server no longer reports.
   */
  const setEnrolledCourses = (courses) => {
    enrolledCourses.value = courses
    saveToLocalStorage()
  }

  const isCourseEnrolled = (courseId) => {
    return enrolledCourses.value.some((c) => c.id === courseId)
  }

  const getCourse = (courseId) => {
    return enrolledCourses.value.find((c) => c.id === courseId)
  }

  const saveToLocalStorage = () => {
    try {
      localStorage.setItem('enrolled-courses', JSON.stringify(enrolledCourses.value))
    } catch {
      // localStorage unavailable — enrolled courses state is in memory only
    }
  }

  const loadFromLocalStorage = () => {
    try {
      const savedCourses = localStorage.getItem('enrolled-courses')
      if (savedCourses) {
        enrolledCourses.value = JSON.parse(savedCourses)

        enrolledCourses.value.forEach((course) => {
          const progress = calculateCourseProgress(course.id)
          course.progress = progress
        })
      }
    } catch {
      enrolledCourses.value = []
    }
  }

  loadFromLocalStorage()

  return {
    enrolledCourses,
    isLoading,
    coursesCount,
    inProgressCourses,
    completedCourses,
    savedCourses,
    setEnrolledCourses,
    enrollCourse,
    enrollFreeCourse,
    enrollMultipleCourses,
    updateProgress,
    updateStatus,
    isCourseEnrolled,
    getCourse,
    loadFromLocalStorage,
    markLessonCompleted,
    isLessonCompleted,
    calculateCourseProgress,
    getCompletedLessonsCount,
  }
})
