/**
 * Utilitários para montar a thumbnail de uma aula a partir de um vídeo ou de uma imagem já
 * publicada (a capa do curso). Tudo roda no navegador:
 *
 * - `createFrameExtractor(url)` abre o vídeo, gera uma amostra de frames e captura o escolhido em
 *   alta resolução (JPEG, até 1280 px de largura).
 * - `fetchImageFile(url, nome)` baixa uma imagem e devolve como `File`, para entrar no mesmo envio
 *   de uma thumbnail escolhida pelo usuário.
 *
 * Ler os pixels de um vídeo ou imagem de outro domínio exige CORS no Azure Blob; sem ele o
 * navegador bloqueia (`SecurityError` no canvas, ou falha no `fetch`). Por isso quem chama deve
 * tratar a falha e oferecer o envio manual da imagem.
 */

export const FRAME_COUNT = 8
export const FRAME_PREVIEW_WIDTH = 320
export const THUMBNAIL_CAPTURE_WIDTH = 1280
const WAIT_TIMEOUT_MS = 20000

const IMAGE_EXTENSIONS = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/svg+xml': 'svg' }

/** Segundos → "m:ss" (ou "h:mm:ss"). */
export function formatTime(seconds) {
  const total = Math.max(0, Math.floor(Number(seconds) || 0))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = String(total % 60).padStart(2, '0')
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`
}

/** Instantes (em segundos) espalhados pelo vídeo, evitando o primeiro e o último segundo. */
export function frameTimes(duration, count = FRAME_COUNT) {
  if (!Number.isFinite(duration) || duration <= 0 || count < 1) return []
  return Array.from({ length: count }, (_, i) => (duration * (i + 0.5)) / count)
}

const waitFor = (target, okEvent) =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(() => finish(reject, new Error('timeout')), WAIT_TIMEOUT_MS)
    const onOk = () => finish(resolve)
    const onError = () => finish(reject, new Error('media-error'))
    function finish(done, value) {
      clearTimeout(timer)
      target.removeEventListener(okEvent, onOk)
      target.removeEventListener('error', onError)
      done(value)
    }
    target.addEventListener(okEvent, onOk)
    target.addEventListener('error', onError)
  })

/**
 * Abre o vídeo e devolve funções para gerar frames. Chame `dispose()` ao terminar.
 *
 * @param {string} url  URL carregável do vídeo (com SAS).
 */
export async function createFrameExtractor(url) {
  const video = document.createElement('video')
  video.crossOrigin = 'anonymous'
  video.muted = true
  video.playsInline = true
  video.preload = 'auto'

  const loaded = waitFor(video, 'loadedmetadata')
  video.src = url
  await loaded

  const duration = video.duration
  if (!Number.isFinite(duration) || duration <= 0) throw new Error('invalid-duration')

  const seek = (time) => {
    const done = waitFor(video, 'seeked')
    video.currentTime = time
    return done
  }

  const draw = (maxWidth) => {
    const width = Math.min(maxWidth, video.videoWidth || maxWidth)
    const ratio = (video.videoWidth || 16) / (video.videoHeight || 9)
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = Math.round(width / ratio)
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height)
    return canvas
  }

  /** Amostra de `count` frames pequenos (data URL) para o usuário escolher. */
  const frames = async (count = FRAME_COUNT, previewWidth = FRAME_PREVIEW_WIDTH) => {
    const result = []
    for (const time of frameTimes(duration, count)) {
      await seek(time)
      result.push({ time, dataUrl: draw(previewWidth).toDataURL('image/jpeg', 0.8) })
    }
    return result
  }

  /** Captura o frame de `time` em alta resolução como arquivo JPEG. */
  const captureFile = async (time, maxWidth = THUMBNAIL_CAPTURE_WIDTH) => {
    await seek(time)
    const canvas = draw(maxWidth)
    const blob = await new Promise((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('empty-blob'))), 'image/jpeg', 0.9),
    )
    return new File([blob], 'frame-da-aula.jpg', { type: 'image/jpeg' })
  }

  const dispose = () => {
    video.removeAttribute('src')
    if (typeof video.load === 'function') video.load()
  }

  return { duration, frames, captureFile, dispose }
}

/**
 * Baixa uma imagem (URL ou data URL) e devolve como `File`.
 * @throws se a resposta falhar, se não for imagem, ou se o navegador bloquear por CORS.
 */
export async function fetchImageFile(url, baseName = 'imagem') {
  const response = await fetch(url, { mode: 'cors' })
  if (!response.ok) throw new Error(`http-${response.status}`)
  const blob = await response.blob()
  if (!blob.type.startsWith('image/')) throw new Error('not-an-image')
  const extension = IMAGE_EXTENSIONS[blob.type] ?? blob.type.split('/')[1] ?? 'img'
  return new File([blob], `${baseName}.${extension}`, { type: blob.type })
}
