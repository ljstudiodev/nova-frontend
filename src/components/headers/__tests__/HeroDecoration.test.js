import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import HeroDecoration from '@/components/headers/HeroDecoration.vue'

const icons = (w) => w.findAll('[data-testid="hero-decoration-icon"]')
const geometry = (w) =>
  icons(w).map((i) => ({
    x: Number(i.attributes('data-x')),
    y: Number(i.attributes('data-y')),
    size: Number(i.attributes('data-size')),
  }))

describe('HeroDecoration', () => {
  it('é só decoração: escondida de leitores de tela e sem receber clique', () => {
    const root = mount(HeroDecoration, { props: { icons: true } }).get('[data-testid="hero-decoration"]')
    expect(root.attributes('aria-hidden')).toBe('true')
    expect(root.classes()).toContain('hero-decoration')
  })

  it('por padrão não desenha ícones, só malha e formas', () => {
    const w = mount(HeroDecoration)
    expect(icons(w)).toHaveLength(0)
    expect(w.find('[data-testid="hero-decoration-mesh"]').exists()).toBe(true)
  })

  it('tem a malha de cores e os círculos por baixo', () => {
    const w = mount(HeroDecoration)
    expect(w.find('[data-testid="hero-decoration-mesh"]').exists()).toBe(true)
    expect(w.findAll('[data-testid="hero-decoration-shapes"] circle')).toHaveLength(4)
  })

  it('desenha muitos ícones, com vários desenhos diferentes', () => {
    const w = mount(HeroDecoration, { props: { icons: true } })
    expect(icons(w).length).toBeGreaterThanOrEqual(120)
    const shapes = new Set(icons(w).map((i) => i.element.innerHTML))
    expect(shapes.size).toBeGreaterThanOrEqual(30)
  })

  it('o layout é sempre o mesmo', () => {
    const a = geometry(mount(HeroDecoration, { props: { icons: true } }))
    const b = geometry(mount(HeroDecoration, { props: { icons: true } }))
    expect(a).toEqual(b)
  })

  it('nenhum ícone encosta em outro: sempre há espaço livre entre eles', () => {
    const g = geometry(mount(HeroDecoration, { props: { icons: true } }))
    for (let i = 0; i < g.length; i++) {
      for (let j = i + 1; j < g.length; j++) {
        const distance = Math.hypot(g[i].x - g[j].x, g[i].y - g[j].y)
        // Mais que a soma dos meios-tamanhos (diagonal do girado inclusa) = sem sobreposição.
        expect(distance).toBeGreaterThan((g[i].size + g[j].size) / 2 + 12)
      }
    }
  })

  it('nenhum ícone fica colado na borda', () => {
    for (const { x, y, size } of geometry(mount(HeroDecoration, { props: { icons: true } }))) {
      expect(x - size / 2).toBeGreaterThanOrEqual(30)
      expect(y - size / 2).toBeGreaterThanOrEqual(30)
      expect(1600 - (x + size / 2)).toBeGreaterThanOrEqual(30)
      expect(420 - (y + size / 2)).toBeGreaterThanOrEqual(30)
    }
  })

  it('metade dos ícones some no celular para o hero não ficar poluído', () => {
    const w = mount(HeroDecoration, { props: { icons: true } })
    const hidden = icons(w).filter((i) => i.classes().includes('hidden'))
    expect(hidden).toHaveLength(Math.floor(icons(w).length / 2))
  })
})
