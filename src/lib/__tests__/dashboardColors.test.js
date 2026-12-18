import { describe, it, expect } from 'vitest'
import { getDashboardColor, DASHBOARD_COLORS } from '@/lib/dashboardColors'

describe('getDashboardColor', () => {
  it('retorna as classes do nome pedido', () => {
    expect(getDashboardColor('blue')).toEqual(DASHBOARD_COLORS.blue)
    expect(getDashboardColor('emerald')).toEqual(DASHBOARD_COLORS.emerald)
  })

  it('cai para blue quando o nome não existe, em vez de lançar', () => {
    expect(getDashboardColor('cor-que-nao-existe')).toEqual(DASHBOARD_COLORS.blue)
  })

  it('cai para blue quando nenhum nome é passado', () => {
    expect(getDashboardColor(undefined)).toEqual(DASHBOARD_COLORS.blue)
  })

  it('toda entrada do mapa tem os 5 tokens esperados', () => {
    for (const [name, tokens] of Object.entries(DASHBOARD_COLORS)) {
      expect(tokens, `cor "${name}"`).toHaveProperty('iconBg')
      expect(tokens, `cor "${name}"`).toHaveProperty('iconText')
      expect(tokens, `cor "${name}"`).toHaveProperty('accent')
      expect(tokens, `cor "${name}"`).toHaveProperty('bar')
      expect(tokens, `cor "${name}"`).toHaveProperty('line')
    }
  })
})
