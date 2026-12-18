import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import CatalogCourseRowSkeleton from '@/components/cards/CatalogCourseRowSkeleton.vue'

describe('CatalogCourseRowSkeleton', () => {
  it('desenha 5 linhas por padrão', () => {
    expect(mount(CatalogCourseRowSkeleton).findAll('[data-testid="row-skeleton-item"]')).toHaveLength(5)
  })

  it('aceita outra quantidade de linhas', () => {
    const w = mount(CatalogCourseRowSkeleton, { props: { count: 2 } })
    expect(w.findAll('[data-testid="row-skeleton-item"]')).toHaveLength(2)
  })

  it('fica escondido de leitores de tela', () => {
    expect(mount(CatalogCourseRowSkeleton).get('[data-testid="row-skeleton"]').attributes('aria-hidden')).toBe('true')
  })
})
