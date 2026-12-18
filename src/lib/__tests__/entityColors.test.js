import { describe, it, expect } from 'vitest'
import { getCourseEntityColors, getCourseEntityColor } from '@/lib/entityColors'

const withEntity = (entity, extra = {}) => ({ id: 1, training: { id: 2, entity }, ...extra })

describe('getCourseEntityColors', () => {
  it('lê as cores dominante e secundária de training.entity', () => {
    const course = withEntity({ dominant_color: '#aa0000', secondary_color: '#00aa00' })
    expect(getCourseEntityColors(course)).toEqual({ dominant: '#aa0000', secondary: '#00aa00' })
  })

  it('com a entidade presente, ignora o entity_color solto', () => {
    const course = withEntity({ dominant_color: null, secondary_color: null }, { entity_color: '#123456' })
    expect(getCourseEntityColors(course)).toEqual({ dominant: null, secondary: null })
    expect(getCourseEntityColors(withEntity({ dominant_color: '#aa0000' }, { entity_color: '#123456' })).dominant).toBe('#aa0000')
  })

  it('sem entidade no payload, usa o entity_color legado como dominante', () => {
    expect(getCourseEntityColors({ id: 1, training: { entity_id: 3 }, entity_color: '#123456' })).toEqual({
      dominant: '#123456',
      secondary: null,
    })
  })

  it('sem entidade e sem entity_color devolve nulos', () => {
    expect(getCourseEntityColors({ id: 1 })).toEqual({ dominant: null, secondary: null })
    expect(getCourseEntityColors(null)).toEqual({ dominant: null, secondary: null })
    expect(getCourseEntityColors(undefined)).toEqual({ dominant: null, secondary: null })
  })

  it('usa o fallback (cor do tenant) só quando a entidade não tem a cor', () => {
    const fallback = { dominant: '#111111', secondary: '#222222' }
    expect(getCourseEntityColors({ id: 1 }, fallback)).toEqual(fallback)
    expect(getCourseEntityColors(withEntity({ dominant_color: '#aa0000' }), fallback)).toEqual({
      dominant: '#aa0000',
      secondary: '#222222',
    })
  })
})

describe('getCourseEntityColor', () => {
  it('devolve só a cor dominante', () => {
    expect(getCourseEntityColor(withEntity({ dominant_color: '#aa0000', secondary_color: '#00aa00' }))).toBe('#aa0000')
  })

  it('aceita um fallback para a cor dominante', () => {
    expect(getCourseEntityColor({ id: 1 }, '#111111')).toBe('#111111')
    expect(getCourseEntityColor({ id: 1 })).toBeNull()
  })
})
