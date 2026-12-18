import { ref, computed } from 'vue'
import nodeService from '@/services/node.service'
import lessonService from '@/services/lesson.service'
import userProgressService from '@/services/userProgress.service'
import examService from '@/services/exam.service'

/**
 * Carrega e gerencia a estrutura de módulos + aulas de um curso,
 * com suporte opcional a merge de progresso do usuário.
 *
 * Padrão duplicado que existia em LessonDetails, MyCourseDetails e CourseDetails.
 *
 * Só entram aulas com conteúdo (vídeo ou anexo): quem ainda está sendo enviada pelo
 * professor não aparece para o aluno (nem nas contagens e no progresso).
 */
export function useCourseStructure() {
  const nodes = ref([])
  const loadingNodes = ref(false)
  const nodesError = ref(null)
  const expandedNodes = ref([])

  const totalLessons = computed(() =>
    nodes.value.reduce((total, node) => total + (node.lessons?.length || 0), 0),
  )

  const sortByOrder = (arr) => [...arr].sort((a, b) => (a.order || 0) - (b.order || 0))

  // Aula ainda sem conteúdo (upload em andamento ou não concluído) não aparece para o aluno.
  const hasContent = (lesson) => !!lesson.video_path || (lesson.attachments?.length ?? 0) > 0

  const usableExam = (exam) => (exam && exam.id != null && exam.is_active !== false ? exam : null)

  /**
   * Carrega nós + aulas de um curso, ordenados por `order`.
   */
  const loadNodes = async (courseId) => {
    loadingNodes.value = true
    nodesError.value = null

    try {
      const response = await nodeService.listByCourse(courseId)
      const nodesData = response.data || response

      const nodesWithLessons = await Promise.all(
        nodesData.map(async (node) => {
          try {
            const lessonsResponse = await lessonService.listByNode(node.id)
            const lessonsData = lessonsResponse.data || lessonsResponse || []
            return { ...node, lessons: sortByOrder(lessonsData.filter(hasContent)) }
          } catch {
            return { ...node, lessons: [] }
          }
        }),
      )

      // A prova do módulo já vem em `node.exam` (nodes/list). Só quando o backend não manda o campo é que
      // buscamos pela listagem (node_id[]=1&node_id[]=2...), que o aluno não pode acessar (403).
      const nodeIds = nodesWithLessons.filter((n) => !('exam' in n)).map((n) => n.id)
      let nodeExamsMap = new Map()
      if (nodeIds.length) {
        try {
          const examsResponse = await examService.listByNodes(nodeIds)
          const examsData = examsResponse.data || examsResponse || []
          examsData.forEach((ex) => {
            if (ex.node?.id && !nodeExamsMap.has(ex.node.id)) {
              nodeExamsMap.set(ex.node.id, ex)
            }
          })
        } catch {
          // falha silenciosa — nós ainda são exibidos sem prova associada
        }
      }

      nodes.value = sortByOrder(
        nodesWithLessons.map((node) => ({
          ...node,
          // Prova inativa não é oferecida (o aluno não consegue abri-la).
          exam: usableExam(node.exam ?? nodeExamsMap.get(node.id)),
        })),
      )
    } catch {
      nodesError.value = 'Erro ao carregar módulos do curso'
    } finally {
      loadingNodes.value = false
    }
  }

  /**
   * Mescla status de conclusão e tempo de progresso nas aulas já carregadas.
   * Deve ser chamado após loadNodes.
   */
  const mergeUserProgress = async (userId) => {
    if (!userId) return

    const allLessonIds = nodes.value.flatMap((n) => (n.lessons || []).map((l) => l.id))
    if (!allLessonIds.length) return

    try {
      const progressData = await userProgressService.list({
        user_id: userId,
        lesson_id: allLessonIds,
        perPage: 500,
      })

      const progressMap = new Map((progressData?.data ?? []).map((p) => [p.lesson?.id, p]))

      nodes.value = nodes.value.map((node) => ({
        ...node,
        lessons: (node.lessons || []).map((lesson) => {
          const progress = progressMap.get(lesson.id)
          return {
            ...lesson,
            is_completed: progress?.is_completed ?? false,
            progress_time: progress?.progress_time ?? 0,
          }
        }),
      }))
    } catch {
      // falha silenciosa — aulas ainda são exibidas sem status de conclusão
    }
  }

  /**
   * Calcula o percentual de conclusão com base nas aulas já carregadas em `nodes`.
   */
  const calculateProgress = () => {
    const total = totalLessons.value
    if (total === 0) return 0
    const completed = nodes.value.reduce((sum, node) => {
      return sum + (node.lessons?.filter((l) => l.is_completed).length || 0)
    }, 0)
    return Math.round((completed / total) * 100)
  }

  // ── gerenciamento de nós expandidos (sidebar de aulas) ─────────────────────

  const toggleNode = (nodeId) => {
    const index = expandedNodes.value.indexOf(nodeId)
    if (index > -1) {
      expandedNodes.value.splice(index, 1)
    } else {
      expandedNodes.value.push(nodeId)
    }
  }

  const expandNode = (nodeId) => {
    if (!expandedNodes.value.includes(nodeId)) {
      expandedNodes.value.push(nodeId)
    }
  }

  return {
    nodes,
    loadingNodes,
    nodesError,
    expandedNodes,
    totalLessons,
    loadNodes,
    mergeUserProgress,
    calculateProgress,
    toggleNode,
    expandNode,
  }
}
