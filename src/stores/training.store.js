import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import trainingService from '@/services/training.service'
import entityService from '@/services/entity.service'

export const useTrainingStore = defineStore('training', () => {
  const trainings = ref([])
  const entities = ref([])
  const currentTraining = ref(null)
  const loading = ref(false)
  const error = ref(null)
  const pagination = ref({
    current_page: 1,
    last_page: 1,
    per_page: 15,
    total: 0,
  })

  const trainingsList = computed(() => trainings.value)
  const entitiesList = computed(() => entities.value)
  const isLoading = computed(() => loading.value)
  const hasError = computed(() => error.value)

  const trainingTypes = computed(() => [
    { value: 'commercial', label: 'Comercial' },
    { value: 'technical', label: 'Técnico' },
    { value: 'operations', label: 'Operações' },
    { value: 'financial', label: 'Financeiro' },
    { value: 'marketing', label: 'Marketing' },
    { value: 'communication', label: 'Comunicação' },
  ])

  const getTrainingTypeLabel = (value) => {
    const type = trainingTypes.value.find((t) => t.value === value)
    return type ? type.label : value
  }

  async function fetchTrainings(filters = {}) {
    loading.value = true
    error.value = null

    try {
      const response = await trainingService.list(filters)

      if (response.data) {
        trainings.value = response.data
      }

      if (response.meta) {
        pagination.value = {
          current_page: response.meta.current_page,
          last_page: response.meta.last_page,
          per_page: response.meta.per_page,
          total: response.meta.total,
        }
      }

      return response
    } catch (err) {
      error.value = err.response?.data?.message || 'Erro ao buscar categorias'
      throw err
    } finally {
      loading.value = false
    }
  }

  async function fetchTraining(id) {
    loading.value = true
    error.value = null

    try {
      const response = await trainingService.show(id)
      currentTraining.value = response.data || response
      return response
    } catch (err) {
      error.value = err.response?.data?.message || 'Erro ao buscar categoria'
      throw err
    } finally {
      loading.value = false
    }
  }

  async function createTraining(data) {
    loading.value = true
    error.value = null

    try {
      const response = await trainingService.create(data)

      if (response.data) {
        trainings.value.unshift(response.data)
      }

      return response
    } catch (err) {
      error.value = err.response?.data?.message || 'Erro ao criar categoria'
      throw err
    } finally {
      loading.value = false
    }
  }

  async function updateTraining(id, data) {
    loading.value = true
    error.value = null

    try {
      const response = await trainingService.update(id, data)

      const index = trainings.value.findIndex((t) => t.id === id)
      if (index !== -1 && response.data) {
        trainings.value[index] = response.data
      }

      return response
    } catch (err) {
      error.value = err.response?.data?.message || 'Erro ao atualizar categoria'
      throw err
    } finally {
      loading.value = false
    }
  }

  async function deleteTraining(id) {
    loading.value = true
    error.value = null

    try {
      await trainingService.delete(id)

      trainings.value = trainings.value.filter((t) => t.id !== id)

      return true
    } catch (err) {
      error.value = err.response?.data?.message || 'Erro ao excluir categoria'
      throw err
    } finally {
      loading.value = false
    }
  }

  async function fetchEntities() {
    try {
      const response = await entityService.list()
      entities.value = response.data || response
      return response
    } catch (err) {
      throw err
    }
  }

  function clearError() {
    error.value = null
  }

  function resetCurrentTraining() {
    currentTraining.value = null
  }

  return {
    trainings,
    entities,
    currentTraining,
    loading,
    error,
    pagination,

    trainingsList,
    entitiesList,
    isLoading,
    hasError,
    trainingTypes,

    fetchTrainings,
    fetchTraining,
    createTraining,
    updateTraining,
    deleteTraining,
    fetchEntities,
    getTrainingTypeLabel,
    clearError,
    resetCurrentTraining,
  }
})
