import { ref, computed, watch } from 'vue'
import { getFieldErrors } from '@/lib/apiFieldErrors'
import { useTrailPermissions } from '@/composables/useTrailPermissions'
import { saveTrailDraft, loadTrailDraft, clearTrailDraft, hasDraftContent } from '@/lib/trailDraft'

/** Curso no formato que o seletor da trilha usa (a lista de matrículas e o catálogo vêm com campos diferentes). */
const toPickerCourse = (course) => ({
  id: course.id,
  name: course.name,
  duration: course.duration ?? null,
  lessons_count: course.lessons_count ?? 0,
})

/**
 * useTrailWizard — orquestra o fluxo de criação (e edição) de trilha em etapas.
 *
 * Nada é gravado até o fim: as etapas 1 e 2 só guardam o que foi preenchido, e a etapa 3 cria a
 * trilha (ou atualiza, no modo edição) de uma vez, com nome, cursos e visibilidade. Diferente do
 * wizard de cursos, que precisa criar o curso logo na etapa 1 porque módulos e aulas dependem dele,
 * a trilha não tem nada pendurado nela, então não há por que deixar um registro pela metade.
 *
 *  1. Informações — nome
 *  2. Cursos — quais e em que ordem
 *  3. Revisão — resumo e, para Admin/Developer, visibilidade (a API força trilha privada para os demais)
 *
 * Modo edição: rota `/trails/:id/edit` — mesmas etapas, partindo da trilha existente.
 *
 * Se o backend recusar na etapa 3 (ex.: nome repetido), o wizard volta à etapa do campo com o erro;
 * o aviso some assim que o campo é corrigido.
 *
 * Rascunho: enquanto nada é gravado no servidor, o que foi preenchido fica no `sessionStorage`
 * (sobrevive ao F5). Ao reabrir, o wizard retoma de onde parou e avisa, com opção de descartar.
 * Na edição o rascunho só existe se houver alterações em relação à trilha salva.
 *
 * @param {Object}   deps
 * @param {Object}   deps.trailStore         Store de trilhas.
 * @param {Object}   deps.courseService      `list(filters)`: catálogo completo, usado por Admin/Developer.
 * @param {Object}   deps.userCoursesStore   `enrolledCourses`: os cursos do usuário.
 * @param {Function} deps.loadMyCourses      Carrega as matrículas em `userCoursesStore`.
 * @param {Object}   deps.authStore          `user`, `hasAnyRole`.
 * @param {Object}   deps.router
 * @param {Object}   deps.route              Rota atual (reativa).
 * @param {Function} deps.t                  vue-i18n.
 * @param {Function} deps.parseError         `useApiError().parseError`.
 * @param {Function} [deps.clearError]       `useApiError().clearError`: some com o alerta geral quando os erros por campo acabam.
 */
export function useTrailWizard({
  trailStore,
  courseService,
  userCoursesStore,
  loadMyCourses,
  authStore,
  router,
  route,
  t,
  parseError,
  clearError = () => {},
}) {
  const { canManageTrail } = useTrailPermissions({ authStore })
  const isAdminLike = computed(() => authStore.hasAnyRole(['admin', 'developer']))

  const totalSteps = 3
  const isEditMode = computed(() => !!route.params.id)
  const trailId = computed(() => (route.params.id ? String(route.params.id) : null))

  const currentStep = ref(1)
  const isLoadingTrail = ref(false)
  const loadError = ref(false)
  const isSaving = ref(false)

  const form = ref({ name: '', is_public: false })
  const errors = ref({})
  const selectedCourses = ref([])
  const catalogCourses = ref([])

  // ─── Rascunho (sessionStorage) ───────────────────────────────────────────
  const draftRestored = ref(false)
  // Só grava rascunho depois que o estado inicial foi montado (restaurado ou vindo do servidor):
  // senão o formulário vazio, ou os dados recém-carregados, virariam um "rascunho".
  let draftReady = false
  // Dados da trilha como estão salvos no servidor (edição), para saber se há alteração.
  let savedSnapshot = null

  const userId = () => authStore.user?.id
  const draftScope = () => trailId.value ?? 'new'

  const snapshotOf = (name, isPublic, courses) =>
    JSON.stringify([name.trim(), Boolean(isPublic), courses.map((course) => course.id)])

  const isDirty = () => {
    if (savedSnapshot !== null) {
      return snapshotOf(form.value.name, form.value.is_public, selectedCourses.value) !== savedSnapshot
    }
    return hasDraftContent({ name: form.value.name, courses: selectedCourses.value })
  }

  const saveDraft = () => {
    if (!draftReady) return
    if (!isDirty()) {
      clearTrailDraft(userId(), draftScope())
      return
    }
    saveTrailDraft(userId(), draftScope(), {
      name: form.value.name,
      is_public: form.value.is_public,
      courses: selectedCourses.value,
      step: currentStep.value,
    })
  }

  const applyDraft = (draft) => {
    form.value = { name: draft.name, is_public: draft.is_public }
    selectedCourses.value = draft.courses.map(toPickerCourse)
    currentStep.value = Math.min(Math.max(draft.step, 1), totalSteps)
    draftRestored.value = true
  }

  /** Para o modo criação: retoma o rascunho guardado, se houver, e liga o salvamento automático. */
  const restoreDraft = () => {
    const draft = loadTrailDraft(userId(), draftScope())
    if (draft && hasDraftContent(draft)) applyDraft(draft)
    draftReady = true
  }

  /** Apaga o rascunho guardado e para de salvar (ex.: ao cancelar o wizard). */
  const clearDraft = () => {
    draftReady = false
    clearTrailDraft(userId(), draftScope())
  }

  watch(
    [() => form.value.name, () => form.value.is_public, selectedCourses, currentStep],
    saveDraft,
    { deep: true },
  )

  // ─── Erros somem quando o campo é corrigido ──────────────────────────────
  const dropErrors = (matches) => {
    let removed = false
    for (const field of Object.keys(errors.value)) {
      if (matches(field)) {
        delete errors.value[field]
        removed = true
      }
    }
    // Sem nenhum erro por campo sobrando, o alerta geral da API também não faz mais sentido.
    if (removed && Object.keys(errors.value).length === 0) clearError()
  }

  watch(() => form.value.name, () => dropErrors((field) => field === 'name'))
  watch(selectedCourses, () => dropErrors((field) => field.startsWith('courses')), { deep: true })

  // ─── Cursos que podem entrar na trilha ───────────────────────────────────
  // Todo mundo escolhe entre os cursos em que está matriculado; Admin/Developer, que montam trilhas
  // públicas de vitrine, escolhem também entre todos os cursos do catálogo.
  const availableCourses = computed(() => {
    const byId = new Map()
    for (const course of [...userCoursesStore.enrolledCourses, ...catalogCourses.value]) {
      if (course?.id != null && !byId.has(course.id)) byId.set(course.id, toPickerCourse(course))
    }
    return [...byId.values()]
  })

  // allSettled, não all: são dados auxiliares do seletor. Uma falha (ex.: o catálogo) não pode impedir
  // a tela de carregar a trilha existente — o mesmo cuidado do wizard de cursos.
  const loadAvailableCourses = async () => {
    const tasks = [loadMyCourses()]
    if (isAdminLike.value) {
      tasks.push(
        courseService.list({ perPage: 'all' }).then((response) => {
          catalogCourses.value = response?.data ?? []
        }),
      )
    }
    await Promise.allSettled(tasks)
  }

  // ─── Navegação entre etapas (só em memória) ──────────────────────────────
  const goToStep = (step) => {
    if (step < 1 || step > totalSteps) return
    currentStep.value = step
  }

  const goBack = () => goToStep(currentStep.value - 1)
  const goNext = () => goToStep(currentStep.value + 1)

  // ─── Etapa 1 — Informações ───────────────────────────────────────────────
  const validateInfo = () => {
    errors.value = {}
    if (!form.value.name?.trim()) {
      errors.value.name = t('trail_wizard.error_name_required')
    }
    return Object.keys(errors.value).length === 0
  }

  const submitInfoStep = () => {
    if (!validateInfo()) return false
    form.value.name = form.value.name.trim()
    goNext()
    return true
  }

  // ─── Etapa 2 — Cursos ────────────────────────────────────────────────────
  const submitCoursesStep = () => {
    errors.value = {}
    if (selectedCourses.value.length === 0) {
      errors.value.courses = t('trail_wizard.error_courses_required')
      return false
    }
    goNext()
    return true
  }

  // ─── Etapa 3 — Revisão: é aqui que a trilha é gravada ────────────────────
  // Erros por campo da API aparecem na etapa onde o campo está.
  const applyApiErrors = (err) => {
    const { fieldErrors } = parseError(err, errors.value)
    const all = { ...getFieldErrors(err), ...fieldErrors }
    // O nome repetido faz o backend reclamar do `name` e do `created_by` (regra de unicidade composta).
    if (all.created_by && !all.name) all.name = all.created_by
    delete all.created_by
    for (const [field, message] of Object.entries(all)) {
      if (!errors.value[field]) errors.value[field] = message
    }

    if (errors.value.name) goToStep(1)
    else if (Object.keys(errors.value).some((field) => field.startsWith('courses'))) goToStep(2)
  }

  const submitFinishStep = async () => {
    errors.value = {}
    isSaving.value = true
    try {
      const payload = {
        name: form.value.name,
        // Só Admin/Developer escolhem a visibilidade; para os demais a trilha é sempre privada.
        is_public: isAdminLike.value ? form.value.is_public : false,
        courses: selectedCourses.value,
      }

      const response = trailId.value
        ? await trailStore.updateTrail(trailId.value, payload)
        : await trailStore.createTrail(payload)

      // Concluído: o rascunho não serve mais (e o salvamento automático não pode recriá-lo).
      clearDraft()
      router.push({ name: 'trails-view', params: { id: response.data.id } })
      return true
    } catch (err) {
      applyApiErrors(err)
      return false
    } finally {
      isSaving.value = false
    }
  }

  // ─── Carregar a trilha existente (modo edição) ───────────────────────────
  // Se a busca falhar (ex.: rede num F5), NÃO cai no formulário vazio: isso pareceria "criar do zero"
  // quando a trilha já existe. Mostra o erro e permite tentar de novo.
  const loadExistingTrail = async () => {
    if (!trailId.value) return

    isLoadingTrail.value = true
    loadError.value = false
    try {
      const response = await trailStore.fetchTrail(trailId.value)
      const trail = response.data

      // Quem não é dono (nem Admin/Developer) não edita: o backend negaria, então nem abre o wizard.
      if (!canManageTrail(trail)) {
        await router.replace({ name: 'trails-view', params: { id: trail.id } })
        return
      }

      form.value = { name: trail.name || '', is_public: Boolean(trail.is_public) }
      selectedCourses.value = (trail.courses ?? []).map(toPickerCourse)
      savedSnapshot = snapshotOf(form.value.name, form.value.is_public, selectedCourses.value)

      const draft = loadTrailDraft(userId(), draftScope())
      if (draft && hasDraftContent(draft)) applyDraft(draft)
      draftReady = true
    } catch {
      loadError.value = true
    } finally {
      isLoadingTrail.value = false
    }
  }

  /** Descarta o rascunho e volta ao ponto de partida: formulário vazio (criação) ou trilha salva (edição). */
  const discardDraft = async () => {
    clearDraft()
    draftRestored.value = false
    errors.value = {}
    if (trailId.value) {
      await loadExistingTrail()
      return
    }
    form.value = { name: '', is_public: false }
    selectedCourses.value = []
    currentStep.value = 1
    draftReady = true
  }

  return {
    isAdminLike,
    isEditMode,
    totalSteps,
    currentStep,
    trailId,
    isLoadingTrail,
    loadError,
    isSaving,
    form,
    errors,
    selectedCourses,
    availableCourses,
    loadAvailableCourses,
    submitInfoStep,
    submitCoursesStep,
    submitFinishStep,
    loadExistingTrail,
    draftRestored,
    restoreDraft,
    discardDraft,
    clearDraft,
    goToStep,
    goBack,
    goNext,
  }
}
