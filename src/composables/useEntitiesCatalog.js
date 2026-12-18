import { ref } from 'vue'
import entityService from '@/services/entity.service'

/**
 * useEntitiesCatalog — carrega a listagem pública de entidades pra
 * EntitiesCatalogView.
 *
 * Pede `perPage: 'all'` porque o catálogo mostra todas as entidades numa
 * página só. Pra visitante, o `entityService` responde com a fixture local
 * enquanto o endpoint público não existe.
 *
 * @param {Object}   deps
 * @param {Function} deps.t  Função de tradução do vue-i18n.
 */
export function useEntitiesCatalog({ t }) {
  const entities = ref([])
  const isLoading = ref(false)
  const error = ref('')

  const loadEntities = async () => {
    isLoading.value = true
    error.value = ''
    try {
      const response = await entityService.listPaginated({ perPage: 'all' })
      entities.value = response.data || response || []
    } catch {
      entities.value = []
      error.value = t('entities_catalog.error_load')
    } finally {
      isLoading.value = false
    }
  }

  return { entities, isLoading, error, loadEntities }
}
