import { describe, it, expect } from 'vitest'
import { useMediaRemoval } from '../useMediaRemoval'

const make = () => useMediaRemoval({ logo: 'remove_logo', icon: 'remove_icon' })

describe('useMediaRemoval', () => {
  it('começa sem nada removido', () => {
    const m = make()
    expect(m.payload()).toEqual({})
    expect(m.isRemoved('logo')).toBe(false)
  })

  it('markRemoved gera a flag do backend do campo', () => {
    const m = make()
    m.markRemoved('icon')
    expect(m.isRemoved('icon')).toBe(true)
    expect(m.payload()).toEqual({ remove_icon: true })
  })

  it('vários campos geram várias flags', () => {
    const m = make()
    m.markRemoved('logo')
    m.markRemoved('icon')
    expect(m.payload()).toEqual({ remove_logo: true, remove_icon: true })
  })

  it('unmarkRemoved cancela a remoção (arquivo novo escolhido)', () => {
    const m = make()
    m.markRemoved('logo')
    m.unmarkRemoved('logo')
    expect(m.payload()).toEqual({})
  })

  it('arquivo novo no mesmo campo vence a remoção', () => {
    const m = make()
    m.markRemoved('logo')
    m.markRemoved('icon')
    expect(m.payload({ logo: true })).toEqual({ remove_icon: true })
  })

  it('ignora campos desconhecidos', () => {
    const m = make()
    m.markRemoved('banner')
    m.unmarkRemoved('banner')
    expect(m.payload()).toEqual({})
  })

  it('desmarcar um campo não marcado não faz nada', () => {
    const m = make()
    m.unmarkRemoved('logo')
    expect(m.removed.value).toEqual({})
  })

  it('reset limpa tudo', () => {
    const m = make()
    m.markRemoved('logo')
    m.reset()
    expect(m.payload()).toEqual({})
  })
})
