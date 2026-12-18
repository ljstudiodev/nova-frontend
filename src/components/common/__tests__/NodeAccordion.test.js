import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import NodeAccordion from '@/components/common/NodeAccordion.vue'

const push = vi.fn()
vi.mock('vue-router', () => ({ useRouter: () => ({ push }) }))
vi.mock('@/services/azureBlob.service', () => ({
  default: { requestReadSasToken: vi.fn() },
}))
import azureBlobService from '@/services/azureBlob.service'

const makeLesson = (overrides = {}) => ({
  id: 1,
  name: 'Introdução',
  order: 1,
  video_path: '/blobs/lessons/1/video.mp4',
  thumbnail_path: null,
  is_completed: false,
  ...overrides,
})

const mountAccordion = (lessons = [makeLesson()], props = {}) =>
  mount(NodeAccordion, {
    props: { node: { id: 5, name: 'Módulo 1', lessons }, index: 0, courseId: 2, ...props },
  })

const row = (wrapper, i = 0) => wrapper.findAll('button.group')[i]
const thumb = (wrapper, i = 0) => row(wrapper, i).find('[data-testid="lesson-thumbnail"]')

beforeEach(() => {
  vi.clearAllMocks()
  localStorage.setItem('auth_token', 'token')
})
afterEach(() => localStorage.removeItem('auth_token'))

describe('NodeAccordion — cabeçalho do módulo', () => {
  it('mostra o nome e a contagem de aulas', () => {
    expect(mountAccordion().text()).toContain('Módulo 1')
    expect(mountAccordion().text()).toContain('1 aula')
    expect(mountAccordion([makeLesson(), makeLesson({ id: 2 })]).text()).toContain('2 aulas')
    expect(mountAccordion([]).text()).toContain('Sem aulas')
  })
})

describe('NodeAccordion — miniatura da aula', () => {
  it('sem thumbnail, mantém o ícone de play', () => {
    const w = mountAccordion()
    expect(thumb(w).exists()).toBe(false)
    expect(row(w).find('svg path[d^="M14.752"]').exists()).toBe(true) // play
  })

  it('com thumbnail, mostra a miniatura no lugar do ícone de play', () => {
    const w = mountAccordion([makeLesson({ thumbnail_path: 'https://cdn.example.com/capa.png' })])

    expect(thumb(w).exists()).toBe(true)
    expect(thumb(w).find('img').attributes('src')).toBe('https://cdn.example.com/capa.png')
    expect(thumb(w).find('img').attributes('alt')).toBe('Introdução')
    // o play avulso (círculo da esquerda) saiu: o que sobra é o play desenhado sobre a miniatura
    expect(row(w).findAll('svg path[d^="M14.752"]')).toHaveLength(0)
    expect(thumb(w).find('[data-testid="lesson-thumbnail-play"]').exists()).toBe(true)
  })

  it('aula só com anexo (sem vídeo) e com thumbnail também mostra a miniatura', () => {
    const w = mountAccordion([makeLesson({ video_path: null, thumbnail_path: 'https://cdn.example.com/capa.png' })])
    expect(thumb(w).exists()).toBe(true)
  })

  it('aula em vídeo mostra o play pequeno e claro (o mesmo da home) sobre a miniatura', () => {
    const w = mountAccordion([makeLesson({ thumbnail_path: 'https://cdn.example.com/capa.png' })])
    const play = thumb(w).find('[data-testid="lesson-thumbnail-play"]')
    expect(play.exists()).toBe(true)
    expect(play.element.tagName.toLowerCase()).toBe('svg')
    expect(play.classes()).toContain('text-zinc-200')
    expect(play.attributes('width')).toBe('24')
    expect(thumb(w).find('[data-testid="lesson-thumbnail-document"]').exists()).toBe(false)
  })

  it('o ícone só aparece ao passar o mouse (ou focar) na aula: escondido por padrão, visível no hover do card', () => {
    const w = mountAccordion([makeLesson({ thumbnail_path: 'https://cdn.example.com/capa.png' })])
    const overlay = thumb(w).find('[data-testid="lesson-thumbnail-overlay"]')
    expect(overlay.classes()).toEqual(
      expect.arrayContaining(['opacity-0', 'group-hover:opacity-100', 'group-focus-visible:opacity-100']),
    )
    expect(row(w).classes()).toContain('group') // o hover é o da linha inteira da aula
  })

  it('o ícone de documento (só anexo) também só aparece no hover', () => {
    const w = mountAccordion([makeLesson({ video_path: null, thumbnail_path: 'https://cdn.example.com/capa.png' })])
    expect(thumb(w).find('[data-testid="lesson-thumbnail-overlay"]').classes()).toContain('group-hover:opacity-100')
  })

  it('o ícone sobre a miniatura não captura o clique (a linha inteira continua clicável)', () => {
    const w = mountAccordion([makeLesson({ thumbnail_path: 'https://cdn.example.com/capa.png' })])
    expect(thumb(w).find('.pointer-events-none').exists()).toBe(true)
  })

  it('aula só com anexo mostra o ícone de documento sobre a miniatura, e não o de play', () => {
    const w = mountAccordion([makeLesson({ video_path: null, thumbnail_path: 'https://cdn.example.com/capa.png' })])
    expect(thumb(w).find('[data-testid="lesson-thumbnail-document"]').exists()).toBe(true)
    expect(thumb(w).find('[data-testid="lesson-thumbnail-play"]').exists()).toBe(false)
  })

  it('aula sem thumbnail não tem ícone sobreposto', () => {
    const w = mountAccordion()
    expect(row(w).find('[data-testid="lesson-thumbnail-play"]').exists()).toBe(false)
  })

  it('aula só com anexo e sem thumbnail mantém o ícone de documento', () => {
    const w = mountAccordion([makeLesson({ video_path: null })])
    expect(thumb(w).exists()).toBe(false)
    expect(row(w).find('svg path[d^="M9 12h6"]').exists()).toBe(true)
  })

  it('aula concluída com thumbnail mostra a miniatura com o selo de concluída', () => {
    const w = mountAccordion([makeLesson({ thumbnail_path: 'https://cdn.example.com/capa.png', is_completed: true })])
    expect(thumb(w).find('[data-testid="lesson-completed-badge"]').exists()).toBe(true)
  })

  it('aula não concluída com thumbnail não mostra o selo', () => {
    const w = mountAccordion([makeLesson({ thumbnail_path: 'https://cdn.example.com/capa.png' })])
    expect(thumb(w).find('[data-testid="lesson-completed-badge"]').exists()).toBe(false)
  })

  it('aula concluída sem thumbnail mantém o círculo verde com o check', () => {
    const w = mountAccordion([makeLesson({ is_completed: true })])
    expect(thumb(w).exists()).toBe(false)
    expect(row(w).find('.bg-green-500').exists()).toBe(true)
  })

  it('cada aula usa a sua thumbnail', () => {
    const w = mountAccordion([
      makeLesson({ id: 1, thumbnail_path: 'https://cdn.example.com/a.png' }),
      makeLesson({ id: 2, name: 'Segunda' }),
      makeLesson({ id: 3, name: 'Terceira', thumbnail_path: 'https://cdn.example.com/c.png' }),
    ])
    expect(thumb(w, 0).find('img').attributes('src')).toBe('https://cdn.example.com/a.png')
    expect(thumb(w, 1).exists()).toBe(false)
    expect(thumb(w, 2).find('img').attributes('src')).toBe('https://cdn.example.com/c.png')
  })

  it('se a miniatura não carregar, volta ao ícone só daquela aula', async () => {
    const w = mountAccordion([
      makeLesson({ id: 1, thumbnail_path: 'https://cdn.example.com/quebrada.png' }),
      makeLesson({ id: 2, thumbnail_path: 'https://cdn.example.com/ok.png' }),
    ])
    await thumb(w, 0).find('img').trigger('error')

    expect(thumb(w, 0).exists()).toBe(false)
    expect(row(w, 0).find('svg path[d^="M14.752"]').exists()).toBe(true)
    expect(row(w, 0).find('[data-testid="lesson-thumbnail-play"]').exists()).toBe(false)
    expect(thumb(w, 1).exists()).toBe(true)
  })

  it('thumbnail ainda no formato antigo do Azure: pede a URL de leitura e exibe', async () => {
    azureBlobService.requestReadSasToken.mockResolvedValue({
      responseUrl: 'https://acc.blob.core.windows.net/nova/lessons/31/thumbnail.png?sig=x',
      expiresAt: '2999-01-01T00:00:00Z',
    })
    const w = mountAccordion([
      makeLesson({
        id: 31,
        thumbnail_path: '/blobServices/default/containers/nova/blobs/lessons/31/thumbnail_2026-01-01-10-00-00.png',
      }),
    ])
    await flushPromises()

    expect(azureBlobService.requestReadSasToken).toHaveBeenCalledWith({
      origin: 'lessons',
      origin_id: 31,
      input_alias: 'thumbnail',
    })
    expect(thumb(w).find('img').attributes('src')).toContain('lessons/31/thumbnail.png?sig=x')
  })
})

describe('NodeAccordion — clique na aula', () => {
  it('emite lesson-click e vai para a página da aula', async () => {
    const lesson = makeLesson({ id: 9, thumbnail_path: 'https://cdn.example.com/capa.png' })
    const w = mountAccordion([lesson])
    await row(w).trigger('click')

    expect(w.emitted('lesson-click')[0]).toEqual([lesson])
    expect(push).toHaveBeenCalledWith({ name: 'lesson-details', params: { courseId: 2, lessonId: 9 } })
  })

  it('sem courseId só emite o evento', async () => {
    const w = mountAccordion([makeLesson()], { courseId: undefined })
    await row(w).trigger('click')
    expect(w.emitted('lesson-click')).toHaveLength(1)
    expect(push).not.toHaveBeenCalled()
  })
})

describe('NodeAccordion — teste de conhecimento do módulo', () => {
  const withExam = (exam = { id: 3 }, lessons = [makeLesson()]) =>
    mount(NodeAccordion, { props: { node: { id: 5, name: 'Módulo 1', lessons, exam }, index: 0, courseId: 2 } })
  const examRow = (w) => w.find('[data-testid="node-exam"]')

  it('sem prova no módulo, não mostra a linha do teste', () => {
    expect(mountAccordion().find('[data-testid="node-exam"]').exists()).toBe(false)
  })

  it('com prova, mostra uma linha simples: só o título "Teste de conhecimento"', () => {
    const w = withExam()
    expect(examRow(w).exists()).toBe(true)
    expect(examRow(w).text()).toBe('Teste de conhecimento')
  })

  it('não usa emoji nem texto de apoio (nome do módulo, descrição)', () => {
    const text = examRow(withExam()).text()
    expect([...text].every((char) => char.codePointAt(0) < 0x2600)).toBe(true) // nenhum emoji ou pictograma
    expect(text).not.toContain('Módulo 1')
    expect(text).not.toContain('Avalie')
  })

  it('segue o visual neutro das aulas, sem o bloco azul', () => {
    const html = examRow(withExam()).html()
    expect(html).not.toMatch(/blue-/)
    expect(examRow(withExam()).classes()).toEqual(expect.arrayContaining(['group', 'p-4']))
  })

  it('clicar emite exam-click com o módulo', async () => {
    const w = withExam()
    await examRow(w).trigger('click')
    expect(w.emitted('exam-click')).toHaveLength(1)
    expect(w.emitted('exam-click')[0][0]).toMatchObject({ id: 5, exam: { id: 3 } })
  })

  it('o teste aparece depois das aulas, como a última linha do módulo', () => {
    const w = withExam({ id: 3 }, [makeLesson({ id: 1 }), makeLesson({ id: 2, name: 'Segunda' })])
    const rows = w.findAll('button.group')
    expect(rows).toHaveLength(3)
    expect(rows[2].attributes('data-testid')).toBe('node-exam')
  })

  it('módulo sem aulas e sem prova mostra a mensagem de vazio', () => {
    expect(mountAccordion([]).text()).toContain('Nenhuma aula cadastrada')
  })
})

describe('NodeAccordion — progresso que chega depois', () => {
  const node = (lessons, extra = {}) => ({ id: 5, name: 'Módulo 1', lessons, ...extra })

  it('aulas que passam a concluídas depois de montar o accordion aparecem marcadas', async () => {
    const w = mountAccordion([makeLesson({ id: 1 }), makeLesson({ id: 2, name: 'Segunda' })])
    expect(w.text()).not.toContain('Completo')
    expect(row(w).find('.bg-green-500').exists()).toBe(false)

    // o progresso do aluno chega depois: o pai recria a lista com is_completed
    await w.setProps({ node: node([makeLesson({ id: 1, is_completed: true }), makeLesson({ id: 2, name: 'Segunda', is_completed: true })]) })

    expect(row(w, 0).find('.bg-green-500').exists()).toBe(true)
    expect(row(w, 1).find('.bg-green-500').exists()).toBe(true)
  })

  it('o módulo vira "Completo" quando todas as aulas ficam concluídas', async () => {
    const w = mountAccordion([makeLesson({ id: 1 }), makeLesson({ id: 2 })])
    await w.setProps({ node: node([makeLesson({ id: 1, is_completed: true }), makeLesson({ id: 2, is_completed: true })]) })
    expect(w.text()).toContain('Completo')
  })

  it('com só parte das aulas concluídas o módulo não é "Completo"', () => {
    const w = mountAccordion([makeLesson({ id: 1, is_completed: true }), makeLesson({ id: 2 })])
    expect(w.text()).not.toContain('Completo')
  })

  it('o módulo marcado como concluído pelo backend é "Completo" mesmo sem aulas concluídas na lista', () => {
    const w = mount(NodeAccordion, { props: { node: node([makeLesson()], { is_completed: true }), index: 0, courseId: 2 } })
    expect(w.text()).toContain('Completo')
  })

  it('módulo sem aulas nunca é "Completo"', () => {
    expect(mountAccordion([]).text()).not.toContain('Completo')
  })

  it('a contagem de aulas acompanha a lista nova', async () => {
    const w = mountAccordion([makeLesson({ id: 1 })])
    await w.setProps({ node: node([makeLesson({ id: 1 }), makeLesson({ id: 2 }), makeLesson({ id: 3 })]) })
    expect(w.findAll('button.group')).toHaveLength(3)
  })
})

describe('NodeAccordion — modo mostruário (readonly)', () => {
  const exam = { id: 9, name: 'Prova' }
  const mountReadonly = () =>
    mount(NodeAccordion, {
      props: {
        node: { id: 5, name: 'Módulo 1', lessons: [makeLesson(), makeLesson({ id: 2, name: 'Segunda' })], exam },
        index: 0,
        courseId: 2,
        readonly: true,
      },
    })

  it('mostra aulas e prova, mas como texto: sem botão, sem seta', () => {
    const w = mountReadonly()
    const lessons = w.findAll('[data-testid="node-lesson"]')
    expect(lessons).toHaveLength(2)
    expect(lessons[0].element.tagName).toBe('DIV')
    expect(lessons[0].text()).toContain('Introdução')
    expect(w.get('[data-testid="node-exam"]').element.tagName).toBe('DIV')
    expect(w.find('[data-testid="lesson-chevron"]').exists()).toBe(false)
    expect(w.find('[data-testid="exam-chevron"]').exists()).toBe(false)
  })

  it('clicar na aula ou na prova não navega nem emite', async () => {
    push.mockClear()
    const w = mountReadonly()
    await w.findAll('[data-testid="node-lesson"]')[0].trigger('click')
    await w.get('[data-testid="node-exam"]').trigger('click')
    expect(push).not.toHaveBeenCalled()
    expect(w.emitted('lesson-click')).toBeUndefined()
    expect(w.emitted('exam-click')).toBeUndefined()
  })

  it('o cabeçalho do módulo continua abrindo e fechando', async () => {
    const w = mountReadonly()
    await w.get('button').trigger('click')
    expect(w.get('[data-testid="node-lesson"]').isVisible()).toBe(true)
  })
})
