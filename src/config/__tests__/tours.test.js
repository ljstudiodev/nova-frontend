import { describe, it, expect } from 'vitest'
import { TOURS } from '@/config/tours'
import pt from '@/i18n/pt.json'
import en from '@/i18n/en.json'
import es from '@/i18n/es.json'

const lookup = (messages, key) => key.split('.').reduce((node, part) => node?.[part], messages)

const steps = Object.entries(TOURS).flatMap(([group, list]) => list.map((step) => ({ group, step })))

describe('TOURS', () => {
  it('o roteiro de student existe e começa e termina com uma tela de texto', () => {
    const student = TOURS.student
    expect(student.length).toBeGreaterThan(2)
    expect(student[0].target).toBeNull()
    expect(student[student.length - 1].target).toBeNull()
  })

  it('os ids dos passos não se repetem dentro do roteiro', () => {
    for (const list of Object.values(TOURS)) {
      const ids = list.map((s) => s.id)
      expect(new Set(ids).size).toBe(ids.length)
    }
  })

  it('o roteiro de student cobre o que a home mostra', () => {
    const targets = TOURS.student.map((s) => s.target)
    for (const name of ['trails', 'my-courses', 'news', 'trainings', 'courses', 'current-courses', 'related-courses']) {
      expect(targets).toContain(`[data-tour="${name}"]`)
    }
  })

  it('os passos do menu do topo voltam o scroll ao início; os da home e as telas de texto não', () => {
    const scrollOf = (id) => TOURS.student.find((s) => s.id === id).scroll
    for (const id of ['trails', 'my_courses', 'news', 'trainings', 'courses']) expect(scrollOf(id), id).toBe('top')
    for (const id of ['welcome', 'current_courses', 'related_courses', 'done']) expect(scrollOf(id), id).toBeNull()
  })

  it.each(steps)('$group/$step.id: seletor bem formado', ({ step }) => {
    if (step.target) expect(step.target).toMatch(/^\[data-tour="[a-z-]+"\]$/)
  })

  it.each(steps)('$group/$step.id: título e descrição traduzidos em pt, en e es', ({ step }) => {
    for (const [lang, messages] of [['pt', pt], ['en', en], ['es', es]]) {
      expect(lookup(messages, step.titleKey), `${lang} ${step.titleKey}`).toEqual(expect.any(String))
      expect(lookup(messages, step.descriptionKey), `${lang} ${step.descriptionKey}`).toEqual(expect.any(String))
    }
  })
})
