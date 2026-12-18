import { ref, computed } from 'vue'
import nodeService from '@/services/node.service'
import { useNodesLessonsPreload } from '@/composables/useNodesLessonsPreload'
import { useAuthStore } from '@/stores/auth.store'

/**
 * useCourseEditor — full load / save / nodes logic for CourseEditView.
 *
 * Handles both the "create from edit page" case (when courseId is null) and the
 * typical "edit existing course" case.
 *
 * @param {Object} deps
 * @param {import('vue').Ref}  deps.courseId    Computed/ref for the course id (may be null).
 * @param {Object}             deps.courseStore  Pinia course store.
 * @param {Object}             deps.router       Vue Router instance.
 * @param {Object}             deps.toast        useToast instance.
 * @param {Function}           deps.t            i18n translate function.
 * @param {Object}             [deps.courseImage] useCourseImage() — capa do curso, opcional.
 */
export function useCourseEditor({ courseId, courseStore, router, toast, t, courseImage = null }) {
  const authStore = useAuthStore()
  const isTrainer = computed(() => authStore.hasRole('trainer'))

  // ─── State ────────────────────────────────────────────────────────────────
  const isLoading = ref(false)
  const isSaving = ref(false)
  const loadError = ref(null)
  const errors = ref({})

  const courseData = ref({
    name: '',
    training_id: '',
    instructor_id: '',
    supervisor_id: '',
    price: 0,
    course_dependency_id: null,
    // null = estado desconhecido (a API não devolveu); nesse caso não é enviado.
    is_active: null,
  })

  const nodes = ref([])

  // ─── Lists from store ─────────────────────────────────────────────────────
  /** Exclude the current course from the dependency picker. */
  const coursesList = computed(() => {
    if (!courseId?.value) return courseStore.coursesList
    return courseStore.coursesList.filter((c) => c.id !== parseInt(courseId.value))
  })

  // ─── Validation ───────────────────────────────────────────────────────────
  const validateCourseInfo = () => {
    errors.value = {}

    if (!courseData.value.name?.trim()) {
      errors.value.name = t('course_edit.error_name_required')
    }
    if (!courseData.value.training_id) {
      errors.value.training_id = t('course_edit.error_training_required')
    }
    if (!isTrainer.value && !courseData.value.instructor_id) {
      errors.value.instructor_id = t('course_edit.error_instructor_required')
    }
    if ((courseData.value.price ?? 0) < 0) {
      errors.value.price = t('course_edit.error_price_invalid')
    }

    return Object.keys(errors.value).length === 0
  }

  // ─── Load ─────────────────────────────────────────────────────────────────
  const { attachLessons } = useNodesLessonsPreload()

  const loadNodes = async () => {
    if (!courseId?.value) return
    try {
      const response = await nodeService.listByCourse(courseId.value)
      const loaded = response.data || response || []
      nodes.value = await attachLessons(loaded, nodes.value)
    } catch {
      toast.error('Erro ao carregar módulos do curso.')
    }
  }

  const loadCourse = async () => {
    if (!courseId?.value) return
    isLoading.value = true
    loadError.value = null
    try {
      const response = await courseStore.fetchCourse(courseId.value)
      const course = response.data || response
      courseData.value = {
        name: course.name || '',
        training_id: course.training_id || course.training?.id || '',
        instructor_id: course.instructor?.id || '',
        supervisor_id: course.supervisor?.id || '',
        price: course.price || 0,
        course_dependency_id: course.course_dependency_id || null,
        is_active: typeof course.is_active === 'boolean' ? course.is_active : null,
      }
      courseImage?.load(course)
      await loadNodes()
    } catch {
      loadError.value = 'Erro ao carregar curso. Tente novamente.'
    } finally {
      isLoading.value = false
    }
  }

  // ─── Save ─────────────────────────────────────────────────────────────────
  const save = async () => {
    if (!validateCourseInfo()) {
      toast.warning(t('course_edit.toast_fill_required'))
      return false
    }

    isSaving.value = true
    loadError.value = null
    try {
      const payload = {
        name: courseData.value.name,
        training_id: parseInt(courseData.value.training_id),
        // o backend valida `price` como inteiro; decimal dá 422.
        price: Math.round(Number(courseData.value.price)) || 0,
      }
      if (!isTrainer.value && courseData.value.instructor_id) {
        payload.instructor_id = parseInt(courseData.value.instructor_id)
      }
      // supervisor_id is required on update but never edited here — it's
      // carried forward unchanged; on create the backend fills it in itself.
      // Trainer: `prohibited` no CourseUpdateRequest, o backend resolve sozinho.
      if (!isTrainer.value && courseId?.value && courseData.value.supervisor_id) {
        payload.supervisor_id = parseInt(courseData.value.supervisor_id)
      }
      if (courseData.value.course_dependency_id) {
        payload.course_dependency_id = parseInt(courseData.value.course_dependency_id)
      }
      // `is_active` é proibido no create e opcional no update.
      if (courseId?.value && typeof courseData.value.is_active === 'boolean') {
        payload.is_active = courseData.value.is_active
      }

      if (courseId?.value) {
        await courseStore.updateCourse(courseId.value, { ...payload, ...courseImage?.removePayload() })
        courseImage?.markSaved()
        toast.success(t('course_edit.toast_updated'))
        await uploadCover(courseId.value)
      } else {
        const response = await courseStore.createCourse(payload)
        const newId = response.data?.id || response.id
        toast.success(t('course_edit.toast_created'))
        await uploadCover(newId)
        router.push({ name: 'course-edit', params: { id: newId } })
      }
      return true
    } catch (err) {
      toast.error(err.response?.data?.message || t('course_edit.error_save_failed'))
      if (err.response?.data?.errors) {
        errors.value = { ...errors.value, ...err.response.data.errors }
      }
      return false
    } finally {
      isSaving.value = false
    }
  }

  // Publicar/despublicar grava o curso na hora (junto com o que já foi editado);
  // se não salvar, volta ao estado anterior.
  const setPublished = async (value) => {
    const previous = courseData.value.is_active
    courseData.value.is_active = value
    const ok = await save()
    if (!ok) courseData.value.is_active = previous
    return ok
  }

  // O curso já foi salvo: falha no envio da capa só avisa, para o usuário tentar de novo.
  const uploadCover = async (id) => {
    if (!courseImage?.file.value) return
    try {
      const { ready } = await courseImage.upload(id)
      if (!ready) toast.warning(t('course_image.pending_notice'))
    } catch {
      toast.error(t('course_image.upload_failed'))
    }
  }

  const handleNodeSaved = () => loadNodes()

  // Abre a aula (a mesma tela que o aluno vê) a partir do nome na lista de módulos.
  const openLesson = (lesson) => {
    if (!lesson?.id || !courseId.value) return
    router.push({ name: 'lesson-details', params: { courseId: courseId.value, lessonId: lesson.id } })
  }

  return {
    courseData,
    errors,
    isLoading,
    isSaving,
    loadError,
    nodes,
    coursesList,
    isTrainer,
    validateCourseInfo,
    loadCourse,
    loadNodes,
    save,
    setPublished,
    handleNodeSaved,
    openLesson,
  }
}
