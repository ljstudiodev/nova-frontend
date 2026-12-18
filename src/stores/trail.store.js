import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import trailService from '@/services/trail.service'
import { normalizeTrail, toTrailPayload } from '@/lib/trailMapper'

export const useTrailStore = defineStore('trail', () => {
  const trails = ref([])
  const currentTrail = ref(null)
  const loading = ref(false)
  const error = ref(null)

  const trailsList = computed(() => trails.value)
  const isLoading = computed(() => loading.value)
  const hasError = computed(() => error.value)

  const messageFrom = (err, fallback) => err?.response?.data?.message || fallback

  /** Mais recentes primeiro (datas ISO já normalizadas pelo mapper). */
  const byNewest = (a, b) => String(b.created_at ?? '').localeCompare(String(a.created_at ?? ''))

  async function fetchTrails() {
    loading.value = true
    error.value = null

    try {
      // A API exige `is_public` e filtra por ele: as privadas e as públicas vêm em chamadas separadas.
      const [privates, publics] = await Promise.all([
        trailService.list({ is_public: 0, perPage: 'all' }),
        trailService.list({ is_public: 1, perPage: 'all' }),
      ])

      const byId = new Map()
      for (const raw of [...(privates.data ?? []), ...(publics.data ?? [])]) {
        byId.set(raw.id, normalizeTrail(raw))
      }
      trails.value = [...byId.values()].sort(byNewest)

      return { data: trails.value }
    } catch (err) {
      error.value = messageFrom(err, 'Erro ao buscar trilhas')
      throw err
    } finally {
      loading.value = false
    }
  }

  async function fetchTrail(id) {
    loading.value = true
    error.value = null

    try {
      const response = await trailService.show(id)
      currentTrail.value = normalizeTrail(response.data)
      return { data: currentTrail.value }
    } catch (err) {
      error.value = messageFrom(err, 'Erro ao buscar trilha')
      throw err
    } finally {
      loading.value = false
    }
  }

  async function createTrail(data) {
    loading.value = true
    error.value = null

    try {
      const response = await trailService.create(toTrailPayload(data))
      const created = normalizeTrail(response.data)
      trails.value.unshift(created)
      return { data: created }
    } catch (err) {
      error.value = messageFrom(err, 'Erro ao criar trilha')
      throw err
    } finally {
      loading.value = false
    }
  }

  async function updateTrail(id, data) {
    loading.value = true
    error.value = null

    try {
      const response = await trailService.update(id, toTrailPayload(data))
      const updated = normalizeTrail(response.data)

      const index = trails.value.findIndex((trail) => trail.id === updated.id)
      if (index !== -1) trails.value[index] = updated
      if (currentTrail.value?.id === updated.id) currentTrail.value = updated

      return { data: updated }
    } catch (err) {
      error.value = messageFrom(err, 'Erro ao atualizar trilha')
      throw err
    } finally {
      loading.value = false
    }
  }

  async function deleteTrail(id) {
    loading.value = true
    error.value = null

    try {
      await trailService.delete(id)
      trails.value = trails.value.filter((trail) => trail.id !== Number(id))
      if (currentTrail.value?.id === Number(id)) currentTrail.value = null
      return true
    } catch (err) {
      error.value = messageFrom(err, 'Erro ao deletar trilha')
      throw err
    } finally {
      loading.value = false
    }
  }

  function clearError() {
    error.value = null
  }

  function resetCurrentTrail() {
    currentTrail.value = null
  }

  return {
    trails,
    currentTrail,
    loading,
    error,
    trailsList,
    isLoading,
    hasError,
    fetchTrails,
    fetchTrail,
    createTrail,
    updateTrail,
    deleteTrail,
    clearError,
    resetCurrentTrail,
  }
})
