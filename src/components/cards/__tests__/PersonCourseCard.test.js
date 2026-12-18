import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import PersonCourseCard from '@/components/cards/PersonCourseCard.vue'

const i18n = createI18n({
  legacy: false,
  locale: 'pt',
  messages: { pt: { person_profile: { free: 'Gratuito', lessons_count: '{count} aula | {count} aulas' } } },
})

const RouterLinkStub = { props: ['to'], template: '<a :data-to="JSON.stringify(to)"><slot /></a>' }

const mountCard = (course) =>
  mount(PersonCourseCard, { props: { course }, global: { plugins: [i18n], stubs: { RouterLink: RouterLinkStub } } })

describe('PersonCourseCard', () => {
  it('mostra nome, aulas e preço, e leva ao detalhe do curso', () => {
    const wrapper = mountCard({ id: 4, name: 'Vue Avançado', price: 199.9, lessons_count: 10 })

    expect(wrapper.text()).toContain('Vue Avançado')
    expect(wrapper.get('[data-testid="person-course-lessons"]').text()).toBe('10 aulas')
    expect(wrapper.get('[data-testid="person-course-price"]').text()).toContain('199,90')
    expect(JSON.parse(wrapper.get('a').attributes('data-to'))).toEqual({ name: 'course-details', params: { id: 4 } })
  })

  it('singular quando há uma aula', () => {
    const wrapper = mountCard({ id: 4, name: 'Curto', price: 5, lessons_count: 1 })

    expect(wrapper.get('[data-testid="person-course-lessons"]').text()).toBe('1 aula')
  })

  it('preço zero ou ausente mostra Gratuito', () => {
    expect(mountCard({ id: 1, name: 'A', price: 0, lessons_count: 2 }).get('[data-testid="person-course-price"]').text()).toBe('Gratuito')
    expect(mountCard({ id: 2, name: 'B', lessons_count: 2 }).get('[data-testid="person-course-price"]').text()).toBe('Gratuito')
  })

  it('sem lessons_count não mostra a contagem', () => {
    const wrapper = mountCard({ id: 3, name: 'C', price: 10 })

    expect(wrapper.find('[data-testid="person-course-lessons"]').exists()).toBe(false)
  })
})
