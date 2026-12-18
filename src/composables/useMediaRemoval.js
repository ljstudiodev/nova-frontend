import { ref } from 'vue'

/**
 * useMediaRemoval — lembra quais imagens/mídias já salvas o usuário removeu na tela, para o update
 * enviar a flag de remoção do backend (`remove_logo`, `remove_icon`, `remove_media`, ...)..
 *
 * O backend não apaga mídia só porque o campo sumiu do corpo: ele espera `remove_x: true`
 * (`sometimes|boolean`). Escolher um arquivo novo para o mesmo campo cancela a remoção — o upload
 * por SAS já substitui o arquivo antigo.
 *
 * @param {Record<string, string>} flags  campo da tela → nome da flag no backend,
 *                                        ex.: `{ logo: 'remove_logo', icon: 'remove_icon' }`.
 */
export function useMediaRemoval(flags) {
  const removed = ref({})

  const knows = (field) => Object.prototype.hasOwnProperty.call(flags, field)

  /** Marca o campo como removido (ignora campos desconhecidos). */
  const markRemoved = (field) => {
    if (knows(field)) removed.value = { ...removed.value, [field]: true }
  }

  /** Desfaz a remoção (o usuário escolheu um arquivo novo para o campo). */
  const unmarkRemoved = (field) => {
    if (!knows(field) || !removed.value[field]) return
    const next = { ...removed.value }
    delete next[field]
    removed.value = next
  }

  const isRemoved = (field) => Boolean(removed.value[field])

  const reset = () => {
    removed.value = {}
  }

  /**
   * Flags para o corpo do update. `replacing` diz quais campos têm arquivo novo a enviar
   * (ex.: `{ logo: true }`): esses nunca levam a flag de remoção.
   */
  const payload = (replacing = {}) => {
    const body = {}
    for (const [field, flag] of Object.entries(flags)) {
      if (removed.value[field] && !replacing[field]) body[flag] = true
    }
    return body
  }

  return { removed, markRemoved, unmarkRemoved, isRemoved, reset, payload }
}
