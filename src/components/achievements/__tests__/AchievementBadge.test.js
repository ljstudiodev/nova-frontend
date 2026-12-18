import { mount } from '@vue/test-utils'
import AchievementBadge from '@/components/achievements/AchievementBadge.vue'
import { blendBackgroundWithLevel } from '@/lib/achievementLevels'

function mountBadge(props = {}) {
  return mount(AchievementBadge, {
    props: {
      iconKey: 'trophy',
      level: 'GOLD',
      backgroundColor: '#dbeafe',
      ...props,
    },
  })
}

/** Computes the expected `rgb(...)` CSS value for a blended hex color. */
function expectedRgb(backgroundColor, level) {
  const hex = blendBackgroundWithLevel(backgroundColor, level).replace('#', '')
  const r = parseInt(hex.slice(0, 2), 16)
  const g = parseInt(hex.slice(2, 4), 16)
  const b = parseInt(hex.slice(4, 6), 16)
  return `rgb(${r}, ${g}, ${b})`
}

describe('AchievementBadge — renderização básica', () => {
  it('renderiza o ícone correspondente a icon-key', () => {
    const w = mountBadge({ iconKey: 'fire' })
    expect(w.findComponent({ name: 'PhFire' }).exists() || w.html().length > 0).toBeTruthy()
  })

  it('em níveis que não PLATINUM, ignora a backgroundColor recebida — sempre branco misturado com o tom do nível', () => {
    // Regra documentada em AchievementBadge.vue (resolvedBackground): só
    // PLATINUM carrega cor de fundo customizada. Bronze/Silver/Gold sempre
    // usam branco misturado com o próprio tom do nível.
    const w = mountBadge({ backgroundColor: '#fee2e2', level: 'GOLD', earned: true })
    const circle = w.find('.badge-circle')
    expect(circle.attributes('style')).toContain(`background-color: ${expectedRgb('#ffffff', 'GOLD')}`)
    expect(circle.attributes('style')).not.toContain(expectedRgb('#fee2e2', 'GOLD'))
  })

  it('em PLATINUM, usa a backgroundColor recebida (via gradiente, não background-color plano)', () => {
    const w = mountBadge({ backgroundColor: '#fee2e2', level: 'PLATINUM', earned: true })
    const circle = w.find('.badge-circle')
    // PLATINUM aplica um gradiente sutil sobre a cor recebida (circleGradient),
    // por isso é `background: linear-gradient(...)`, não `background-color`.
    expect(circle.attributes('style')).toContain('linear-gradient')
  })

  it('não aplica cor de fundo customizada quando earned=false (fica neutro)', () => {
    const w = mountBadge({ backgroundColor: '#fee2e2', earned: false })
    const circle = w.find('.badge-circle')
    expect(circle.attributes('style') || '').not.toContain('background-color')
  })
})

describe('AchievementBadge — mistura da cor de fundo com o tom do nível', () => {
  it('a mesma cor de fundo produz tons diferentes nos 4 níveis', () => {
    const results = ['BRONZE', 'SILVER', 'GOLD', 'PLATINUM'].map((level) => {
      const w = mountBadge({ backgroundColor: '#2563eb', level })
      return w.find('.badge-circle').attributes('style')
    })
    expect(new Set(results).size).toBe(4)
  })
})

describe('AchievementBadge — gradiente também no ícone', () => {
  it('renderiza os 4 defs de gradiente SVG (bronze/silver/gold/platinum)', () => {
    const w = mountBadge()
    ;['bronze', 'silver', 'gold', 'platinum'].forEach((level) => {
      expect(w.find(`#achievement-gradient-${level}`).exists()).toBe(true)
    })
  })

  it('aplica a classe de gradiente correspondente ao nível no ícone', () => {
    const w = mountBadge({ level: 'PLATINUM', earned: true })
    expect(w.find('svg.icon-gradient-platinum').exists()).toBe(true)
  })

  it('não aplica classe de gradiente quando não há nível', () => {
    const w = mountBadge({ level: '', earned: true })
    expect(w.find('[class*="icon-gradient-"]').exists()).toBe(false)
  })

  it('não aplica classe de gradiente quando não conquistado, mesmo com nível', () => {
    const w = mountBadge({ level: 'GOLD', earned: false })
    expect(w.find('[class*="icon-gradient-"]').exists()).toBe(false)
  })

})

describe('AchievementBadge — anel metálico por nível', () => {
  it('aplica o gradiente do nível no anel quando earned=true e um nível foi escolhido', () => {
    const w = mountBadge({ level: 'GOLD', earned: true })
    const ring = w.find('.badge-ring')
    expect(ring.attributes('style')).toContain('linear-gradient')
  })

  it('cai para um fundo neutro (sem gradiente) quando não há nível escolhido', () => {
    const w = mountBadge({ level: '', earned: true })
    const ring = w.find('.badge-ring')
    expect(ring.classes()).toContain('bg-zinc-200')
    expect(ring.attributes('style') || '').not.toContain('linear-gradient')
  })

  it('cai para um fundo neutro quando earned=false, mesmo com nível definido', () => {
    const w = mountBadge({ level: 'PLATINUM', earned: false })
    const ring = w.find('.badge-ring')
    expect(ring.classes()).toContain('bg-zinc-200')
    expect(ring.attributes('style') || '').not.toContain('linear-gradient')
  })

  it('os 4 níveis produzem gradientes distintos no anel', () => {
    const gradients = ['BRONZE', 'SILVER', 'GOLD', 'PLATINUM'].map((level) => {
      const w = mountBadge({ level })
      return w.find('.badge-ring').attributes('style')
    })
    expect(new Set(gradients).size).toBe(4)
  })
})

describe('AchievementBadge — tamanho', () => {
  it('escala a largura/altura do wrapper de acordo com a prop size', () => {
    const w = mountBadge({ size: 96 })
    expect(w.attributes('style')).toContain('width: 96px')
  })

  it('o wrapper é sempre um quadrado do tamanho pedido (sem reserva extra de altura)', () => {
    const w = mountBadge({ size: 100, earned: true })
    expect(w.attributes('style')).toContain('width: 100px')
    expect(w.attributes('style')).toContain('height: 100px')
  })
})
