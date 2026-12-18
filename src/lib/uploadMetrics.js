/**
 * Utilitários puros para exibir o andamento de um upload: velocidade,
 * tempo restante e textos de status.
 */

/** Bytes → texto legível em pt-BR (ex.: "3,2 MB"). */
export function formatBytes(bytes) {
  if (!bytes) return ''
  if (bytes < 1024) return `${bytes} B`
  const units = ['KB', 'MB', 'GB']
  let value = bytes / 1024
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit++
  }
  return `${value.toFixed(1).replace('.', ',')} ${units[unit]}`
}

/** Bytes/s → texto (ex.: "3,2 MB/s"). */
export function formatSpeed(bytesPerSecond) {
  return bytesPerSecond > 0 ? `${formatBytes(Math.round(bytesPerSecond))}/s` : ''
}

/** Segundos → texto curto (ex.: "45 s", "2 min", "1 h 5 min"). */
export function formatEta(seconds) {
  if (seconds == null || !Number.isFinite(seconds)) return ''
  if (seconds < 60) return `${Math.max(Math.ceil(seconds), 1)} s`
  const minutes = Math.ceil(seconds / 60)
  if (minutes < 60) return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return rest ? `${hours} h ${rest} min` : `${hours} h`
}

/**
 * Acompanha a velocidade de envio com média móvel exponencial (evita que a
 * estimativa de tempo restante fique pulando a cada leitura).
 *
 * @param {number} totalBytes  Tamanho total do arquivo.
 * @param {{ now?: () => number, alpha?: number }} [options]
 * @returns {{ update: (percent: number) => { speed: number, etaSeconds: number|null } }}
 */
export function createSpeedTracker(totalBytes, { now = () => Date.now(), alpha = 0.3 } = {}) {
  let lastTime = now()
  let lastBytes = 0
  let speed = 0

  return {
    update(percent) {
      const time = now()
      const bytes = Math.round((percent / 100) * totalBytes)
      const elapsedSeconds = (time - lastTime) / 1000

      if (elapsedSeconds > 0 && bytes > lastBytes) {
        const instant = (bytes - lastBytes) / elapsedSeconds
        speed = speed === 0 ? instant : alpha * instant + (1 - alpha) * speed
        lastTime = time
        lastBytes = bytes
      }

      const remaining = Math.max(totalBytes - bytes, 0)
      return { speed, etaSeconds: speed > 0 ? Math.ceil(remaining / speed) : null }
    },
  }
}

/** Texto de status de um item da fila de uploads. */
export function describeUpload(item) {
  switch (item.status) {
    case 'queued':
      return 'Na fila'
    case 'uploading': {
      const parts = [`${item.progress}%`]
      const speed = formatSpeed(item.speed)
      if (speed) parts.push(speed)
      const eta = formatEta(item.etaSeconds)
      if (eta) parts.push(`${eta} restantes`)
      return parts.join(' · ')
    }
    case 'processing':
      return 'Processando…'
    case 'done':
      return 'Concluído'
    case 'error':
      return item.error || 'Falha no envio'
    case 'cancelled':
      return 'Cancelado'
    default:
      return ''
  }
}
