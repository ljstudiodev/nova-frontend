import lessonService from '@/services/lesson.service'

/**
 * useNodesLessonsPreload — traz as aulas de cada módulo junto com a lista de módulos.
 *
 * A API de módulos não devolve as aulas nem a contagem delas; sem isso o contador e as aulas só
 * apareciam depois de abrir cada módulo. Aqui as aulas são buscadas em paralelo e anexadas a cada
 * módulo (`node.lessons`), que o `NodeCard` já usa como pré-carga.
 *
 * - Módulo que já traz `lessons` não pede de novo.
 * - Em recarga, quem já tinha as aulas carregadas (`knownNodes`) as mantém, sem requisição.
 * - Falha na lista de um módulo deixa só aquele vazio; as demais seguem normais.
 */
export function useNodesLessonsPreload() {
  /**
   * @param {Array<Object>} loadedNodes  módulos recém-carregados (são alterados: ganham `lessons`)
   * @param {Array<Object>} [knownNodes] módulos já em tela, de onde reaproveitar as aulas
   * @returns {Promise<Array<Object>>} os mesmos módulos, já com `lessons`
   */
  const attachLessons = async (loadedNodes, knownNodes = []) => {
    const known = new Map(knownNodes.map((node) => [node.id, node.lessons]))
    await Promise.all(
      loadedNodes.map(async (node) => {
        if (Array.isArray(node.lessons)) return
        if (Array.isArray(known.get(node.id))) {
          node.lessons = known.get(node.id)
          return
        }
        try {
          const response = await lessonService.listByNode(node.id)
          node.lessons = response?.data ?? response ?? []
        } catch {
          node.lessons = []
        }
      }),
    )
    return loadedNodes
  }

  return { attachLessons }
}
