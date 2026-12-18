import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { ref, effectScope, nextTick } from 'vue'
import { useUploadGuards } from '@/composables/useUploadGuards'

let scope
let release
let request

const setup = ({ active = false, progress = 0 } = {}) => {
  const activeRef = ref(active)
  const progressRef = ref(progress)
  scope = effectScope()
  scope.run(() => useUploadGuards({ active: activeRef, progress: progressRef }))
  return { activeRef, progressRef }
}

const fireBeforeUnload = () => {
  const event = new Event('beforeunload', { cancelable: true })
  window.dispatchEvent(event)
  return event
}

beforeEach(() => {
  document.title = 'Nova'
  release = vi.fn().mockResolvedValue()
  request = vi.fn().mockResolvedValue({ release })
  Object.defineProperty(navigator, 'wakeLock', { value: { request }, configurable: true })
})

afterEach(() => {
  scope?.stop()
  scope = null
  Object.defineProperty(navigator, 'wakeLock', { value: undefined, configurable: true })
})

describe('useUploadGuards — sem envio pendente', () => {
  it('não avisa ao sair, não pede wake lock e não mexe no título', () => {
    setup({ active: false })
    expect(fireBeforeUnload().defaultPrevented).toBe(false)
    expect(request).not.toHaveBeenCalled()
    expect(document.title).toBe('Nova')
  })

  it('parar o escopo sem nunca ter ativado não faz nada', () => {
    setup({ active: false })
    expect(() => scope.stop()).not.toThrow()
  })
})

describe('useUploadGuards — com envio pendente', () => {
  it('avisa antes de fechar a página', () => {
    setup({ active: true })
    const event = fireBeforeUnload()
    expect(event.defaultPrevented).toBe(true)
  })

  it('pede o wake lock da tela', () => {
    setup({ active: true })
    expect(request).toHaveBeenCalledWith('screen')
  })

  it('mostra o progresso no título e o atualiza', async () => {
    const { progressRef } = setup({ active: true, progress: 10 })
    expect(document.title).toBe('(10%) Enviando… · Nova')
    progressRef.value = 55
    await nextTick()
    expect(document.title).toBe('(55%) Enviando… · Nova')
  })

  it('ao terminar: remove o aviso, restaura o título e libera o wake lock', async () => {
    const { activeRef } = setup({ active: true, progress: 40 })
    await nextTick()
    activeRef.value = false
    await nextTick()

    expect(fireBeforeUnload().defaultPrevented).toBe(false)
    expect(document.title).toBe('Nova')
    expect(release).toHaveBeenCalled()
  })

  it('progresso que muda depois de terminar não mexe mais no título', async () => {
    const { activeRef, progressRef } = setup({ active: true, progress: 40 })
    activeRef.value = false
    await nextTick()
    progressRef.value = 90
    await nextTick()
    expect(document.title).toBe('Nova')
  })

  it('reativar depois de terminar volta a proteger', async () => {
    const { activeRef } = setup({ active: true })
    activeRef.value = false
    await nextTick()
    activeRef.value = true
    await nextTick()
    expect(fireBeforeUnload().defaultPrevented).toBe(true)
  })

  it('ao parar o escopo, tudo é desfeito', () => {
    setup({ active: true })
    scope.stop()
    expect(fireBeforeUnload().defaultPrevented).toBe(false)
    expect(document.title).toBe('Nova')
  })
})

describe('useUploadGuards — wake lock', () => {
  it('segue sem erro quando o navegador não suporta', () => {
    Object.defineProperty(navigator, 'wakeLock', { value: undefined, configurable: true })
    expect(() => setup({ active: true })).not.toThrow()
    expect(fireBeforeUnload().defaultPrevented).toBe(true)
  })

  it('segue sem erro quando o pedido é recusado', async () => {
    request.mockRejectedValue(new Error('NotAllowedError'))
    setup({ active: true })
    await nextTick()
    expect(fireBeforeUnload().defaultPrevented).toBe(true)
  })

  it('ao voltar para a aba visível, pede o wake lock de novo', () => {
    setup({ active: true })
    request.mockClear()
    Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
    expect(request).toHaveBeenCalledTimes(1)
  })

  it('com a aba oculta, não pede de novo', () => {
    setup({ active: true })
    request.mockClear()
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
    expect(request).not.toHaveBeenCalled()
    Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true })
  })
})
