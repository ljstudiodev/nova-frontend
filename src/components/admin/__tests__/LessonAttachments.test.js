import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { ref } from 'vue'
import { mount } from '@vue/test-utils'
import LessonAttachments from '@/components/admin/LessonAttachments.vue'

const h = vi.hoisted(() => ({ api: null, lessonIdArg: null }))

vi.mock('@/composables/useLessonAttachments', () => ({
  useLessonAttachments: vi.fn((lessonId) => {
    h.lessonIdArg = lessonId
    return h.api
  }),
}))

function makeApi(over = {}) {
  return {
    attachments: ref([]),
    isUploading: ref(false),
    uploadErrors: ref([]),
    setAttachments: vi.fn(),
    uploadAttachments: vi.fn().mockResolvedValue({ success: true }),
    deleteAttachment: vi.fn().mockResolvedValue(),
    getDisplayName: vi.fn((a) => a.name ?? a.file_path),
    ...over,
  }
}

const att = (path, extra = {}) => ({ file_path: path, name: path.toUpperCase(), ...extra })
const pdf = (name = 'a.pdf') => new File(['x'], name, { type: 'application/pdf' })

function mountComp(props = {}) {
  return mount(LessonAttachments, { props: { lessonId: 5, ...props } })
}

async function pick(w, files) {
  const input = w.find('input[type="file"]')
  Object.defineProperty(input.element, 'files', { value: files, configurable: true })
  await input.trigger('change')
}

const uploadButton = (w) => w.findAll('button').find((b) => /Envi(ar|ando)/.test(b.text()))
const removeButtons = (w) => w.findAll('li button')

beforeEach(() => {
  vi.clearAllMocks()
  h.api = makeApi()
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('LessonAttachments — lista', () => {
  it('sem anexos mostra o texto de vazio', () => {
    const w = mountComp()
    expect(w.text()).toContain('Nenhum anexo adicionado.')
    expect(w.find('ul').exists()).toBe(false)
  })

  it('com anexos mostra o nome de cada um e esconde o texto de vazio', () => {
    h.api = makeApi({ attachments: ref([att('a.pdf'), att('b.zip')]) })
    const w = mountComp()
    expect(w.text()).toContain('A.PDF')
    expect(w.text()).toContain('B.ZIP')
    expect(w.text()).not.toContain('Nenhum anexo adicionado.')
  })

  it('anexo em processamento fica esmaecido, avisa e não pode ser removido', () => {
    h.api = makeApi({ attachments: ref([att('a.pdf', { _pending: true })]) })
    const w = mountComp()
    const btn = removeButtons(w)[0]
    expect(w.text()).toContain('(processando…)')
    expect(w.find('li span.flex-1').classes()).toContain('italic')
    expect(btn.attributes('disabled')).toBeDefined()
    expect(btn.attributes('title')).toBe('Aguarde o processamento')
  })

  it('o botão de remover tem o nome do anexo no título', () => {
    h.api = makeApi({ attachments: ref([att('a.pdf')]) })
    expect(removeButtons(mountComp())[0].attributes('title')).toBe('Remover A.PDF')
  })

  it('entrega o id da aula ao composable de forma reativa', async () => {
    const w = mountComp({ lessonId: 5 })
    expect(h.lessonIdArg.value).toBe(5)
    await w.setProps({ lessonId: 8 })
    expect(h.lessonIdArg.value).toBe(8)
  })

  it('inicia a lista com os anexos que vieram do backend e a atualiza quando mudam', async () => {
    const first = [att('a.pdf')]
    const w = mountComp({ initialAttachments: first })
    expect(h.api.setAttachments).toHaveBeenCalledWith(first)

    const second = [att('b.pdf')]
    await w.setProps({ initialAttachments: second })
    expect(h.api.setAttachments).toHaveBeenLastCalledWith(second)
  })
})

describe('LessonAttachments — escolher e enviar', () => {
  it('sem arquivo escolhido mostra o convite e não mostra o botão Enviar', () => {
    const w = mountComp()
    expect(w.text()).toContain('Selecionar PDF ou ZIP')
    expect(uploadButton(w)).toBeUndefined()
  })

  it('o campo só aceita PDF e ZIP, e vários arquivos', () => {
    const input = mountComp().find('input[type="file"]')
    expect(input.attributes('accept')).toBe('.pdf,.zip')
    expect(input.attributes('multiple')).toBeDefined()
  })

  it('escolher arquivos mostra a contagem, libera o Enviar e limpa os erros antigos', async () => {
    h.api = makeApi({ uploadErrors: ref(['erro antigo']) })
    const w = mountComp()
    await pick(w, [pdf('a.pdf'), pdf('b.pdf')])

    expect(w.text()).toContain('2 arquivo(s) selecionado(s)')
    expect(uploadButton(w)).toBeTruthy()
    expect(h.api.uploadErrors.value).toEqual([])
  })

  it('enviar chama o composable com os arquivos, emite "upload-success" e limpa a seleção', async () => {
    const files = [pdf('a.pdf')]
    const w = mountComp()
    await pick(w, files)

    await uploadButton(w).trigger('click')
    await Promise.resolve()
    await w.vm.$nextTick()

    expect(h.api.uploadAttachments).toHaveBeenCalledWith(files)
    expect(w.emitted('upload-success')).toHaveLength(1)
    expect(w.text()).toContain('Selecionar PDF ou ZIP')
    expect(uploadButton(w)).toBeUndefined()
  })

  it('se o envio responder sem sucesso, mantém a seleção e não emite nada', async () => {
    h.api.uploadAttachments.mockResolvedValue({ success: false })
    const w = mountComp()
    await pick(w, [pdf()])

    await uploadButton(w).trigger('click')
    await w.vm.$nextTick()

    expect(w.emitted('upload-success')).toBeUndefined()
    expect(w.text()).toContain('1 arquivo(s) selecionado(s)')
  })

  it('se o envio lançar erro, emite "error" com os erros do composable', async () => {
    h.api.uploadAttachments.mockRejectedValue(new Error('rede'))
    const w = mountComp()
    await pick(w, [pdf()])
    h.api.uploadErrors.value = ['Arquivo grande demais'] // o composable preenche os erros durante o envio

    await uploadButton(w).trigger('click')
    await w.vm.$nextTick()

    expect(w.emitted('error')[0]).toEqual([['Arquivo grande demais']])
    expect(w.emitted('upload-success')).toBeUndefined()
  })

  it('mostra os erros de upload', () => {
    h.api = makeApi({ uploadErrors: ref(['Só PDF ou ZIP', 'Máximo 10 MB']) })
    const w = mountComp()
    expect(w.text()).toContain('Só PDF ou ZIP')
    expect(w.text()).toContain('Máximo 10 MB')
  })

  it('durante o envio mostra "Enviando…" e bloqueia o botão', async () => {
    h.api = makeApi({ isUploading: ref(true) })
    const w = mountComp()
    await pick(w, [pdf()])
    const btn = uploadButton(w)
    expect(btn.text()).toContain('Enviando…')
    expect(btn.attributes('disabled')).toBeDefined()
  })

  it('escolher e depois esvaziar a seleção esconde o Enviar', async () => {
    const w = mountComp()
    await pick(w, [pdf()])
    await pick(w, [])
    expect(uploadButton(w)).toBeUndefined()
  })
})

describe('LessonAttachments — remover', () => {
  beforeEach(() => {
    h.api = makeApi({ attachments: ref([att('a.pdf')]) })
  })

  it('pede confirmação com o nome do anexo', async () => {
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false)
    await removeButtons(mountComp())[0].trigger('click')
    expect(confirmSpy).toHaveBeenCalledWith('Remover "A.PDF"?')
  })

  it('se o usuário recusar, não remove nada', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    const w = mountComp()
    await removeButtons(w)[0].trigger('click')
    expect(h.api.deleteAttachment).not.toHaveBeenCalled()
    expect(w.emitted('delete-success')).toBeUndefined()
  })

  it('se confirmar, remove e emite "delete-success" com o anexo', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const w = mountComp()
    await removeButtons(w)[0].trigger('click')
    await w.vm.$nextTick()

    expect(h.api.deleteAttachment).toHaveBeenCalledWith(expect.objectContaining({ file_path: 'a.pdf' }))
    expect(w.emitted('delete-success')[0][0]).toMatchObject({ file_path: 'a.pdf' })
    expect(w.emitted('error')).toBeUndefined()
  })

  it('se a remoção falhar, emite "error" com a mensagem e libera o botão', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    h.api.deleteAttachment.mockRejectedValue(new Error('500'))
    const w = mountComp()
    await removeButtons(w)[0].trigger('click')
    await w.vm.$nextTick()
    await w.vm.$nextTick()

    expect(w.emitted('error')[0]).toEqual([['Erro ao remover o anexo. Tente novamente.']])
    expect(w.emitted('delete-success')).toBeUndefined()
    expect(removeButtons(w)[0].attributes('disabled')).toBeUndefined()
  })

  it('enquanto remove, mostra o spinner e bloqueia o botão do anexo', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    let finish
    h.api.deleteAttachment.mockReturnValue(new Promise((r) => { finish = r }))
    const w = mountComp()

    await removeButtons(w)[0].trigger('click')
    expect(removeButtons(w)[0].attributes('disabled')).toBeDefined()
    expect(removeButtons(w)[0].find('svg.animate-spin').exists()).toBe(true)

    finish()
    await w.vm.$nextTick()
    await w.vm.$nextTick()
    expect(removeButtons(w)[0].attributes('disabled')).toBeUndefined()
  })
})
