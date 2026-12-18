import { ref, computed, watch } from 'vue'
import { useAuthStore } from '@/stores/auth.store'
import nodeService from '@/services/node.service'
import { useNodesLessonsPreload } from '@/composables/useNodesLessonsPreload'

/**
 * useCourseWizard — orchestrates the multi-step "create course" flow.
 *
 * Steps: 1 Informações, 2 Conteúdo (módulos e prova final, ambos opcionais) e 3 Preço.
 *
 * Step 1 persists the course for real (create with a placeholder price of 0)
 * before advancing — every later step operates on a genuine `courseId`, same
 * as CourseEditView. Price is deliberately its own last step (not part of
 * step 1): the real value is only saved when that step is submitted. The
 * current step and courseId are mirrored to the route query so the flow can
 * be resumed after navigating away.
 *
 * @param {Object} deps
 * @param {Object} deps.courseStore  Pinia course store.
 * @param {Object} deps.router       Vue Router instance.
 * @param {Object} deps.route        Current route (reactive).
 * @param {Function} deps.t          i18n translate function.
 * @param {Function} deps.parseError useApiError().parseError.
 * @param {Object} [deps.courseImage] useCourseImage() — capa do curso, opcional.
 */
export function useCourseWizard({ courseStore, router, route, t, parseError, courseImage = null }) {
  const authStore = useAuthStore()
  const { attachLessons } = useNodesLessonsPreload()
  const isTrainer = computed(() => authStore.hasRole('trainer'))

  const totalSteps = 3
  const currentStep = ref(1)
  const courseId = ref(route.query.courseId ? String(route.query.courseId) : null)
  const isLoadingCourse = ref(false)
  const loadError = ref(false)
  const isSaving = ref(false)

  const form = ref({
    name: '',
    training_id: '',
    instructor_id: '',
    supervisor_id: '',
    course_dependency_id: null,
    price: 0,
    // null = estado desconhecido (a API não devolveu); nesse caso não é enviado.
    is_active: null,
  })
  const errors = ref({})
  const nodes = ref([])

  // ─── Curso-dependência: só publicados e, pro Trainer, só os próprios ────
  // `courseStore.coursesList` é estado compartilhado (a mesma listagem usada
  // em CoursesManageView) e `createCourse()` insere o curso recém-criado
  // nela — sem filtrar o próprio courseId aqui, o curso apareceria como
  // opção de dependência de si mesmo assim que o usuário volta à Etapa 1.
  const dependencyOptions = computed(() =>
    courseStore.coursesList.filter((course) => String(course.id) !== courseId.value),
  )

  const loadDependencyOptions = async () => {
    const filters = { perPage: 'all', is_published: true }
    if (isTrainer.value) {
      filters.instructor_id = authStore.user?.id
    }
    await courseStore.fetchCourses(filters)
  }

  // ─── Step 1 — Informações ───────────────────────────────────────────────
  const validateInfo = () => {
    errors.value = {}
    if (!form.value.name?.trim()) {
      errors.value.name = t('course_wizard.error_name_required')
    }
    if (!form.value.training_id) {
      errors.value.training_id = t('course_wizard.error_training_required')
    }
    if (!isTrainer.value && !form.value.instructor_id) {
      errors.value.instructor_id = t('course_wizard.error_instructor_required')
    }
    return Object.keys(errors.value).length === 0
  }

  // CourseUpdateRequest exige instructor_id (não-Trainer) e supervisor_id
  // (sempre) em TODO update, mesmo quando a etapa em questão não mexe
  // nesses campos — sem isso o backend rejeita com 422 sem destacar nada
  // em tela, já que nenhum desses campos existe na etapa atual.
  // Exceção: pra Trainer o backend marca os dois como `prohibited` e resolve
  // sozinho — mandar qualquer um deles vira 422.
  const buildOwnershipPayload = () => {
    const payload = {}
    if (isTrainer.value) return payload
    if (form.value.instructor_id) {
      payload.instructor_id = parseInt(form.value.instructor_id)
    }
    if (form.value.supervisor_id) {
      payload.supervisor_id = parseInt(form.value.supervisor_id)
    } else if (!courseId.value && authStore.user?.id) {
      // Create exige supervisor_id e não há campo na tela: o usuário logado
      // assume a supervisão.
      payload.supervisor_id = authStore.user.id
    }
    return payload
  }

  const buildInfoPayload = () => {
    const payload = {
      name: form.value.name,
      training_id: parseInt(form.value.training_id),
      ...buildOwnershipPayload(),
    }
    if (form.value.course_dependency_id) {
      payload.course_dependency_id = parseInt(form.value.course_dependency_id)
    }
    // O create exige price; o valor de verdade só é definido na última etapa.
    if (!courseId.value) {
      payload.price = 0
    }
    return payload
  }

  const submitInfoStep = async () => {
    if (!validateInfo()) return false

    isSaving.value = true
    try {
      const payload = buildInfoPayload()

      if (courseId.value) {
        // Remover a capa vai junto do update (`remove_thumbnail`); o create não tem capa a remover.
        await courseStore.updateCourse(courseId.value, { ...payload, ...courseImage?.removePayload() })
        courseImage?.markSaved()
      } else {
        const response = await courseStore.createCourse(payload)
        const course = response.data || response
        courseId.value = String(course.id)
        // Guarda instructor_id/supervisor_id resolvidos pelo backend no
        // create — as próximas etapas (ex.: preço) precisam reenviá-los.
        form.value.supervisor_id = course.supervisor?.id || ''
        if (!form.value.instructor_id) {
          form.value.instructor_id = course.instructor?.id || ''
        }
      }

      // A capa precisa do curso criado. Se o envio falhar, fica na etapa 1: o curso já existe
      // (courseId definido), então tentar de novo só atualiza e reenvia a imagem.
      if (!(await uploadCover())) return false

      await goToStep(2)
      return true
    } catch (err) {
      const { fieldErrors } = parseError(err, errors.value)
      Object.assign(errors.value, fieldErrors)
      return false
    } finally {
      isSaving.value = false
    }
  }

  const uploadCover = async () => {
    if (!courseImage?.file.value) return true
    try {
      await courseImage.upload(courseId.value)
      return true
    } catch {
      errors.value.thumbnail = t('course_image.upload_failed')
      return false
    }
  }

  // ─── Resume an in-progress course (?courseId=&step=) ────────────────────
  // Se o fetch falhar (ex.: hiccup de rede num F5), NÃO deixa a tela cair pro
  // formulário vazio da etapa 1 — isso pareceria "criar do zero" quando na
  // verdade o curso (e seus módulos) já existem. Mostra erro + permite tentar
  // de novo, mantendo courseId intacto.
  const loadExistingCourse = async () => {
    if (!courseId.value) return

    isLoadingCourse.value = true
    loadError.value = false
    try {
      const response = await courseStore.fetchCourse(courseId.value)
      const course = response.data || response
      form.value = {
        name: course.name || '',
        training_id: course.training_id || course.training?.id || '',
        instructor_id: course.instructor?.id || '',
        supervisor_id: course.supervisor?.id || '',
        course_dependency_id: course.course_dependency_id || null,
        price: course.price || 0,
        is_active: typeof course.is_active === 'boolean' ? course.is_active : null,
      }
      courseImage?.load(course)
      await loadNodes()

      const requestedStep = parseInt(route.query.step)
      if (requestedStep) {
        currentStep.value = Math.min(Math.max(requestedStep, 1), totalSteps)
      }
    } catch {
      loadError.value = true
    } finally {
      isLoadingCourse.value = false
    }
  }

  // ─── Step 2 — Conteúdo (módulos; a prova final tem o próprio card) ──────
  const loadNodes = async () => {
    if (!courseId.value) return
    try {
      const response = await nodeService.listByCourse(courseId.value)
      const loaded = response.data || response || []
      nodes.value = await attachLessons(loaded, nodes.value)
    } catch {
      // mantém a lista atual — CourseNodesTab mostra o estado vazio
    }
  }

  const handleNodeSaved = () => loadNodes()

  const lessonsCount = computed(() =>
    nodes.value.reduce((sum, node) => sum + (node.lessons?.length || 0), 0),
  )

  // ─── Step 3 — Preço (sozinho, último passo) ─────────────────────────────
  const validatePrice = (price) => {
    errors.value = {}
    if (price === null || price === undefined || price < 0) {
      errors.value.price = t('course_wizard.error_price_invalid')
    }
    return Object.keys(errors.value).length === 0
  }

  const submitPriceStep = async (price) => {
    if (!validatePrice(price)) return false

    isSaving.value = true
    try {
      // o backend valida `price` como inteiro; decimal dá 422.
      const payload = { price: Math.round(Number(price)), ...buildOwnershipPayload() }
      // O create recusa `is_active`; ele é definido aqui, na última etapa (update).
      if (typeof form.value.is_active === 'boolean') {
        payload.is_active = form.value.is_active
      }
      await courseStore.updateCourse(courseId.value, payload)
      form.value.price = price
      finish()
      return true
    } catch (err) {
      const { fieldErrors } = parseError(err, errors.value)
      Object.assign(errors.value, fieldErrors)
      return false
    } finally {
      isSaving.value = false
    }
  }

  // ─── Navegação entre etapas ──────────────────────────────────────────────
  const goToStep = async (step) => {
    if (step < 1 || step > totalSteps) return
    if (step > 1 && !courseId.value) return

    currentStep.value = step
    await router.replace({
      query: { ...route.query, courseId: courseId.value ?? undefined, step },
    })
  }

  // Etapa de conteúdo: "Continuar" exige ao menos um módulo; quem não quer montar o conteúdo agora usa
  // "Pular" (skipContent), que segue direto para o preço.
  const CONTENT_STEP = 2
  const contentError = ref('')
  const clearContentError = () => {
    contentError.value = ''
  }
  // Assim que há módulo, o aviso deixa de valer.
  watch(
    () => nodes.value.length,
    () => clearContentError(),
  )

  const goBack = () => {
    clearContentError()
    return goToStep(currentStep.value - 1)
  }

  const goNext = () => {
    if (currentStep.value === CONTENT_STEP && nodes.value.length === 0) {
      contentError.value = t('course_wizard.error_modules_required')
      return Promise.resolve(false)
    }
    clearContentError()
    return goToStep(currentStep.value + 1)
  }

  const skipContent = () => {
    clearContentError()
    return goToStep(CONTENT_STEP + 1)
  }

  const finish = () => {
    router.push({ name: 'course-edit', params: { id: courseId.value } })
  }

  return {
    isTrainer,
    totalSteps,
    currentStep,
    courseId,
    isLoadingCourse,
    loadError,
    isSaving,
    form,
    errors,
    nodes,
    lessonsCount,
    dependencyOptions,
    loadDependencyOptions,
    submitInfoStep,
    loadExistingCourse,
    handleNodeSaved,
    submitPriceStep,
    goToStep,
    goBack,
    goNext,
    skipContent,
    contentError,
    clearContentError,
    finish,
  }
}
