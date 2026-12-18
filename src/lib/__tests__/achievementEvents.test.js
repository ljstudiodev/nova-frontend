import { describe, it, expect, vi } from 'vitest'
import { onAchievementTrigger, emitAchievementTrigger } from '@/lib/achievementEvents'

describe('achievementEvents', () => {
  it('emitir sem ouvinte não faz nada', () => {
    expect(() => emitAchievementTrigger()).not.toThrow()
  })

  it('chama todos os ouvintes registrados', () => {
    const a = vi.fn()
    const b = vi.fn()
    const stopA = onAchievementTrigger(a)
    const stopB = onAchievementTrigger(b)

    emitAchievementTrigger()

    expect(a).toHaveBeenCalledTimes(1)
    expect(b).toHaveBeenCalledTimes(1)
    stopA()
    stopB()
  })

  it('o retorno de onAchievementTrigger remove o ouvinte', () => {
    const handler = vi.fn()
    const stop = onAchievementTrigger(handler)
    stop()

    emitAchievementTrigger()

    expect(handler).not.toHaveBeenCalled()
  })

  it('um ouvinte que se remove durante a emissão não quebra os demais', () => {
    const second = vi.fn()
    const stopFirst = onAchievementTrigger(() => stopFirst())
    const stopSecond = onAchievementTrigger(second)

    emitAchievementTrigger()

    expect(second).toHaveBeenCalledTimes(1)
    stopSecond()
  })
})
