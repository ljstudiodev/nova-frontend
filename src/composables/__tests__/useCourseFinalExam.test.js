import { describe, it, expect, vi } from 'vitest'
import { ref } from 'vue'
import { useCourseFinalExam } from '@/composables/useCourseFinalExam'

const make = (course) => {
  const router = { push: vi.fn() }
  const route = { params: { id: '6' } }
  const courseRef = ref(course)
  return { ...useCourseFinalExam({ course: courseRef, router, route }), router, courseRef }
}

const exam = (over = {}) => ({ id: 5, name: 'Prova final', is_active: true, duration_minutes: 60, ...over })

describe('finalExam', () => {
  it('é a prova que vem no curso', () => {
    const { finalExam, hasFinalExam, canTakeFinalExam } = make({ id: 6, exam: exam() })
    expect(finalExam.value).toMatchObject({ id: 5, name: 'Prova final' })
    expect(hasFinalExam.value).toBe(true)
    expect(canTakeFinalExam.value).toBe(true)
  })

  it('curso sem prova (exam nulo) não tem prova final', () => {
    const { finalExam, hasFinalExam, canTakeFinalExam } = make({ id: 6, exam: null })
    expect(finalExam.value).toBeNull()
    expect(hasFinalExam.value).toBe(false)
    expect(canTakeFinalExam.value).toBe(false)
  })

  it('curso sem o campo exam (resposta antiga do backend) não tem prova final', () => {
    expect(make({ id: 6 }).finalExam.value).toBeNull()
  })

  it('curso ainda não carregado não tem prova final', () => {
    expect(make(null).finalExam.value).toBeNull()
  })

  it('prova explicitamente inativa nunca é oferecida', () => {
    expect(make({ id: 6, exam: exam({ is_active: false }) }).finalExam.value).toBeNull()
  })

  it('prova sem is_active informado é aceita (o backend já filtra as inativas)', () => {
    const { finalExam } = make({ id: 6, exam: { id: 5, name: 'P' } })
    expect(finalExam.value).toMatchObject({ id: 5 })
  })

  it('prova sem id é ignorada', () => {
    expect(make({ id: 6, exam: { name: 'sem id', is_active: true } }).finalExam.value).toBeNull()
  })

  it('acompanha o curso quando ele carrega depois', () => {
    const { finalExam, courseRef } = make(null)
    expect(finalExam.value).toBeNull()
    courseRef.value = { id: 6, exam: exam() }
    expect(finalExam.value.id).toBe(5)
  })
})

describe('goToFinalExam', () => {
  it('abre a prova final do curso com o examId na query', () => {
    const { goToFinalExam, router } = make({ id: 6, exam: exam() })
    goToFinalExam()
    expect(router.push).toHaveBeenCalledWith({
      name: 'exam',
      params: { courseId: '6' },
      query: { examId: 5 },
    })
  })

  it('sem prova não navega', () => {
    const { goToFinalExam, router } = make({ id: 6, exam: null })
    goToFinalExam()
    expect(router.push).not.toHaveBeenCalled()
  })
})
