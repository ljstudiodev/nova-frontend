import { ref, watch, onMounted, onBeforeUnmount } from 'vue'

// Folga do destaque em volta do elemento e espaço reservado ao menu fixo do topo.
const PADDING = 6
const STICKY_HEADER_OFFSET = 140

/** Primeiro elemento do seletor que está de fato visível (ignora os escondidos por CSS). */
export function resolveTarget(selector) {
  if (!selector) return null
  for (const el of document.querySelectorAll(selector)) {
    const box = el.getBoundingClientRect()
    if (box.width > 0 && box.height > 0) return el
  }
  return null
}

const toRect = (box) => ({
  top: box.top - PADDING,
  left: box.left - PADDING,
  width: box.width + PADDING * 2,
  height: box.height + PADDING * 2,
})

/**
 * useTourTarget — acompanha na tela o elemento de um passo do tutorial:
 * encontra, rola até ele se estiver fora da janela e mantém `rect` atualizado
 * (rolagem, redimensionamento, conteúdo que carrega depois).
 *
 * @param {import('vue').Ref<?string>} selector  Seletor do elemento, ou nulo.
 * @param {import('vue').Ref<?string>} [scroll]  'top' volta ao início da página ao entrar no
 *   passo (para itens do menu fixo do topo); sem valor, só rola se o elemento estiver fora da janela.
 * @returns {{ rect: import('vue').Ref<?Object>, refresh: Function }}
 */
export function useTourTarget(selector, scroll = ref(null)) {
  const rect = ref(null)
  let el = null
  let frame = 0
  let observer = null

  const measure = () => {
    if (!el?.isConnected) el = resolveTarget(selector.value)
    rect.value = el ? toRect(el.getBoundingClientRect()) : null
  }

  const refresh = () => {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(measure)
  }

  const bringIntoView = () => {
    const box = el.getBoundingClientRect()
    const fullyVisible = box.top >= 0 && box.bottom <= window.innerHeight
    if (fullyVisible) return
    window.scrollTo({ top: window.scrollY + box.top - STICKY_HEADER_OFFSET, behavior: 'smooth' })
  }

  const track = () => {
    observer?.disconnect()
    el = resolveTarget(selector.value)
    if (scroll.value === 'top') window.scrollTo({ top: 0, behavior: 'smooth' })
    if (el) {
      if (scroll.value !== 'top') bringIntoView()
      observer?.observe(el)
    }
    measure()
  }

  onMounted(() => {
    if (typeof ResizeObserver !== 'undefined') observer = new ResizeObserver(refresh)
    window.addEventListener('resize', refresh)
    window.addEventListener('scroll', refresh, true)
    watch(selector, track, { immediate: true })
  })

  onBeforeUnmount(() => {
    cancelAnimationFrame(frame)
    observer?.disconnect()
    window.removeEventListener('resize', refresh)
    window.removeEventListener('scroll', refresh, true)
  })

  return { rect, refresh }
}
