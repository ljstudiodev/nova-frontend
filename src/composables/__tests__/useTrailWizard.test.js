import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'
import { loadTrailDraft, saveTrailDraft } from '@/lib/trailDraft'
import { useTrailWizard } from '@/composables/useTrailWizard'

const t = (key) => key

const trailRaw = (over = {}) => ({
  id: 5,
  name: 'Minha trilha',
  is_public: false,
  created_by: { id: 7 },
  courses: [
    { id: 1, name: 'Curso 1', lessons_count: 4 },
    { id: 3, name: 'Curso 3', duration: '2h', lessons_count: 6 },
  ],
  ...over,
})

let deps
let route

const apiError = (errors) => ({ response: { status: 422, data: errors ? { errors } : {} } })

beforeEach(() => {
  sessionStorage.clear()
  route = { params: {}, query: {} }
  deps = {
    trailStore: {
      createTrail: vi.fn().mockResolvedValue({ data: { id: 5 } }),
      updateTrail: vi.fn().mockResolvedValue({ data: { id: 5 } }),
      fetchTrail: vi.fn().mockResolvedValue({ data: trailRaw() }),
    },
    courseService: { list: vi.fn().mockResolvedValue({ data: [] }) },
    userCoursesStore: { enrolledCourses: [] },
    loadMyCourses: vi.fn().mockResolvedValue(),
    authStore: { user: { id: 7 }, hasAnyRole: vi.fn().mockReturnValue(false) },
    router: { replace: vi.fn().mockResolvedValue(), push: vi.fn() },
    t,
    parseError: vi.fn().mockReturnValue({ fieldErrors: {} }),
    clearError: vi.fn(),
  }
})

const make = () => useTrailWizard({ ...deps, route })

/** Preenche as etapas 1 e 2 como o usuário faria, deixando o wizard na etapa 3. */
const fillUntilReview = (w, courses = [{ id: 3 }, { id: 1 }]) => {
  w.form.value.name = 'Frontend do zero'
  w.submitInfoStep()
  w.selectedCourses.value = courses
  w.submitCoursesStep()
}

describe('estado inicial', () => {
  it('começa na etapa 1, no modo criação, vazio', () => {
    const w = make()
    expect(w.currentStep.value).toBe(1)
    expect(w.trailId.value).toBeNull()
    expect(w.isEditMode.value).toBe(false)
    expect(w.totalSteps).toBe(3)
    expect(w.form.value).toEqual({ name: '', is_public: false })
    expect(w.selectedCourses.value).toEqual([])
  })

  it('lê o id dos params (edição) e liga o modo edição', () => {
    route.params = { id: '12' }
    const w = make()
    expect(w.trailId.value).toBe('12')
    expect(w.isEditMode.value).toBe(true)
  })

  it('ignora trailId e step na query: o rascunho não é gravado nem retomado por URL', () => {
    route.query = { trailId: 9, step: '3' }
    const w = make()
    expect(w.trailId.value).toBeNull()
    expect(w.currentStep.value).toBe(1)
  })
})

describe('nada é gravado antes do fim', () => {
  it('etapa 1 só valida e avança, sem chamar a API', () => {
    const w = make()
    w.form.value.name = '  Frontend do zero  '
    expect(w.submitInfoStep()).toBe(true)
    expect(w.currentStep.value).toBe(2)
    expect(w.form.value.name).toBe('Frontend do zero')
    expect(deps.trailStore.createTrail).not.toHaveBeenCalled()
    expect(deps.trailStore.updateTrail).not.toHaveBeenCalled()
    expect(deps.router.replace).not.toHaveBeenCalled()
  })

  it('etapa 2 só valida e avança, sem chamar a API', () => {
    const w = make()
    w.form.value.name = 'T'
    w.submitInfoStep()
    w.selectedCourses.value = [{ id: 1 }]
    expect(w.submitCoursesStep()).toBe(true)
    expect(w.currentStep.value).toBe(3)
    expect(deps.trailStore.createTrail).not.toHaveBeenCalled()
  })

  it('chegar à etapa 3 ainda não cria a trilha', () => {
    const w = make()
    fillUntilReview(w)
    expect(w.currentStep.value).toBe(3)
    expect(deps.trailStore.createTrail).not.toHaveBeenCalled()
  })

  it('voltar e avançar entre etapas mantém o que foi preenchido, sem gravar', () => {
    const w = make()
    fillUntilReview(w)
    w.goBack()
    w.goBack()
    expect(w.currentStep.value).toBe(1)
    expect(w.form.value.name).toBe('Frontend do zero')
    expect(w.selectedCourses.value).toHaveLength(2)
    expect(deps.trailStore.createTrail).not.toHaveBeenCalled()
  })
})

describe('etapa 1 — validação', () => {
  it('nome vazio ou só espaços não avança', () => {
    const w = make()
    w.form.value.name = '   '
    expect(w.submitInfoStep()).toBe(false)
    expect(w.errors.value.name).toBe('trail_wizard.error_name_required')
    expect(w.currentStep.value).toBe(1)
  })

  it('corrigir o nome limpa o erro anterior', () => {
    const w = make()
    w.submitInfoStep()
    expect(w.errors.value.name).toBeTruthy()
    w.form.value.name = 'ok'
    w.submitInfoStep()
    expect(w.errors.value.name).toBeUndefined()
  })
})

describe('etapa 2 — validação', () => {
  it('exige ao menos um curso', () => {
    const w = make()
    w.form.value.name = 'T'
    w.submitInfoStep()
    expect(w.submitCoursesStep()).toBe(false)
    expect(w.errors.value.courses).toBe('trail_wizard.error_courses_required')
    expect(w.currentStep.value).toBe(2)
  })
})

describe('etapa 3 — criação ao concluir', () => {
  it('cria a trilha uma única vez, com nome, cursos na ordem escolhida e visibilidade privada', async () => {
    const w = make()
    fillUntilReview(w)
    expect(await w.submitFinishStep()).toBe(true)

    expect(deps.trailStore.createTrail).toHaveBeenCalledTimes(1)
    expect(deps.trailStore.createTrail).toHaveBeenCalledWith({
      name: 'Frontend do zero',
      is_public: false,
      courses: [{ id: 3 }, { id: 1 }],
    })
    expect(deps.router.push).toHaveBeenCalledWith({ name: 'trails-view', params: { id: 5 } })
    expect(w.isSaving.value).toBe(false)
  })

  it('quem não é Admin/Developer nunca envia trilha pública, mesmo que o formulário diga o contrário', async () => {
    const w = make()
    fillUntilReview(w)
    w.form.value.is_public = true
    await w.submitFinishStep()
    expect(deps.trailStore.createTrail).toHaveBeenCalledWith(expect.objectContaining({ is_public: false }))
  })

  it('Admin/Developer envia a visibilidade escolhida', async () => {
    deps.authStore.hasAnyRole.mockReturnValue(true)
    const w = make()
    fillUntilReview(w)
    w.form.value.is_public = true
    expect(w.isAdminLike.value).toBe(true)
    await w.submitFinishStep()
    expect(deps.trailStore.createTrail).toHaveBeenCalledWith(expect.objectContaining({ is_public: true }))
  })

  it('segurado enquanto grava: isSaving fica ligado durante a chamada', async () => {
    let during
    deps.trailStore.createTrail.mockImplementation(async () => {
      during = w.isSaving.value
      return { data: { id: 5 } }
    })
    const w = make()
    fillUntilReview(w)
    await w.submitFinishStep()
    expect(during).toBe(true)
  })

  it('nome repetido (422): volta para a etapa 1 com o erro no campo nome, trocando o de created_by', async () => {
    deps.trailStore.createTrail.mockRejectedValue({
      response: {
        status: 422,
        data: { data: { error: { name: ['O nome já existe'], created_by: ['unique'] } } },
      },
    })
    const w = make()
    fillUntilReview(w)
    expect(await w.submitFinishStep()).toBe(false)

    expect(w.errors.value.name).toBe('O nome já existe')
    expect(w.errors.value.created_by).toBeUndefined()
    expect(w.currentStep.value).toBe(1)
    expect(deps.router.push).not.toHaveBeenCalled()
    expect(w.isSaving.value).toBe(false)
  })

  it('só created_by no erro: ele vira o erro do nome', async () => {
    deps.trailStore.createTrail.mockRejectedValue(apiError({ created_by: ['Já usada'] }))
    const w = make()
    fillUntilReview(w)
    await w.submitFinishStep()
    expect(w.errors.value.name).toBe('Já usada')
    expect(w.currentStep.value).toBe(1)
  })

  it('erro em um curso (422): volta para a etapa 2 e mostra o erro', async () => {
    deps.trailStore.createTrail.mockRejectedValue(apiError({ 'courses.0.course_id': ['Curso inválido'] }))
    const w = make()
    fillUntilReview(w)
    await w.submitFinishStep()
    expect(w.errors.value['courses.0.course_id']).toBe('Curso inválido')
    expect(w.currentStep.value).toBe(2)
  })

  it('usa também os erros por campo que o parseError devolve', async () => {
    deps.trailStore.createTrail.mockRejectedValue(apiError({ name: ['x'] }))
    deps.parseError.mockReturnValue({ fieldErrors: { name: 'vindo do parseError' } })
    const w = make()
    fillUntilReview(w)
    await w.submitFinishStep()
    expect(w.errors.value.name).toBe('vindo do parseError')
    expect(deps.parseError).toHaveBeenCalled()
  })

  it('falha sem erros por campo (rede) fica na etapa 3, destrava o botão e não navega', async () => {
    deps.trailStore.createTrail.mockRejectedValue(new Error('rede'))
    const w = make()
    fillUntilReview(w)
    expect(await w.submitFinishStep()).toBe(false)
    expect(w.currentStep.value).toBe(3)
    expect(w.isSaving.value).toBe(false)
    expect(deps.router.push).not.toHaveBeenCalled()
  })

  it('tentar de novo depois de um erro limpa os erros antigos', async () => {
    deps.trailStore.createTrail.mockRejectedValueOnce(apiError({ name: ['repetido'] }))
    const w = make()
    fillUntilReview(w)
    await w.submitFinishStep()
    expect(w.errors.value.name).toBe('repetido')
    w.form.value.name = 'Outro nome'
    w.submitInfoStep()
    w.submitCoursesStep()
    await w.submitFinishStep()
    expect(w.errors.value.name).toBeUndefined()
    expect(deps.router.push).toHaveBeenCalled()
  })
})

describe('modo edição', () => {
  beforeEach(() => {
    route.params = { id: '5' }
  })

  it('carrega nome, visibilidade e cursos da trilha', async () => {
    const w = make()
    await w.loadExistingTrail()
    expect(w.form.value).toEqual({ name: 'Minha trilha', is_public: false })
    expect(w.selectedCourses.value).toEqual([
      { id: 1, name: 'Curso 1', duration: null, lessons_count: 4 },
      { id: 3, name: 'Curso 3', duration: '2h', lessons_count: 6 },
    ])
    expect(w.isLoadingTrail.value).toBe(false)
  })

  it('começa na etapa 1 (a etapa não vem da URL)', async () => {
    route.query = { step: '3' }
    const w = make()
    await w.loadExistingTrail()
    expect(w.currentStep.value).toBe(1)
  })

  it('só grava ao concluir: uma atualização com tudo, sem criar outra trilha', async () => {
    const w = make()
    await w.loadExistingTrail()
    w.form.value.name = 'Renomeada'
    w.submitInfoStep()
    w.submitCoursesStep()
    expect(deps.trailStore.updateTrail).not.toHaveBeenCalled()

    await w.submitFinishStep()
    expect(deps.trailStore.createTrail).not.toHaveBeenCalled()
    expect(deps.trailStore.updateTrail).toHaveBeenCalledTimes(1)
    expect(deps.trailStore.updateTrail).toHaveBeenCalledWith('5', {
      name: 'Renomeada',
      is_public: false,
      courses: [
        { id: 1, name: 'Curso 1', duration: null, lessons_count: 4 },
        { id: 3, name: 'Curso 3', duration: '2h', lessons_count: 6 },
      ],
    })
    expect(deps.router.push).toHaveBeenCalledWith({ name: 'trails-view', params: { id: 5 } })
  })

  it('falha ao buscar mostra erro (sem cair no formulário vazio) e permite tentar de novo', async () => {
    deps.trailStore.fetchTrail.mockRejectedValueOnce(new Error('rede'))
    const w = make()
    await w.loadExistingTrail()
    expect(w.loadError.value).toBe(true)
    expect(w.form.value.name).toBe('')

    await w.loadExistingTrail()
    expect(w.loadError.value).toBe(false)
    expect(w.form.value.name).toBe('Minha trilha')
  })

  it('sem id (modo criação) não busca nada', async () => {
    route.params = {}
    const w = make()
    await w.loadExistingTrail()
    expect(deps.trailStore.fetchTrail).not.toHaveBeenCalled()
  })

  it('trilha de outra pessoa (sem ser Admin/Developer) não abre no wizard: vai para o detalhe', async () => {
    deps.trailStore.fetchTrail.mockResolvedValue({ data: trailRaw({ created_by: { id: 99 } }) })
    const w = make()
    await w.loadExistingTrail()
    expect(deps.router.replace).toHaveBeenCalledWith({ name: 'trails-view', params: { id: 5 } })
    expect(w.form.value.name).toBe('')
  })

  it('Admin/Developer abre a trilha de qualquer pessoa', async () => {
    deps.authStore.hasAnyRole.mockReturnValue(true)
    deps.trailStore.fetchTrail.mockResolvedValue({ data: trailRaw({ created_by: { id: 99 }, is_public: true }) })
    const w = make()
    await w.loadExistingTrail()
    expect(w.form.value.is_public).toBe(true)
    expect(deps.router.replace).not.toHaveBeenCalled()
  })
})

describe('navegação', () => {
  it('goNext e goBack andam uma etapa, sem sair do intervalo', () => {
    const w = make()
    w.goBack()
    expect(w.currentStep.value).toBe(1)
    w.goNext()
    w.goNext()
    w.goNext()
    expect(w.currentStep.value).toBe(3)
    w.goBack()
    expect(w.currentStep.value).toBe(2)
  })

  it('goToStep ignora etapas fora do intervalo', () => {
    const w = make()
    w.goToStep(0)
    w.goToStep(4)
    expect(w.currentStep.value).toBe(1)
  })

  it('a navegação entre etapas não mexe na URL', () => {
    const w = make()
    w.goNext()
    w.goNext()
    expect(deps.router.replace).not.toHaveBeenCalled()
  })
})

describe('cursos disponíveis', () => {
  it('são as matrículas do usuário, no formato do seletor', () => {
    deps.userCoursesStore.enrolledCourses = [
      { id: 1, name: 'A', duration: '1h', lessons_count: 3, outro: 'x' },
      { id: 2, name: 'B' },
    ]
    expect(make().availableCourses.value).toEqual([
      { id: 1, name: 'A', duration: '1h', lessons_count: 3 },
      { id: 2, name: 'B', duration: null, lessons_count: 0 },
    ])
  })

  it('quem não é Admin/Developer não busca o catálogo', async () => {
    const w = make()
    await w.loadAvailableCourses()
    expect(deps.loadMyCourses).toHaveBeenCalled()
    expect(deps.courseService.list).not.toHaveBeenCalled()
  })

  it('Admin/Developer também vê o catálogo, sem repetir o que já está nas matrículas', async () => {
    deps.authStore.hasAnyRole.mockReturnValue(true)
    deps.userCoursesStore.enrolledCourses = [{ id: 1, name: 'A', duration: '1h', lessons_count: 3 }]
    deps.courseService.list.mockResolvedValue({ data: [{ id: 1, name: 'A' }, { id: 2, name: 'B', lessons_count: 5 }] })
    const w = make()
    await w.loadAvailableCourses()
    expect(deps.courseService.list).toHaveBeenCalledWith({ perPage: 'all' })
    expect(w.availableCourses.value.map((c) => c.id)).toEqual([1, 2])
    expect(w.availableCourses.value[0].duration).toBe('1h')
  })

  it('falha no catálogo ou nas matrículas não derruba o carregamento', async () => {
    deps.authStore.hasAnyRole.mockReturnValue(true)
    deps.loadMyCourses.mockRejectedValue(new Error('x'))
    deps.courseService.list.mockRejectedValue(new Error('y'))
    const w = make()
    await expect(w.loadAvailableCourses()).resolves.toBeUndefined()
    expect(w.availableCourses.value).toEqual([])
  })
})

describe('o aviso de erro some quando o campo é corrigido', () => {
  const duplicateName = () =>
    deps.trailStore.createTrail.mockRejectedValue(apiError({ name: ['O nome já existe'] }))

  it('nome repetido: editar o nome tira o aviso na hora', async () => {
    duplicateName()
    const w = make()
    fillUntilReview(w)
    await w.submitFinishStep()
    expect(w.errors.value.name).toBe('O nome já existe')

    w.form.value.name = 'Outro nome'
    await nextTick()
    expect(w.errors.value.name).toBeUndefined()
  })

  it('o alerta geral da API também some quando não sobra nenhum erro por campo', async () => {
    duplicateName()
    const w = make()
    fillUntilReview(w)
    await w.submitFinishStep()
    deps.clearError.mockClear()

    w.form.value.name = 'Outro nome'
    await nextTick()
    expect(deps.clearError).toHaveBeenCalledTimes(1)
  })

  it('com outro erro ainda pendente, o alerta geral continua', async () => {
    const w = make()
    w.errors.value = { name: 'a', courses: 'b' }
    w.form.value.name = 'x'
    await nextTick()
    expect(w.errors.value.name).toBeUndefined()
    expect(w.errors.value.courses).toBe('b')
    expect(deps.clearError).not.toHaveBeenCalled()
  })

  it('o erro de "adicione um curso" some quando um curso é adicionado', async () => {
    const w = make()
    w.form.value.name = 'T'
    w.submitInfoStep()
    w.submitCoursesStep()
    expect(w.errors.value.courses).toBeTruthy()

    w.selectedCourses.value = [{ id: 1 }]
    await nextTick()
    expect(w.errors.value.courses).toBeUndefined()
  })

  it('erros de curso vindos da API (courses.0.course_id) também somem ao mexer nos cursos', async () => {
    const w = make()
    w.errors.value = { 'courses.0.course_id': 'Curso inválido' }
    w.selectedCourses.value = [{ id: 2 }]
    await nextTick()
    expect(w.errors.value['courses.0.course_id']).toBeUndefined()
  })

  it('mexer no nome não apaga erros de outros campos', async () => {
    const w = make()
    w.errors.value = { courses: 'b' }
    w.form.value.name = 'x'
    await nextTick()
    expect(w.errors.value.courses).toBe('b')
  })
})

describe('rascunho — criação', () => {
  const draftOf = () => loadTrailDraft(7, 'new')

  it('sem nada preenchido não guarda rascunho', async () => {
    const w = make()
    w.restoreDraft()
    w.goNext()
    await nextTick()
    expect(draftOf()).toBeNull()
    expect(w.draftRestored.value).toBe(false)
  })

  it('guarda nome, cursos, visibilidade e etapa conforme o usuário preenche', async () => {
    const w = make()
    w.restoreDraft()
    w.form.value.name = 'Frontend do zero'
    await nextTick()
    w.submitInfoStep()
    w.selectedCourses.value = [{ id: 3, name: 'C3', duration: null, lessons_count: 2 }]
    await nextTick()

    expect(draftOf()).toEqual({
      name: 'Frontend do zero',
      is_public: false,
      courses: [{ id: 3, name: 'C3', duration: null, lessons_count: 2 }],
      step: 2,
    })
  })

  it('recarregar a página (nova instância) retoma o rascunho e avisa', () => {
    saveTrailDraft(7, 'new', {
      name: 'Em andamento',
      is_public: false,
      courses: [{ id: 1, name: 'A' }, { id: 3, name: 'B' }],
      step: 3,
    })
    const w = make()
    w.restoreDraft()
    expect(w.form.value.name).toBe('Em andamento')
    expect(w.selectedCourses.value.map((c) => c.id)).toEqual([1, 3])
    expect(w.currentStep.value).toBe(3)
    expect(w.draftRestored.value).toBe(true)
  })

  it('etapa guardada fora do intervalo é ajustada', () => {
    saveTrailDraft(7, 'new', { name: 'x', is_public: false, courses: [], step: 99 })
    const w = make()
    w.restoreDraft()
    expect(w.currentStep.value).toBe(3)
  })

  it('não grava nada antes de restoreDraft (estado inicial ainda não montado)', async () => {
    const w = make()
    w.form.value.name = 'digitado cedo demais'
    await nextTick()
    expect(draftOf()).toBeNull()
  })

  it('concluir a trilha apaga o rascunho e não o recria', async () => {
    const w = make()
    w.restoreDraft()
    fillUntilReview(w)
    await nextTick()
    expect(draftOf()).not.toBeNull()

    await w.submitFinishStep()
    await nextTick()
    expect(draftOf()).toBeNull()
  })

  it('falha ao concluir mantém o rascunho', async () => {
    deps.trailStore.createTrail.mockRejectedValue(new Error('rede'))
    const w = make()
    w.restoreDraft()
    fillUntilReview(w)
    await w.submitFinishStep()
    await nextTick()
    expect(draftOf()).not.toBeNull()
  })

  it('clearDraft (cancelar) apaga o rascunho e para de gravar', async () => {
    const w = make()
    w.restoreDraft()
    w.form.value.name = 'abandonada'
    await nextTick()
    expect(draftOf()).not.toBeNull()

    w.clearDraft()
    w.form.value.name = 'abandonada de novo'
    await nextTick()
    expect(draftOf()).toBeNull()
  })

  it('descartar volta ao formulário vazio, na etapa 1, sem aviso e sem rascunho', async () => {
    saveTrailDraft(7, 'new', { name: 'Velho', is_public: false, courses: [{ id: 1, name: 'A' }], step: 2 })
    const w = make()
    w.restoreDraft()
    await w.discardDraft()
    await nextTick()

    expect(w.form.value).toEqual({ name: '', is_public: false })
    expect(w.selectedCourses.value).toEqual([])
    expect(w.currentStep.value).toBe(1)
    expect(w.draftRestored.value).toBe(false)
    expect(draftOf()).toBeNull()
  })

  it('depois de descartar o salvamento volta a funcionar', async () => {
    saveTrailDraft(7, 'new', { name: 'Velho', is_public: false, courses: [], step: 1 })
    const w = make()
    w.restoreDraft()
    await w.discardDraft()
    w.form.value.name = 'Nova ideia'
    await nextTick()
    expect(draftOf().name).toBe('Nova ideia')
  })

  it('o rascunho é de cada usuário', () => {
    saveTrailDraft(99, 'new', { name: 'De outra pessoa', is_public: false, courses: [], step: 1 })
    const w = make()
    w.restoreDraft()
    expect(w.form.value.name).toBe('')
    expect(w.draftRestored.value).toBe(false)
  })
})

describe('rascunho — edição', () => {
  beforeEach(() => {
    route.params = { id: '5' }
  })
  const draftOf = () => loadTrailDraft(7, '5')

  it('só guarda rascunho se houver alteração em relação à trilha salva', async () => {
    const w = make()
    await w.loadExistingTrail()
    w.goNext()
    await nextTick()
    expect(draftOf()).toBeNull()

    w.form.value.name = 'Alterada'
    await nextTick()
    expect(draftOf().name).toBe('Alterada')
  })

  it('voltar ao valor original apaga o rascunho', async () => {
    const w = make()
    await w.loadExistingTrail()
    w.form.value.name = 'Alterada'
    await nextTick()
    expect(draftOf()).not.toBeNull()

    w.form.value.name = 'Minha trilha'
    await nextTick()
    expect(draftOf()).toBeNull()
  })

  it('mudar a ordem dos cursos conta como alteração', async () => {
    const w = make()
    await w.loadExistingTrail()
    w.selectedCourses.value = [...w.selectedCourses.value].reverse()
    await nextTick()
    expect(draftOf().courses.map((c) => c.id)).toEqual([3, 1])
  })

  it('ao reabrir, o rascunho vale mais que a versão salva e avisa', async () => {
    saveTrailDraft(7, '5', { name: 'Alteração não salva', is_public: false, courses: [{ id: 9, name: 'Z' }], step: 2 })
    const w = make()
    await w.loadExistingTrail()
    expect(w.form.value.name).toBe('Alteração não salva')
    expect(w.selectedCourses.value.map((c) => c.id)).toEqual([9])
    expect(w.currentStep.value).toBe(2)
    expect(w.draftRestored.value).toBe(true)
  })

  it('descartar recarrega a trilha salva e apaga o rascunho', async () => {
    saveTrailDraft(7, '5', { name: 'Alteração não salva', is_public: false, courses: [{ id: 9, name: 'Z' }], step: 2 })
    const w = make()
    await w.loadExistingTrail()
    await w.discardDraft()
    await nextTick()

    expect(w.form.value.name).toBe('Minha trilha')
    expect(w.selectedCourses.value.map((c) => c.id)).toEqual([1, 3])
    expect(w.draftRestored.value).toBe(false)
    expect(draftOf()).toBeNull()
  })

  it('falha ao carregar a trilha não grava rascunho', async () => {
    deps.trailStore.fetchTrail.mockRejectedValue(new Error('rede'))
    const w = make()
    await w.loadExistingTrail()
    w.form.value.name = 'digitado com erro de carga'
    await nextTick()
    expect(draftOf()).toBeNull()
  })

  it('salvar a edição apaga o rascunho', async () => {
    const w = make()
    await w.loadExistingTrail()
    w.form.value.name = 'Alterada'
    await nextTick()
    expect(draftOf()).not.toBeNull()

    await w.submitFinishStep()
    await nextTick()
    expect(draftOf()).toBeNull()
  })
})
