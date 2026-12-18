import { useNodesLessonsPreload } from '@/composables/useNodesLessonsPreload'
import lessonService from '@/services/lesson.service'

vi.mock('@/services/lesson.service', () => ({
  default: { listByNode: vi.fn() },
}))

beforeEach(() => vi.clearAllMocks())

describe('useNodesLessonsPreload — attachLessons', () => {
  it('busca as aulas de cada módulo e as anexa', async () => {
    lessonService.listByNode.mockImplementation(async (id) => ({
      data: id === 1 ? [{ id: 10 }, { id: 11 }] : [],
    }))
    const { attachLessons } = useNodesLessonsPreload()
    const result = await attachLessons([{ id: 1 }, { id: 2 }])
    expect(lessonService.listByNode).toHaveBeenCalledWith(1)
    expect(lessonService.listByNode).toHaveBeenCalledWith(2)
    expect(result[0].lessons).toHaveLength(2)
    expect(result[1].lessons).toEqual([])
  })

  it('devolve os mesmos objetos recebidos', async () => {
    lessonService.listByNode.mockResolvedValue({ data: [] })
    const nodes = [{ id: 1 }]
    const { attachLessons } = useNodesLessonsPreload()
    expect(await attachLessons(nodes)).toBe(nodes)
  })

  it('aceita a resposta sem o envelope { data }', async () => {
    lessonService.listByNode.mockResolvedValue([{ id: 10 }])
    const { attachLessons } = useNodesLessonsPreload()
    const [node] = await attachLessons([{ id: 1 }])
    expect(node.lessons).toEqual([{ id: 10 }])
  })

  it('resposta vazia vira lista vazia', async () => {
    lessonService.listByNode.mockResolvedValue(undefined)
    const { attachLessons } = useNodesLessonsPreload()
    const [node] = await attachLessons([{ id: 1 }])
    expect(node.lessons).toEqual([])
  })

  it('falha numa lista deixa só aquele módulo vazio', async () => {
    lessonService.listByNode.mockImplementation(async (id) => {
      if (id === 1) throw new Error('falhou')
      return { data: [{ id: 20 }] }
    })
    const { attachLessons } = useNodesLessonsPreload()
    const result = await attachLessons([{ id: 1 }, { id: 2 }])
    expect(result[0].lessons).toEqual([])
    expect(result[1].lessons).toEqual([{ id: 20 }])
  })

  it('módulo que já traz as aulas não pede de novo', async () => {
    const { attachLessons } = useNodesLessonsPreload()
    const [node] = await attachLessons([{ id: 1, lessons: [{ id: 9 }] }])
    expect(lessonService.listByNode).not.toHaveBeenCalled()
    expect(node.lessons).toEqual([{ id: 9 }])
  })

  it('módulo que traz lista vazia também não pede de novo', async () => {
    const { attachLessons } = useNodesLessonsPreload()
    await attachLessons([{ id: 1, lessons: [] }])
    expect(lessonService.listByNode).not.toHaveBeenCalled()
  })

  it('reaproveita as aulas dos módulos já em tela', async () => {
    const { attachLessons } = useNodesLessonsPreload()
    const [node] = await attachLessons([{ id: 1 }], [{ id: 1, lessons: [{ id: 5 }] }])
    expect(lessonService.listByNode).not.toHaveBeenCalled()
    expect(node.lessons).toEqual([{ id: 5 }])
  })

  it('módulo novo busca só as dele', async () => {
    lessonService.listByNode.mockResolvedValue({ data: [] })
    const { attachLessons } = useNodesLessonsPreload()
    await attachLessons([{ id: 1 }, { id: 2 }], [{ id: 1, lessons: [{ id: 5 }] }])
    expect(lessonService.listByNode).toHaveBeenCalledTimes(1)
    expect(lessonService.listByNode).toHaveBeenCalledWith(2)
  })

  it('módulo conhecido sem aulas carregadas é buscado', async () => {
    lessonService.listByNode.mockResolvedValue({ data: [{ id: 7 }] })
    const { attachLessons } = useNodesLessonsPreload()
    const [node] = await attachLessons([{ id: 1 }], [{ id: 1 }])
    expect(lessonService.listByNode).toHaveBeenCalledWith(1)
    expect(node.lessons).toEqual([{ id: 7 }])
  })

  it('lista vazia de módulos não faz requisição', async () => {
    const { attachLessons } = useNodesLessonsPreload()
    expect(await attachLessons([])).toEqual([])
    expect(lessonService.listByNode).not.toHaveBeenCalled()
  })
})
