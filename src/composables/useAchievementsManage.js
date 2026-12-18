import achievementService from '@/services/achievement.service'

const idOf = (body) => body?.data?.id ?? body?.id

const sameCriterion = (a, b) => a.metric === b.metric && Number(a.target_value) === Number(b.target_value)

/**
 * Compara os critérios salvos com os do modal: sem `id` (ou `id` que já não existe) → criar;
 * `id` com metric/meta diferentes → atualizar; salvo que sumiu do modal → remover.
 * Critério sem `id` igual a um salvo que ninguém reivindicou (conquista com criação interrompida)
 * conta como o mesmo, para não duplicar.
 */
export function diffCriteria(saved, edited) {
  const unclaimed = new Map(saved.map((criterion) => [criterion.id, criterion]))
  const toCreate = []
  const toUpdate = []

  const byId = edited.filter((criterion) => unclaimed.has(criterion.id))
  byId.forEach((criterion) => {
    const current = unclaimed.get(criterion.id)
    unclaimed.delete(criterion.id)
    if (!sameCriterion(current, criterion)) toUpdate.push(criterion)
  })

  edited
    .filter((criterion) => !byId.includes(criterion))
    .forEach((criterion) => {
      const twin = [...unclaimed.values()].find((current) => sameCriterion(current, criterion))
      if (twin) unclaimed.delete(twin.id)
      else toCreate.push(criterion)
    })

  return { toCreate, toUpdate, toDelete: [...unclaimed.values()] }
}

/**
 * useAchievementsManage — API calls for the achievements admin
 * management screen (create/edit/delete + criteria).
 *
 * State (achievements, isLoading, error) lives in the view via
 * `useListManager`; refs are injected so this composable can update them
 * without owning a second copy.
 */
export function useAchievementsManage({ achievements, isLoading, error, toast, t }) {
  // ─── Fetch ────────────────────────────────────────────────────────────────
  const fetchAchievements = async () => {
    isLoading.value = true
    error.value = ''
    try {
      const response = await achievementService.list()
      achievements.value = response?.data?.data || response?.data || response || []
    } catch {
      error.value = t('achievements_manage.error_load')
    } finally {
      isLoading.value = false
    }
  }

  // ─── Criteria (resource separate from the achievement) ────────────────────
  /** Critérios salvos, para o modal de edição. Sem eles o modal não abre: salvar às cegas apagaria as regras. */
  const loadCriteria = async (id) => {
    try {
      return await achievementService.listCriteria(id)
    } catch (err) {
      toast.error(t('achievements_manage.error_load_criteria'))
      throw err
    }
  }

  const syncCriteria = async (id, edited) => {
    const { toCreate, toUpdate, toDelete } = diffCriteria(await achievementService.listCriteria(id), edited)
    // Atualiza e cria antes de remover: a conquista nunca fica sem regra no meio do caminho.
    for (const criterion of toUpdate) await achievementService.updateCriterion(criterion.id, id, criterion)
    for (const criterion of toCreate) await achievementService.createCriterion(id, criterion)
    for (const criterion of toDelete) await achievementService.deleteCriterion(criterion.id)
  }

  /** Cria a conquista e depois cada critério; se um critério falhar, desfaz a conquista. */
  const createWithCriteria = async (data, criteria) => {
    const createdId = idOf(await achievementService.create(data))
    try {
      for (const criterion of criteria) await achievementService.createCriterion(createdId, criterion)
    } catch (err) {
      try {
        await achievementService.delete(createdId)
      } catch {
        // Sem desfazer, a conquista fica sem (todas) as regras: o chamador a reabre em edição.
        toast.error(t('achievements_manage.error_criteria_orphan'))
        err.orphanAchievement = { ...data, id: createdId }
      }
      throw err
    }
  }

  // ─── Save (create or update) ───────────────────────────────────────────────
  const saveAchievement = async (payload, id) => {
    const { criteria = [], ...data } = payload
    try {
      if (id) {
        await achievementService.update(id, data)
        await syncCriteria(id, criteria)
        toast.success(t('achievements_manage.success_update'))
      } else {
        await createWithCriteria(data, criteria)
        toast.success(t('achievements_manage.success_create'))
      }
    } catch (err) {
      if (!err.orphanAchievement) {
        toast.error(id ? t('achievements_manage.error_update') : t('achievements_manage.error_create'))
      }
      throw err
    }
  }

  // ─── Delete ───────────────────────────────────────────────────────────────
  const deleteAchievement = async (id) => {
    try {
      await achievementService.delete(id)
    } catch {
      toast.error(t('achievements_manage.error_delete'))
      throw new Error('delete_failed')
    }
  }

  return { fetchAchievements, saveAchievement, deleteAchievement, loadCriteria }
}
