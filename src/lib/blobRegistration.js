/**
 * Espera o backend registrar um arquivo enviado ao Azure Blob.
 *
 * O upload vai direto ao Azure; quem grava o caminho no banco é o webhook
 * BlobCreated, alguns instantes depois. Quem recarrega dados logo após o upload
 * recebe o registro sem a mídia nova. Estas funções consultam até o registro
 * refletir o arquivo, com intervalos crescentes.
 */

export const DEFAULT_MAX_ATTEMPTS = 24
export const QUICK_MAX_ATTEMPTS = 8

/** Arquivos grandes (vídeo): 3 s, 4 s … até 15 s — cerca de 4,5 min no total. */
export const defaultDelayMs = (attempt) => Math.min(3000 + attempt * 1000, 15000)

/** Arquivos pequenos (imagens): 1,5 s, 2 s … até 4 s — cerca de 25 s no total. */
export const quickDelayMs = (attempt) => Math.min(1500 + attempt * 500, 4000)

/** A API embrulha o registro em `{ data }`; aceita as duas formas. */
export const unwrapRecord = (response) => response?.data ?? response

/** Pronto quando há um caminho e ele é diferente do que existia antes do upload. */
export const blobPathChanged =
  (previous = '') =>
  (path) =>
    !!path && path !== previous

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * Consulta `fetch` até `isReady(valor)` ficar verdadeiro. Falhas na consulta
 * (ex.: rede) não interrompem a espera.
 *
 * @param {Object} params
 * @param {() => Promise<any>} params.fetch  Busca o valor atual a cada tentativa.
 * @param {(value: any) => boolean} params.isReady
 * @param {number} [params.maxAttempts]
 * @param {(attempt: number) => number} [params.delayMs]  Espera antes de cada tentativa.
 * @param {() => boolean} [params.isCancelled]  Interrompe a espera (ex.: tela fechada).
 * @returns {Promise<{ ready: boolean, value: any, cancelled: boolean }>}
 */
export async function waitForRegistration({
  fetch,
  isReady,
  maxAttempts = DEFAULT_MAX_ATTEMPTS,
  delayMs = defaultDelayMs,
  isCancelled = () => false,
}) {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    await sleep(delayMs(attempt))
    if (isCancelled()) return { ready: false, value: null, cancelled: true }
    try {
      const value = await fetch()
      if (isReady(value)) return { ready: true, value, cancelled: false }
    } catch {
      // tenta de novo na próxima volta
    }
  }
  return { ready: false, value: null, cancelled: false }
}
