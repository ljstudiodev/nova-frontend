import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import CourseInfoTab from '@/components/admin/CourseInfoTab.vue'

vi.mock('@/composables/useTenantColors', () => ({
  useTenantColors: vi.fn(() => ({ primaryColor: ref('#000000') })),
}))

const makeCourseData = (overrides = {}) => ({
  name: 'Curso Teste',
  training_id: '',
  price: 0,
  course_dependency_id: null,
  ...overrides,
})

const mountTab = (props = {}) =>
  mount(CourseInfoTab, {
    props: {
      courseData: makeCourseData(),
      trainingsList: [],
      coursesList: [],
      errors: {},
      ...props,
    },
  })

describe('CourseInfoTab — renderização inicial', () => {
  it('exibe o título "Informações Básicas"', () => {
    const w = mountTab()
    expect(w.find('h2').text()).toBe('Informações Básicas')
  })

  it('exibe o valor de courseData.name no input de nome', () => {
    const w = mountTab({ courseData: makeCourseData({ name: 'Meu Curso' }) })
    expect(w.find('#name').element.value).toBe('Meu Curso')
  })

  it('exibe o preço formatado em reais (máscara pt-BR) no input de preço', () => {
    const w = mountTab({ courseData: makeCourseData({ price: 99 }) })
    expect(w.find('#price').element.value).toBe('99,00')
  })

  it('preço zero começa com o campo vazio (placeholder)', () => {
    const w = mountTab({ courseData: makeCourseData({ price: 0 }) })
    expect(w.find('#price').element.value).toBe('')
  })

  it('exibe opção padrão "Selecione uma categoria" no select de categoria', () => {
    const w = mountTab()
    expect(w.find('#training option').text()).toBe('Selecione uma categoria')
  })

  it('exibe opção "Nenhum" como primeira opção no select de pré-requisito', () => {
    const w = mountTab()
    expect(w.find('#dependency option').text()).toBe('Nenhum')
  })

  it('renderiza as opções de categoria vindas de trainingsList', () => {
    const trainingsList = [
      { id: 1, name: 'Trilha A' },
      { id: 2, name: 'Trilha B' },
    ]
    const w = mountTab({ trainingsList })
    const options = w.findAll('#training option')
    expect(options).toHaveLength(3) // 1 padrão + 2 categorias
    expect(options[1].text()).toBe('Trilha A')
    expect(options[2].text()).toBe('Trilha B')
  })

  it('renderiza as opções de pré-requisito vindas de coursesList', () => {
    const coursesList = [
      { id: 10, name: 'Curso A' },
      { id: 20, name: 'Curso B' },
    ]
    const w = mountTab({ coursesList })
    const options = w.findAll('#dependency option')
    expect(options).toHaveLength(3) // 1 "Nenhum" + 2 cursos
    expect(options[1].text()).toBe('Curso A')
    expect(options[2].text()).toBe('Curso B')
  })

  it('exibe o prefixo "R$" antes do campo de preço', () => {
    const w = mountTab()
    expect(w.find('span.absolute').text()).toBe('R$')
  })

  it('exibe a dica "Digite 0 para curso gratuito"', () => {
    const w = mountTab()
    expect(w.text()).toContain('Digite 0 para curso gratuito')
  })

  it('exibe a dica "Curso necessário antes deste (opcional)"', () => {
    const w = mountTab()
    expect(w.text()).toContain('Curso necessário antes deste (opcional)')
  })

  it('não exibe nenhuma mensagem de erro quando errors está vazio', () => {
    const w = mountTab()
    expect(w.findAll('p.error-message')).toHaveLength(0)
  })

  it('select de categoria não exibe opções além da padrão quando trainingsList está vazio', () => {
    const w = mountTab({ trainingsList: [] })
    expect(w.findAll('#training option')).toHaveLength(1)
  })

  it('select de pré-requisito não exibe opções além de "Nenhum" quando coursesList está vazio', () => {
    const w = mountTab({ coursesList: [] })
    expect(w.findAll('#dependency option')).toHaveLength(1)
  })
})

describe('CourseInfoTab — v-model setters', () => {
  it('v-model atualiza courseData.name ao digitar no input de nome', async () => {
    const courseData = makeCourseData({ name: 'Antigo' })
    const w = mountTab({ courseData })
    await w.find('#name').setValue('Novo Nome')
    expect(courseData.name).toBe('Novo Nome')
  })

  it('v-model atualiza courseData.training_id ao selecionar categoria', async () => {
    const courseData = makeCourseData({ training_id: '' })
    const trainingsList = [{ id: 5, name: 'Trilha X' }]
    const w = mountTab({ courseData, trainingsList })
    await w.find('#training').setValue('5')
    expect(Number(courseData.training_id)).toBe(5)
  })

  it('digitar no preço emite update:courseData com o valor numérico (máscara em centavos)', async () => {
    const courseData = makeCourseData({ price: 0 })
    const w = mountTab({ courseData })
    await w.find('#price').setValue('5000') // 50,00 na máscara
    const emitted = w.emitted('update:courseData')
    expect(emitted.at(-1)[0]).toMatchObject({ price: 50 })
    expect(w.find('#price').element.value).toBe('50,00')
  })

  it('o preço digitado preserva os demais campos do curso', async () => {
    const w = mountTab({ courseData: makeCourseData({ name: 'Meu Curso' }) })
    await w.find('#price').setValue('1999')
    expect(w.emitted('update:courseData').at(-1)[0]).toMatchObject({ name: 'Meu Curso', price: 19.99 })
  })

  it('ao sair do campo com valor zero, o campo volta a ficar vazio', async () => {
    const w = mountTab({ courseData: makeCourseData({ price: 0 }) })
    await w.find('#price').setValue('0')
    await w.find('#price').trigger('blur')
    expect(w.find('#price').element.value).toBe('')
  })

  it('v-model atualiza courseData.course_dependency_id ao selecionar pré-requisito', async () => {
    const courseData = makeCourseData({ course_dependency_id: null })
    const coursesList = [{ id: 7, name: 'Curso Y' }]
    const w = mountTab({ courseData, coursesList })
    await w.find('#dependency').setValue('7')
    expect(Number(courseData.course_dependency_id)).toBe(7)
  })
})

describe('CourseInfoTab — exibição de erros', () => {
  it('exibe mensagem de erro do nome quando errors.name está definido', () => {
    const w = mountTab({ errors: { name: 'Nome obrigatório' } })
    expect(w.text()).toContain('Nome obrigatório')
  })

  it('não exibe mensagem de erro do nome quando errors.name não está definido', () => {
    const w = mountTab({ errors: {} })
    const errorPs = w.findAll('p.error-message')
    const hasNameError = errorPs.some((p) => p.text().includes('Nome'))
    expect(hasNameError).toBe(false)
  })

  it('exibe mensagem de erro da categoria quando errors.training_id está definido', () => {
    const w = mountTab({ errors: { training_id: 'Trilha obrigatória' } })
    expect(w.text()).toContain('Trilha obrigatória')
  })

  it('não exibe mensagem de erro da categoria quando errors.training_id não está definido', () => {
    const w = mountTab({ errors: {} })
    expect(w.findAll('p.error-message')).toHaveLength(0)
  })

  it('exibe mensagem de erro do preço quando errors.price está definido', () => {
    const w = mountTab({ errors: { price: 'Preço inválido' } })
    expect(w.text()).toContain('Preço inválido')
  })

  it('não exibe mensagem de erro do preço quando errors.price não está definido', () => {
    const w = mountTab({ errors: {} })
    expect(w.findAll('p.error-message')).toHaveLength(0)
  })

  it('exibe três mensagens de erro quando name, training_id e price têm erros', () => {
    const w = mountTab({
      errors: {
        name: 'Nome obrigatório',
        training_id: 'Trilha obrigatória',
        price: 'Preço inválido',
      },
    })
    expect(w.findAll('p.error-message')).toHaveLength(3)
  })
})

describe('CourseInfoTab — classes condicionais de erro', () => {
  it('aplica input-error no input de nome quando errors.name está definido', () => {
    const w = mountTab({ errors: { name: 'Erro' } })
    expect(w.find('#name').classes()).toContain('input-error')
  })

  it('não aplica input-error no input de nome quando não há erro de nome', () => {
    const w = mountTab({ errors: {} })
    expect(w.find('#name').classes()).not.toContain('input-error')
  })

  it('aplica input-error no select de categoria quando errors.training_id está definido', () => {
    const w = mountTab({ errors: { training_id: 'Erro' } })
    expect(w.find('#training').classes()).toContain('input-error')
  })

  it('não aplica input-error no select de categoria quando não há erro de categoria', () => {
    const w = mountTab({ errors: {} })
    expect(w.find('#training').classes()).not.toContain('input-error')
  })

  it('aplica input-error no input de preço quando errors.price está definido', () => {
    const w = mountTab({ errors: { price: 'Erro' } })
    expect(w.find('#price').classes()).toContain('input-error')
  })

  it('não aplica input-error no input de preço quando não há erro de preço', () => {
    const w = mountTab({ errors: {} })
    expect(w.find('#price').classes()).not.toContain('input-error')
  })
})
