import { onMounted, onBeforeUnmount } from 'vue'

/**
 * useScrollLock — trava a rolagem da página pelo usuário enquanto o componente
 * que o usa está montado (ex.: o tutorial guiado). A rolagem por código
 * (`window.scrollTo`) continua funcionando, então o próprio tutorial ainda
 * leva a página até cada passo.
 *
 * Esconde a barra de rolagem de `<html>` e reserva o espaço dela com um
 * padding, para o layout não dar um salto quando ela some.
 */
export function useScrollLock() {
  let saved = null

  const lock = () => {
    if (saved) return
    const root = document.documentElement
    saved = { overflow: root.style.overflow, paddingRight: root.style.paddingRight }
    const scrollbar = window.innerWidth - root.clientWidth
    root.style.overflow = 'hidden'
    if (scrollbar > 0) root.style.paddingRight = `${scrollbar}px`
  }

  const unlock = () => {
    if (!saved) return
    const root = document.documentElement
    root.style.overflow = saved.overflow
    root.style.paddingRight = saved.paddingRight
    saved = null
  }

  onMounted(lock)
  onBeforeUnmount(unlock)

  return { lock, unlock }
}
