import { describe, it, expect } from 'vitest'
import { computePopoverPosition } from '@/lib/tourPosition'

const viewport = { width: 1000, height: 800 }
const popover = { width: 300, height: 200 }

describe('computePopoverPosition', () => {
  it('sem elemento, centraliza o balão na janela', () => {
    expect(computePopoverPosition({ rect: null, popover, viewport })).toEqual({
      top: 300,
      left: 350,
      side: 'center',
    })
  })

  it('coloca o balão abaixo do elemento, centralizado nele', () => {
    const rect = { top: 100, left: 400, width: 100, height: 40 }
    expect(computePopoverPosition({ rect, popover, viewport })).toEqual({
      top: 154,
      left: 300,
      side: 'bottom',
    })
  })

  it('vira para cima quando não cabe embaixo', () => {
    const rect = { top: 650, left: 400, width: 100, height: 40 }
    const result = computePopoverPosition({ rect, popover, viewport })
    expect(result.side).toBe('top')
    expect(result.top).toBe(436)
  })

  it('respeita o lado preferido "top" quando cabe', () => {
    const rect = { top: 400, left: 400, width: 100, height: 40 }
    const result = computePopoverPosition({ rect, popover, viewport, placement: 'top' })
    expect(result.side).toBe('top')
    expect(result.top).toBe(186)
  })

  it('preferido "top" sem espaço acima volta para baixo', () => {
    const rect = { top: 50, left: 400, width: 100, height: 40 }
    expect(computePopoverPosition({ rect, popover, viewport, placement: 'top' }).side).toBe('bottom')
  })

  it('não deixa o balão sair pela esquerda nem pela direita', () => {
    const left = computePopoverPosition({
      rect: { top: 100, left: 0, width: 20, height: 20 },
      popover,
      viewport,
    })
    const right = computePopoverPosition({
      rect: { top: 100, left: 980, width: 20, height: 20 },
      popover,
      viewport,
    })
    expect(left.left).toBe(12)
    expect(right.left).toBe(1000 - 300 - 12)
  })

  it('se não couber acima nem abaixo, encosta no fim da janela', () => {
    const rect = { top: 50, left: 400, width: 100, height: 700 }
    const result = computePopoverPosition({ rect, popover, viewport })
    expect(result.top).toBe(800 - 200 - 12)
  })
})
