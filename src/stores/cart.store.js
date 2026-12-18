import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import cartService from '@/services/cart.service'
import { VOUCHER_ENABLED } from '@/config/features'

export const useCartStore = defineStore('cart', () => {
  const items = ref([])
  const isLoading = ref(false)
  const appliedVoucher = ref(null)   // null | { code: string }
  const voucherLoading = ref(false)

  // ── Computed ────────────────────────────────────────────
  const itemsCount = computed(() =>
    items.value.reduce((total, item) => total + item.quantity, 0),
  )

  const subtotal = computed(() =>
    items.value.reduce((total, item) => total + item.course.price * item.quantity, 0),
  )

  const total = computed(() => subtotal.value)

  const isEmpty = computed(() => items.value.length === 0)

  // ── Cart actions ─────────────────────────────────────────
  const addItem = (course) => {
    const existingItem = items.value.find((item) => item.course.id === course.id)
    if (existingItem) {
      existingItem.quantity++
    } else {
      items.value.push({
        id: Date.now(),
        course,
        quantity: 1,
        addedAt: new Date().toISOString(),
      })
    }
    saveToLocalStorage()
  }

  const removeItem = (itemId) => {
    items.value = items.value.filter((item) => item.id !== itemId)
    saveToLocalStorage()
  }

  const updateQuantity = (itemId, quantity) => {
    const item = items.value.find((item) => item.id === itemId)
    if (item) {
      if (quantity <= 0) {
        removeItem(itemId)
      } else {
        item.quantity = quantity
        saveToLocalStorage()
      }
    }
  }

  const clearCart = () => {
    items.value = []
    appliedVoucher.value = null
    saveToLocalStorage()
  }

  // ── Voucher actions ──────────────────────────────────────
  /**
   * Tenta validar o voucher na API de usuários e aplica ao carrinho.
   * Retorna { success, error? }
   */
  const applyVoucher = async (code) => {
    // sem desconto no backend por enquanto — nada é validado nem guardado.
    if (!VOUCHER_ENABLED) return { success: false, error: 'Voucher indisponível no momento.' }

    const trimmed = code?.trim().toUpperCase()
    if (!trimmed) return { success: false, error: 'Digite um código de voucher.' }

    // Não permite trocar por outro sem remover antes (1 voucher por compra)
    if (appliedVoucher.value) return { success: false, error: 'Remova o voucher atual antes de aplicar outro.' }

    voucherLoading.value = true
    try {
      const res = await cartService.validateVoucher(trimmed)
      const data = res?.data || res
      const users = Array.isArray(data) ? data : data?.data || []

      if (users.length === 0) {
        return { success: false, error: 'Voucher inválido ou não encontrado.' }
      }

      appliedVoucher.value = { code: trimmed }
      saveToLocalStorage()
      return { success: true }
    } catch {
      return { success: false, error: 'Erro ao validar voucher. Tente novamente.' }
    } finally {
      voucherLoading.value = false
    }
  }

  const removeVoucher = () => {
    appliedVoucher.value = null
    saveToLocalStorage()
  }

  // ── Persistence ──────────────────────────────────────────
  const saveToLocalStorage = () => {
    try {
      localStorage.setItem(
        'cart',
        JSON.stringify({ items: items.value, voucher: VOUCHER_ENABLED ? appliedVoucher.value : null }),
      )
    } catch {
      // localStorage unavailable — cart state is in memory only
    }
  }

  const loadFromLocalStorage = () => {
    try {
      const saved = localStorage.getItem('cart')
      if (saved) {
        const parsed = JSON.parse(saved)
        // Suporte ao formato antigo (array simples) e novo (objeto com voucher)
        if (Array.isArray(parsed)) {
          items.value = parsed
        } else {
          items.value = parsed.items ?? []
          // Com o voucher desligado, o código que ficou salvo no navegador é descartado.
          appliedVoucher.value = VOUCHER_ENABLED ? (parsed.voucher ?? null) : null
        }
      }
    } catch {
      items.value = []
    }
  }

  loadFromLocalStorage()

  return {
    items,
    isLoading,
    itemsCount,
    subtotal,
    total,
    isEmpty,
    appliedVoucher,
    voucherLoading,
    addItem,
    removeItem,
    updateQuantity,
    clearCart,
    applyVoucher,
    removeVoucher,
    loadFromLocalStorage,
  }
})
