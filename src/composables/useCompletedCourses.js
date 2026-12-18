import { ref, computed } from 'vue'
import { toFileName } from '@/lib/downloadBlob'

const PER_PAGE = 200

/**
 * Normalizes a certificate (as returned by `GET /certificate/list`) or a course
 * carrying `certificate` / `certificate_id` / `certificate_hash` fields.
 *
 * `legacy` = the certificate was issued for an older version of the course (it
 * was soft-deleted by a course update) but stays downloadable and verifiable.
 *
 * @param {Object} source
 * @returns {{ id: number|null, hash: string|null, legacy: boolean, dueDate: string|null }}
 */
export function normalizeCertificate(source) {
  const cert = source?.certificate ?? {}
  return {
    id: cert.id ?? source?.certificate_id ?? null,
    hash: cert.certificate_hash ?? source?.certificate_hash ?? null,
    legacy: !!(cert.deleted_at ?? source?.certificate_legacy),
    dueDate: cert.due_date ?? source?.certificate_due_date ?? null,
  }
}

const toList = (response) => {
  const data = response?.data ?? response
  return Array.isArray(data) ? data : []
}

/**
 * useCompletedCourses — "Meus certificados": the student's completed courses and
 * the on-demand certificate download for each one.
 *
 * The course list is the completed courses already in the user-courses store
 * (see `useMyCourses`). The certificates come from `GET /certificate/list`
 * (scoped to the student by the backend): current ones first, legacy ones
 * (`is_active: false`) after, and they are matched to courses by `course.id`.
 * A certificate whose course is not among the completed ones is still listed,
 * so a student never loses access to a certificate.
 *
 * @param {Object}   deps
 * @param {Object}   deps.userCoursesStore    Needs `completedCourses`.
 * @param {Object}   deps.authStore           Needs `user.id`.
 * @param {Object}   deps.certificateService  `list`, `download(id)`, `downloadByHash(hash)`.
 * @param {Function} deps.saveBlob            (blob, filename) => void.
 * @param {Object}   deps.toast               `success` / `error`.
 * @param {Function} deps.t                   vue-i18n translate function.
 */
export function useCompletedCourses({
  userCoursesStore,
  authStore,
  certificateService,
  saveBlob,
  toast,
  t,
}) {
  const generatingId = ref(null)
  const certificates = ref([])
  const loadingCertificates = ref(false)
  const certificatesError = ref('')

  // course_id → certificate (a current certificate wins over a legacy one)
  const certificateByCourse = computed(() => {
    const map = new Map()
    for (const cert of certificates.value) {
      const courseId = cert.course?.id
      if (courseId == null) continue
      const known = map.get(courseId)
      if (!known || (known.deleted_at && !cert.deleted_at)) map.set(courseId, cert)
    }
    return map
  })

  const buildItem = ({ id, name, entityName, entityColor, cert }) => {
    const certificate = normalizeCertificate({ certificate: cert })
    return {
      id,
      name,
      entityName: entityName ?? '',
      entityColor: entityColor ?? null,
      legacy: certificate.legacy,
      dueDate: certificate.dueDate,
      certificate,
      canGenerate: certificate.id !== null || certificate.hash !== null,
    }
  }

  const items = computed(() => {
    const completed = userCoursesStore.completedCourses
    const completedIds = new Set(completed.map((course) => course.id))

    const fromCourses = completed.map((course) =>
      buildItem({
        id: course.id,
        name: course.name,
        entityName: course.entityName,
        entityColor: course.entityColor,
        cert: certificateByCourse.value.get(course.id) ?? course.certificate,
      }),
    )

    const orphans = [...certificateByCourse.value.entries()]
      .filter(([courseId]) => !completedIds.has(courseId))
      .map(([courseId, cert]) =>
        buildItem({ id: courseId, name: cert.course?.name ?? '', cert }),
      )

    return [...fromCourses, ...orphans]
  })

  /** Loads the student's certificates; the legacy ones are optional. */
  const loadCertificates = async () => {
    const userId = authStore.user?.id
    if (!userId) {
      certificates.value = []
      return
    }

    loadingCertificates.value = true
    certificatesError.value = ''
    try {
      const params = { user_id: userId, perPage: PER_PAGE }
      const [current, legacy] = await Promise.allSettled([
        certificateService.list(params),
        certificateService.list({ ...params, is_active: false }),
      ])

      if (current.status === 'rejected') throw current.reason

      certificates.value = [
        ...toList(current.value),
        ...(legacy.status === 'fulfilled' ? toList(legacy.value) : []),
      ]
    } catch {
      certificates.value = []
      certificatesError.value = t('certificates.error_load')
    } finally {
      loadingCertificates.value = false
    }
  }

  const isGenerating = (courseId) => generatingId.value === courseId

  const errorMessage = (error) => {
    const status = error?.response?.status ?? error?.status
    if (status === 403) return t('certificates.error_forbidden')
    if (status === 404) return t('certificates.error_not_found')
    return t('certificates.error_generate')
  }

  /** Downloads the PDF of a completed course. Returns true when it was saved. */
  const generate = async (item) => {
    if (!item?.canGenerate) {
      toast.error(t('certificates.not_available'))
      return false
    }
    if (generatingId.value !== null) return false

    generatingId.value = item.id
    try {
      const { id, hash } = item.certificate
      const blob = id !== null
        ? await certificateService.download(id)
        : await certificateService.downloadByHash(hash)
      saveBlob(blob, `certificado-${toFileName(item.name, 'curso')}.pdf`)
      toast.success(t('certificates.success'))
      return true
    } catch (error) {
      toast.error(errorMessage(error))
      return false
    } finally {
      generatingId.value = null
    }
  }

  return {
    items,
    loadingCertificates,
    certificatesError,
    loadCertificates,
    generatingId,
    isGenerating,
    generate,
  }
}
