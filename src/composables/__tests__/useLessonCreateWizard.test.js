import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'

vi.mock('@/services/lesson.service', () => ({
  default: { create: vi.fn(), update: vi.fn() },
}))
const queueMock = { enqueueLessonUpload: vi.fn() }
vi.mock('@/composables/useUploadQueue', () => ({ useUploadQueue: () => queueMock }))
vi.mock('@/stores/auth.store', () => ({
  useAuthStore: vi.fn(() => ({ user: { name: 'Lucas Bernardo' } })),
}))

import lessonService from '@/services/lesson.service'
import { useLessonCreateWizard } from '@/composables/useLessonCreateWizard'

// Só o size importa nas validações: simulá-lo evita alocar buffers de centenas de MB (o limite de vídeo é 1,5 GB).
const makeFile = (name = 'doc.pdf', type = 'application/pdf', sizeBytes = 512 * 1024) => {
  const f = new File(['x'], name, { type })
  Object.defineProperty(f, 'size', { value: sizeBytes })
  return f
}

const makeVideoFile = (sizeBytes = 10 * 1024 * 1024) =>
  makeFile('aula.mp4', 'video/mp4', sizeBytes)


// No app, escolher o tipo só marca a seleção e o botão "Continuar" (goToUpload) avança
// para a etapa 2. Nos testes, `selectType` faz as duas coisas para chegar à etapa 2.
function make(nodeId = 5) {
  const wizard = useLessonCreateWizard(ref(nodeId))
  const selectType = (type) => {
    wizard.selectType(type)
    wizard.goToUpload()
  }
  return { ...wizard, selectType }
}

beforeEach(() => vi.clearAllMocks())

// ── Estado inicial ─────────────────────────────────────────────────────────
describe('useLessonCreateWizard — estado inicial', () => {
  it('começa na etapa 1, sem tipo selecionado', () => {
    const { step, lessonType } = make()
    expect(step.value).toBe(1)
    expect(lessonType.value).toBeNull()
  })

  it('campos em branco', () => {
    const { selectedFiles, lessonName, stepErrors } = make()
    expect(selectedFiles.value).toEqual([])
    expect(lessonName.value).toBe('')
    expect(stepErrors.value).toEqual([])
  })

  it('não expõe videoUrl (removido — uso de upload direto)', () => {
    const result = make()
    expect(result).not.toHaveProperty('videoUrl')
    expect(result).not.toHaveProperty('embedUrl')
  })

  it('professorName vem do authStore', () => {
    expect(make().professorName.value).toBe('Lucas Bernardo')
  })

  it('professorInitial é a primeira letra do nome', () => {
    expect(make().professorInitial.value).toBe('L')
  })
})

// ── selectType ─────────────────────────────────────────────────────────────
describe('useLessonCreateWizard — selectType', () => {
  it('avança para etapa 2 com tipo "video"', () => {
    const { step, lessonType, selectType } = make()
    selectType('video')
    expect(step.value).toBe(2)
    expect(lessonType.value).toBe('video')
  })

  it('avança para etapa 2 com tipo "file"', () => {
    const { step, lessonType, selectType } = make()
    selectType('file')
    expect(step.value).toBe(2)
    expect(lessonType.value).toBe('file')
  })

  it('limpa erros ao selecionar tipo', () => {
    const { stepErrors, selectType } = make()
    stepErrors.value = ['erro anterior']
    selectType('video')
    expect(stepErrors.value).toEqual([])
  })
})

// ── goBack ─────────────────────────────────────────────────────────────────
describe('useLessonCreateWizard — goBack', () => {
  it('volta da etapa 2 para a etapa 1 e limpa o estado', () => {
    const { step, lessonType, selectedFiles, selectType, goBack } = make()
    selectType('video')
    selectedFiles.value = [makeVideoFile()]
    goBack()
    expect(step.value).toBe(1)
    expect(lessonType.value).toBeNull()
    expect(selectedFiles.value).toEqual([])
  })

  it('volta da etapa 3 para a etapa 2', () => {
    const { step, selectedFiles, selectType, goToPreview, goBack } = make()
    selectType('video')
    selectedFiles.value = [makeVideoFile()]
    goToPreview()
    expect(step.value).toBe(3)
    goBack()
    expect(step.value).toBe(2)
  })
})

// ── isPdf (computed) ───────────────────────────────────────────────────────
describe('useLessonCreateWizard — isPdf', () => {
  it('retorna true para arquivo .pdf', () => {
    const { selectedFiles, isPdf } = make()
    selectedFiles.value = [makeFile('manual.pdf')]
    expect(isPdf.value).toBe(true)
  })

  it('retorna false para arquivo .zip', () => {
    const { selectedFiles, isPdf } = make()
    selectedFiles.value = [makeFile('pacote.zip', 'application/zip')]
    expect(isPdf.value).toBe(false)
  })

  it('retorna false para vídeo mp4', () => {
    const { selectedFiles, isPdf } = make()
    selectedFiles.value = [makeVideoFile()]
    expect(isPdf.value).toBe(false)
  })
})

// ── goToPreview — vídeo ────────────────────────────────────────────────────
describe('useLessonCreateWizard — goToPreview (video)', () => {
  it('avança para etapa 3 com arquivo .mp4 válido', () => {
    const { step, selectedFiles, selectType, goToPreview } = make()
    selectType('video')
    selectedFiles.value = [makeVideoFile()]
    goToPreview()
    expect(step.value).toBe(3)
  })

  it('bloqueia sem arquivo selecionado', () => {
    const { step, stepErrors, selectType, goToPreview } = make()
    selectType('video')
    goToPreview()
    expect(step.value).toBe(2)
    expect(stepErrors.value[0]).toContain('Selecione')
  })

  it('bloqueia extensão diferente de .mp4', () => {
    const { step, stepErrors, selectedFiles, selectType, goToPreview } = make()
    selectType('video')
    selectedFiles.value = [makeFile('video.mov', 'video/quicktime')]
    goToPreview()
    expect(step.value).toBe(2)
    expect(stepErrors.value[0]).toContain('.mp4')
  })

  it('bloqueia arquivo maior que 1,5 GB', () => {
    const { step, stepErrors, selectedFiles, selectType, goToPreview } = make()
    selectType('video')
    // 1572865 KB > 1572864 KB (limite)
    selectedFiles.value = [makeFile('grande.mp4', 'video/mp4', 1572865 * 1024)]
    goToPreview()
    expect(step.value).toBe(2)
    expect(stepErrors.value[0]).toContain('1,5 GB')
  })

  it('limpa erros ao tentar novamente com arquivo válido', () => {
    const { step, stepErrors, selectedFiles, selectType, goToPreview } = make()
    selectType('video')
    goToPreview() // sem arquivo — erro
    expect(stepErrors.value).toHaveLength(1)
    selectedFiles.value = [makeVideoFile()]
    goToPreview() // com arquivo válido
    expect(stepErrors.value).toHaveLength(0)
    expect(step.value).toBe(3)
  })
})

// ── goToPreview — arquivo ──────────────────────────────────────────────────
describe('useLessonCreateWizard — goToPreview (file)', () => {
  it('avança para etapa 3 com arquivo válido', () => {
    const { step, selectedFiles, selectType, goToPreview } = make()
    selectType('file')
    selectedFiles.value = [makeFile('doc.pdf')]
    goToPreview()
    expect(step.value).toBe(3)
  })

  it('bloqueia sem arquivo', () => {
    const { step, stepErrors, selectType, goToPreview } = make()
    selectType('file')
    goToPreview()
    expect(step.value).toBe(2)
    expect(stepErrors.value[0]).toContain('Selecione')
  })

  it('bloqueia extensão inválida', () => {
    const { step, stepErrors, selectedFiles, selectType, goToPreview } = make()
    selectType('file')
    selectedFiles.value = [makeFile('foto.jpg', 'image/jpeg')]
    goToPreview()
    expect(step.value).toBe(2)
    expect(stepErrors.value[0]).toContain('tipo não permitido')
  })

  it('bloqueia arquivo maior que 2 MB', () => {
    const { step, stepErrors, selectedFiles, selectType, goToPreview } = make()
    selectType('file')
    selectedFiles.value = [makeFile('grande.pdf', 'application/pdf', 3 * 1024 * 1024)]
    goToPreview()
    expect(step.value).toBe(2)
    expect(stepErrors.value[0]).toContain('excede o limite')
  })
})

// ── createLesson — entrega à fila de uploads ───────────────────────────────
describe('useLessonCreateWizard — createLesson', () => {
  it('cria a lesson e enfileira o vídeo sem esperar o envio', async () => {
    lessonService.create.mockResolvedValue({ data: { id: 10, name: 'Aula de Introdução' } })

    const { selectType, selectedFiles, lessonName, createLesson } = make(5)
    selectType('video')
    const videoFile = makeVideoFile()
    selectedFiles.value = [videoFile]
    lessonName.value = '  Aula de Introdução '

    const lesson = await createLesson()

    expect(lessonService.create).toHaveBeenCalledWith({ name: 'Aula de Introdução', node_id: 5, order: 0 })
    expect(queueMock.enqueueLessonUpload).toHaveBeenCalledWith({
      lesson: { id: 10, name: 'Aula de Introdução' },
      type: 'video',
      files: [videoFile],
    })
    expect(lesson.id).toBe(10)
  })

  it('enfileira todos os anexos do tipo "file"', async () => {
    lessonService.create.mockResolvedValue({ data: { id: 11, name: 'Aula' } })

    const { selectType, selectedFiles, lessonName, createLesson } = make()
    selectType('file')
    const files = [makeFile('a.pdf'), makeFile('b.pdf')]
    selectedFiles.value = files
    lessonName.value = 'Aula'

    await createLesson()

    expect(queueMock.enqueueLessonUpload).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'file', files }),
    )
  })

  it('aceita a resposta sem o wrapper `data`', async () => {
    lessonService.create.mockResolvedValue({ id: 12, name: 'Aula' })

    const { selectType, selectedFiles, lessonName, createLesson } = make()
    selectType('video')
    selectedFiles.value = [makeVideoFile()]
    lessonName.value = 'Aula'

    const lesson = await createLesson()
    expect(lesson.id).toBe(12)
  })

  it('não chama lessonService.update (video_path é setado pelo webhook)', async () => {
    lessonService.create.mockResolvedValue({ data: { id: 10 } })

    const { selectType, selectedFiles, lessonName, createLesson } = make()
    selectType('video')
    selectedFiles.value = [makeVideoFile()]
    lessonName.value = 'Aula'

    await createLesson()
    expect(lessonService.update).not.toHaveBeenCalled()
  })

  it('lança e não enfileira nada quando lessonService.create falha', async () => {
    lessonService.create.mockRejectedValue(new Error('server error'))

    const { selectType, selectedFiles, lessonName, createLesson } = make()
    selectType('video')
    selectedFiles.value = [makeVideoFile()]
    lessonName.value = 'Aula'

    await expect(createLesson()).rejects.toThrow('server error')
    expect(queueMock.enqueueLessonUpload).not.toHaveBeenCalled()
  })

  it('isCreating fica true durante o POST e false depois (sucesso e erro)', async () => {
    let resolveCreate
    lessonService.create.mockReturnValue(new Promise((res) => { resolveCreate = res }))

    const { selectType, selectedFiles, lessonName, isCreating, createLesson } = make()
    selectType('video')
    selectedFiles.value = [makeVideoFile()]
    lessonName.value = 'Aula'

    const pending = createLesson()
    expect(isCreating.value).toBe(true)
    resolveCreate({ data: { id: 1 } })
    await pending
    expect(isCreating.value).toBe(false)

    lessonService.create.mockRejectedValue(new Error('fail'))
    await createLesson().catch(() => {})
    expect(isCreating.value).toBe(false)
  })

  it('não expõe mais estado de envio (migrou para a fila global)', () => {
    const result = make()
    expect(result).not.toHaveProperty('isUploading')
    expect(result).not.toHaveProperty('uploadProgress')
    expect(result).not.toHaveProperty('cancelUpload')
  })
})

// ── reset ──────────────────────────────────────────────────────────────────
describe('useLessonCreateWizard — reset', () => {
  it('volta ao estado inicial completo', () => {
    const { step, lessonType, selectedFiles, lessonName, stepErrors, selectType, reset } = make()
    selectType('video')
    selectedFiles.value = [makeVideoFile()]
    lessonName.value = 'Aula Teste'
    stepErrors.value = ['algum erro']
    reset()
    expect(step.value).toBe(1)
    expect(lessonType.value).toBeNull()
    expect(selectedFiles.value).toEqual([])
    expect(lessonName.value).toBe('')
    expect(stepErrors.value).toEqual([])
  })
})

