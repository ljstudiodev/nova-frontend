import { watch, onScopeDispose } from 'vue'

/**
 * useUploadGuards — protege uploads em andamento (que dependem desta aba):
 *   - avisa antes de fechar/recarregar a página (`beforeunload`);
 *   - mantém a tela acordada (Screen Wake Lock), reobtendo-a ao voltar para a aba;
 *   - mostra o progresso no título da aba, para acompanhar de outra aba.
 *
 * O Wake Lock só vale com a aba visível e não impede a perda do envio ao fechar a aba.
 *
 * @param {{ active: import('vue').Ref<boolean>, progress: import('vue').Ref<number> }} params
 */
export function useUploadGuards({ active, progress }) {
  let enabled = false
  let wakeLock = null
  let baseTitle = ''

  const warnBeforeLeaving = (event) => {
    event.preventDefault()
    event.returnValue = ''
  }

  async function acquireWakeLock() {
    try {
      wakeLock = (await navigator.wakeLock?.request('screen')) ?? null
    } catch {
      wakeLock = null // sem suporte, sem permissão ou bateria baixa: segue sem
    }
  }

  const reacquireWhenVisible = () => {
    if (enabled && document.visibilityState === 'visible') acquireWakeLock()
  }

  const renderTitle = () => {
    document.title = `(${progress.value}%) Enviando… · ${baseTitle}`
  }

  function enable() {
    if (enabled) return
    enabled = true
    baseTitle = document.title
    window.addEventListener('beforeunload', warnBeforeLeaving)
    document.addEventListener('visibilitychange', reacquireWhenVisible)
    acquireWakeLock()
    renderTitle()
  }

  function disable() {
    if (!enabled) return
    enabled = false
    window.removeEventListener('beforeunload', warnBeforeLeaving)
    document.removeEventListener('visibilitychange', reacquireWhenVisible)
    wakeLock?.release?.().catch(() => {})
    wakeLock = null
    document.title = baseTitle
  }

  watch(active, (isActive) => (isActive ? enable() : disable()), { immediate: true })
  watch(progress, () => enabled && renderTitle())
  onScopeDispose(disable)
}
