import { describe, it, expect, vi, beforeEach } from 'vitest'
import { useCourseStructure } from '../useCourseStructure'

vi.mock('@/services/node.service', () => ({
  default: { listByCourse: vi.fn() },
}))
vi.mock('@/services/lesson.service', () => ({
  default: { listByNode: vi.fn() },
}))
vi.mock('@/services/userProgress.service', () => ({
  default: { list: vi.fn() },
}))
vi.mock('@/services/exam.service', () => ({
  default: { listByNodes: vi.fn() },
}))
import nodeService from '@/services/node.service'
import lessonService from '@/services/lesson.service'
import userProgressService from '@/services/userProgress.service'
import examService from '@/services/exam.service'

beforeEach(() => {
  vi.clearAllMocks()
  examService.listByNodes.mockResolvedValue({ data: [] })
})

// ─── initial state ────────────────────────────────────────────────────────────

describe('useCourseStructure – initial state', () => {
  it('starts with empty nodes and no error', () => {
    const { nodes, nodesError, loadingNodes } = useCourseStructure()
    expect(nodes.value).toEqual([])
    expect(nodesError.value).toBeNull()
    expect(loadingNodes.value).toBe(false)
  })

  it('totalLessons is 0 with no nodes', () => {
    const { totalLessons } = useCourseStructure()
    expect(totalLessons.value).toBe(0)
  })
})

// ─── loadNodes ────────────────────────────────────────────────────────────────

describe('loadNodes', () => {
  it('populates nodes with lessons sorted by order', async () => {
    nodeService.listByCourse.mockResolvedValue({ data: [{ id: 1, order: 1 }, { id: 2, order: 2 }] })
    lessonService.listByNode
      .mockResolvedValueOnce({ data: [{ id: 10, order: 2, video_path: 'v.mp4' }, { id: 11, order: 1, video_path: 'v.mp4' }] })
      .mockResolvedValueOnce({ data: [{ id: 20, order: 1, video_path: 'v.mp4' }] })

    const { loadNodes, nodes, totalLessons } = useCourseStructure()
    await loadNodes(5)

    expect(nodes.value).toHaveLength(2)
    expect(nodes.value[0].lessons.map((l) => l.id)).toEqual([11, 10])
    expect(totalLessons.value).toBe(3)
  })

  it('esconde aulas sem vídeo e sem anexo (envio ainda não concluído)', async () => {
    nodeService.listByCourse.mockResolvedValue({ data: [{ id: 1, order: 1 }] })
    lessonService.listByNode.mockResolvedValue({
      data: [
        { id: 1, order: 1, video_path: 'v.mp4', attachments: [] },
        { id: 2, order: 2, video_path: null, attachments: [{ file_path: 'a.pdf' }] },
        { id: 3, order: 3, video_path: null, attachments: [] },
        { id: 4, order: 4 },
      ],
    })

    const { loadNodes, nodes, totalLessons } = useCourseStructure()
    await loadNodes(5)

    expect(nodes.value[0].lessons.map((l) => l.id)).toEqual([1, 2])
    expect(totalLessons.value).toBe(2)
  })

  it('sets nodesError on top-level failure', async () => {
    nodeService.listByCourse.mockRejectedValue(new Error())
    const { loadNodes, nodesError } = useCourseStructure()
    await loadNodes(5)
    expect(nodesError.value).toBeTruthy()
  })

  it('sets loadingNodes false after completion', async () => {
    nodeService.listByCourse.mockResolvedValue({ data: [] })
    const { loadNodes, loadingNodes } = useCourseStructure()
    await loadNodes(5)
    expect(loadingNodes.value).toBe(false)
  })

  it('gives empty lessons array when individual node fetch fails', async () => {
    nodeService.listByCourse.mockResolvedValue({ data: [{ id: 1, order: 1 }] })
    lessonService.listByNode.mockRejectedValue(new Error())
    const { loadNodes, nodes } = useCourseStructure()
    await loadNodes(5)
    expect(nodes.value[0].lessons).toEqual([])
  })
})

// ─── mergeUserProgress ────────────────────────────────────────────────────────

describe('mergeUserProgress', () => {
  it('does nothing when userId is falsy', async () => {
    const { mergeUserProgress } = useCourseStructure()
    await mergeUserProgress(null)
    expect(userProgressService.list).not.toHaveBeenCalled()
  })

  it('merges is_completed and progress_time onto lessons', async () => {
    nodeService.listByCourse.mockResolvedValue({ data: [{ id: 1, order: 1 }] })
    lessonService.listByNode.mockResolvedValue({ data: [{ id: 10, order: 1, video_path: 'v.mp4' }] })
    userProgressService.list.mockResolvedValue({
      data: [{ lesson: { id: 10 }, is_completed: true, progress_time: 300 }],
    })

    const { loadNodes, mergeUserProgress, nodes } = useCourseStructure()
    await loadNodes(5)
    await mergeUserProgress(42)

    expect(nodes.value[0].lessons[0].is_completed).toBe(true)
    expect(nodes.value[0].lessons[0].progress_time).toBe(300)
  })

  it('defaults to false/0 for lessons with no progress record', async () => {
    nodeService.listByCourse.mockResolvedValue({ data: [{ id: 1, order: 1 }] })
    lessonService.listByNode.mockResolvedValue({ data: [{ id: 10, order: 1, video_path: 'v.mp4' }] })
    userProgressService.list.mockResolvedValue({ data: [] })

    const { loadNodes, mergeUserProgress, nodes } = useCourseStructure()
    await loadNodes(5)
    await mergeUserProgress(42)

    expect(nodes.value[0].lessons[0].is_completed).toBe(false)
    expect(nodes.value[0].lessons[0].progress_time).toBe(0)
  })

  it('is silent on API failure', async () => {
    nodeService.listByCourse.mockResolvedValue({ data: [{ id: 1, order: 1 }] })
    lessonService.listByNode.mockResolvedValue({ data: [{ id: 10, order: 1, video_path: 'v.mp4' }] })
    userProgressService.list.mockRejectedValue(new Error())

    const { loadNodes, mergeUserProgress } = useCourseStructure()
    await loadNodes(5)
    await expect(mergeUserProgress(42)).resolves.toBeUndefined()
  })
})

// ─── calculateProgress ────────────────────────────────────────────────────────

describe('calculateProgress', () => {
  it('returns 0 with no lessons', () => {
    const { calculateProgress } = useCourseStructure()
    expect(calculateProgress()).toBe(0)
  })

  it('returns correct percentage', async () => {
    nodeService.listByCourse.mockResolvedValue({ data: [{ id: 1, order: 1 }] })
    lessonService.listByNode.mockResolvedValue({
      data: [
        { id: 1, order: 1, video_path: 'v.mp4', is_completed: true },
        { id: 2, order: 2, video_path: 'v.mp4', is_completed: false },
        { id: 3, order: 3, video_path: 'v.mp4', is_completed: false },
        { id: 4, order: 4, video_path: 'v.mp4', is_completed: true },
      ],
    })

    const { loadNodes, calculateProgress } = useCourseStructure()
    await loadNodes(5)
    expect(calculateProgress()).toBe(50)
  })
})

// ─── toggleNode / expandNode ──────────────────────────────────────────────────

describe('toggleNode / expandNode', () => {
  it('toggleNode adds then removes a nodeId', () => {
    const { toggleNode, expandedNodes } = useCourseStructure()
    toggleNode(1)
    expect(expandedNodes.value).toContain(1)
    toggleNode(1)
    expect(expandedNodes.value).not.toContain(1)
  })

  it('expandNode adds only once', () => {
    const { expandNode, expandedNodes } = useCourseStructure()
    expandNode(2)
    expandNode(2)
    expect(expandedNodes.value.filter((id) => id === 2)).toHaveLength(1)
  })
})

// ─── prova do módulo ──────────────────────────────────────────────

describe('loadNodes — prova do módulo', () => {
  const load = async (nodesData) => {
    nodeService.listByCourse.mockResolvedValue({ data: nodesData })
    lessonService.listByNode.mockResolvedValue({ data: [] })
    const structure = useCourseStructure()
    await structure.loadNodes(5)
    return structure
  }

  it('usa a prova que já vem em node.exam, sem consultar a listagem restrita (403 para o aluno)', async () => {
    const { nodes } = await load([{ id: 1, order: 1, exam: { id: 9, is_active: true } }])
    expect(nodes.value[0].exam).toEqual({ id: 9, is_active: true })
    expect(examService.listByNodes).not.toHaveBeenCalled()
  })

  it('node.exam nulo significa módulo sem prova e também não consulta a listagem', async () => {
    const { nodes } = await load([{ id: 1, order: 1, exam: null }])
    expect(nodes.value[0].exam).toBeNull()
    expect(examService.listByNodes).not.toHaveBeenCalled()
  })

  it('ignora prova inativa ou sem id', async () => {
    const { nodes } = await load([
      { id: 1, order: 1, exam: { id: 9, is_active: false } },
      { id: 2, order: 2, exam: { is_active: true } },
    ])
    expect(nodes.value.map((n) => n.exam)).toEqual([null, null])
  })

  it('só busca pela listagem os módulos cujo payload não traz a chave exam', async () => {
    examService.listByNodes.mockResolvedValue({ data: [{ id: 30, node: { id: 2 } }] })
    const { nodes } = await load([
      { id: 1, order: 1, exam: { id: 9 } },
      { id: 2, order: 2 },
    ])
    expect(examService.listByNodes).toHaveBeenCalledWith([2])
    expect(nodes.value[0].exam).toEqual({ id: 9 })
    expect(nodes.value[1].exam).toEqual({ id: 30, node: { id: 2 } })
  })

  it('se a listagem falhar, os módulos aparecem sem prova', async () => {
    examService.listByNodes.mockRejectedValue(new Error('403'))
    const { nodes } = await load([{ id: 1, order: 1 }])
    expect(nodes.value[0].exam).toBeNull()
  })

  it('com várias provas para o mesmo módulo, fica a primeira', async () => {
    examService.listByNodes.mockResolvedValue({
      data: [
        { id: 30, node: { id: 1 } },
        { id: 31, node: { id: 1 } },
        { id: 32 },
      ],
    })
    const { nodes } = await load([{ id: 1, order: 1 }])
    expect(nodes.value[0].exam.id).toBe(30)
  })
})

// ─── formatos de resposta e listas ausentes ───────────────────────────────────

describe('useCourseStructure — respostas sem o envelope data e listas ausentes', () => {
  it('loadNodes aceita módulos e aulas devolvidos direto como array', async () => {
    nodeService.listByCourse.mockResolvedValue([{ id: 1, order: 1 }])
    lessonService.listByNode.mockResolvedValue([{ id: 10, order: 1, video_path: 'v.mp4' }])
    const { loadNodes, nodes } = useCourseStructure()
    await loadNodes(5)
    expect(nodes.value[0].lessons.map((l) => l.id)).toEqual([10])
  })

  it('loadNodes trata resposta de aulas vazia como lista vazia', async () => {
    nodeService.listByCourse.mockResolvedValue({ data: [{ id: 1, order: 1 }] })
    lessonService.listByNode.mockResolvedValue(null)
    const { loadNodes, nodes } = useCourseStructure()
    await loadNodes(5)
    expect(nodes.value[0].lessons).toEqual([])
  })

  it('loadNodes aceita a lista de provas devolvida direto como array', async () => {
    nodeService.listByCourse.mockResolvedValue({ data: [{ id: 1, order: 1 }] })
    lessonService.listByNode.mockResolvedValue({ data: [] })
    examService.listByNodes.mockResolvedValue([{ id: 40, node: { id: 1 } }])
    const { loadNodes, nodes } = useCourseStructure()
    await loadNodes(5)
    expect(nodes.value[0].exam.id).toBe(40)
  })

  it('módulos e aulas sem order mantêm uma ordem estável', async () => {
    nodeService.listByCourse.mockResolvedValue({ data: [{ id: 1 }, { id: 2 }] })
    lessonService.listByNode.mockResolvedValue({ data: [{ id: 10, video_path: 'v' }, { id: 11, video_path: 'v' }] })
    const { loadNodes, nodes } = useCourseStructure()
    await loadNodes(5)
    expect(nodes.value.map((n) => n.id)).toEqual([1, 2])
    expect(nodes.value[0].lessons.map((l) => l.id)).toEqual([10, 11])
  })

  it('respostas vazias de aulas e de provas (valor falso) viram listas vazias', async () => {
    nodeService.listByCourse.mockResolvedValue({ data: [{ id: 1, order: 1 }] })
    lessonService.listByNode.mockResolvedValue(0)
    examService.listByNodes.mockResolvedValue(0)
    const { loadNodes, nodes } = useCourseStructure()
    await loadNodes(5)
    expect(nodes.value[0].lessons).toEqual([])
    expect(nodes.value[0].exam).toBeNull()
  })

  it('mergeUserProgress ignora módulos sem a lista de aulas e resposta sem data', async () => {
    const { nodes, mergeUserProgress } = useCourseStructure()
    nodes.value = [{ id: 1 }, { id: 2, lessons: [{ id: 7 }] }]
    userProgressService.list.mockResolvedValue(undefined)
    await mergeUserProgress(3)
    expect(nodes.value[0].lessons).toEqual([])
    expect(nodes.value[1].lessons[0]).toMatchObject({ id: 7, is_completed: false, progress_time: 0 })
  })

  it('mergeUserProgress não consulta a API quando não há aulas', async () => {
    const { nodes, mergeUserProgress } = useCourseStructure()
    nodes.value = [{ id: 1 }]
    await mergeUserProgress(3)
    expect(userProgressService.list).not.toHaveBeenCalled()
  })

  it('calculateProgress considera módulos sem a lista de aulas', () => {
    const { nodes, calculateProgress } = useCourseStructure()
    nodes.value = [{ id: 1 }, { id: 2, lessons: [{ id: 1, is_completed: true }, { id: 2 }] }]
    expect(calculateProgress()).toBe(50)
  })
})
