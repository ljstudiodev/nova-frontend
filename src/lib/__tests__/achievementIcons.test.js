import { ACHIEVEMENT_ICONS, ACHIEVEMENT_ICON_KEYS, getAchievementIcon } from '@/lib/achievementIcons'

describe('achievementIcons — ACHIEVEMENT_ICON_KEYS', () => {
  it('lista todas as chaves do registro de ícones', () => {
    expect(ACHIEVEMENT_ICON_KEYS).toEqual(Object.keys(ACHIEVEMENT_ICONS))
    expect(ACHIEVEMENT_ICON_KEYS.length).toBeGreaterThan(0)
  })
})

describe('achievementIcons — getAchievementIcon', () => {
  it('retorna o componente correspondente a uma chave válida', () => {
    expect(getAchievementIcon('trophy')).toBe(ACHIEVEMENT_ICONS.trophy)
  })

  it('cai para o ícone padrão (medal) quando a chave é desconhecida', () => {
    expect(getAchievementIcon('nao-existe')).toBe(ACHIEVEMENT_ICONS.medal)
  })

  it('cai para o ícone padrão quando a chave é null/undefined', () => {
    expect(getAchievementIcon(null)).toBe(ACHIEVEMENT_ICONS.medal)
    expect(getAchievementIcon(undefined)).toBe(ACHIEVEMENT_ICONS.medal)
  })
})
