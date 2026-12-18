import entityService from '@/services/entity.service'
import tenantService from '@/services/tenant.service'
import newsletterService from '@/services/newsletter.service'
import lessonService from '@/services/lesson.service'
import courseService from '@/services/course.service'
import {
  waitForRegistration,
  blobPathChanged,
  unwrapRecord,
  quickDelayMs,
  QUICK_MAX_ATTEMPTS,
} from '@/lib/blobRegistration'

/**
 * Onde ler, no registro, o caminho da imagem enviada: `show` do registro + campo
 * que a API devolve (já como URL pública, ou `null` até o webhook registrar).
 */
const SOURCES = {
  'entities:logo': { show: (id) => entityService.show(id), field: 'logo_path' },
  'tenants:logo': { show: (id) => tenantService.show(id), field: 'logo_path' },
  'tenants:icon': { show: (id) => tenantService.show(id), field: 'icon_path' },
  'newsletters:media': { show: (id) => newsletterService.show(id), field: 'media_path' },
  'lessons:thumbnail': { show: (id) => lessonService.show(id), field: 'thumbnail_path' },
  'courses:thumbnail': { show: (id) => courseService.show(id), field: 'thumbnail_path' },
}

/**
 * useBlobRegistration — espera o backend registrar uma imagem enviada ao Azure
 * Blob, para que a tela que recarrega os dados logo depois já receba a imagem.
 *
 * Consulta o próprio registro (entidade, tenant, newsletter ou aula) e confirma
 * quando o campo da imagem muda em relação ao de antes do envio.
 *
 * Uso:
 *   const target = { origin: 'entities', originId: 7, inputAlias: 'logo' }
 *   const previous = await snapshot(target)          // antes do upload
 *   await azureBlobService.uploadToBlob(url, file)
 *   const { ready } = await waitForUpload(target, previous)
 */
export function useBlobRegistration() {
  const readBlobPath = async ({ origin, originId, inputAlias }) => {
    const source = SOURCES[`${origin}:${inputAlias}`]
    if (!source) throw new Error(`Imagem sem fonte de consulta: ${origin}:${inputAlias}`)

    const record = unwrapRecord(await source.show(originId))
    return record?.[source.field] ?? ''
  }

  /** Caminho gravado hoje; vazio quando ainda não há imagem (ou a consulta falha). */
  const snapshot = async (target) => {
    try {
      return await readBlobPath(target)
    } catch {
      return ''
    }
  }

  /** Espera (poucos segundos, para imagens) o caminho mudar em relação a `previous`. */
  const waitForUpload = (target, previous, options = {}) =>
    waitForRegistration({
      fetch: () => readBlobPath(target),
      isReady: blobPathChanged(previous),
      maxAttempts: QUICK_MAX_ATTEMPTS,
      delayMs: quickDelayMs,
      ...options,
    })

  return { snapshot, waitForUpload }
}
