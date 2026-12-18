import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import wishlistService from '@/services/wishlist.service'
import { useAuthStore } from './auth.store'

export const useWishlistStore = defineStore('wishlist', () => {
  const items = ref([])
  const loading = ref(false)
  const error = ref(null)
  const togglingIds = ref(new Set())
  const pagination = ref({
    current_page: 1,
    last_page: 1,
    per_page: 15,
    total: 0,
  })

  // Set of course_ids for O(1) lookup
  const wishlistCourseIds = computed(() => new Set(items.value.map((i) => i.course?.id)))

  function isInWishlist(courseId) {
    return wishlistCourseIds.value.has(courseId)
  }

  function getWishlistItem(courseId) {
    return items.value.find((i) => i.course?.id === courseId)
  }

  function isToggling(courseId) {
    return togglingIds.value.has(courseId)
  }

  async function fetchWishlist(filters = {}) {
    loading.value = true
    error.value = null

    try {
      const authStore = useAuthStore()
      const params = { user_id: authStore.user?.id, ...filters }
      const response = await wishlistService.list(params)

      if (response.data) {
        items.value = response.data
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
      error.value = err.response?.data?.message || 'Erro ao buscar lista de desejos'
      throw err
    } finally {
      loading.value = false
    }
  }

  async function addToWishlist(courseId) {
    const authStore = useAuthStore()
    togglingIds.value.add(courseId)
    try {
      const response = await wishlistService.create({
        user_id: authStore.user?.id,
        course_id: courseId,
      })
      if (response.data) {
        items.value.push(response.data)
        pagination.value.total++
      }
      return response
    } finally {
      togglingIds.value.delete(courseId)
    }
  }

  async function removeFromWishlist(id, courseId = null) {
    if (courseId) togglingIds.value.add(courseId)
    try {
      await wishlistService.delete(id)
      items.value = items.value.filter((item) => item.id !== id)
      pagination.value.total = Math.max(0, pagination.value.total - 1)
    } finally {
      if (courseId) togglingIds.value.delete(courseId)
    }
  }

  async function toggleWishlist(courseId) {
    if (isInWishlist(courseId)) {
      const item = getWishlistItem(courseId)
      if (item) await removeFromWishlist(item.id, courseId)
    } else {
      await addToWishlist(courseId)
    }
  }

  return {
    items,
    loading,
    error,
    pagination,
    wishlistCourseIds,
    isInWishlist,
    isToggling,
    fetchWishlist,
    addToWishlist,
    removeFromWishlist,
    toggleWishlist,
  }
})
