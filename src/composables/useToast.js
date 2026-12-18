import { ref } from 'vue'

const toasts = ref([])
let toastId = 0

export function useToast() {
  const show = (options) => {
    const id = ++toastId
    const toast = {
      id,
      variant: options.variant || 'info',
      message: options.message || '',
      code: options.code ?? null,
      duration: options.duration ?? 5000,
      position: options.position || 'top-right',
    }

    toasts.value.push(toast)

    return id
  }

  const success = (message, duration = 5000) => {
    return show({
      variant: 'success',
      message,
      duration,
    })
  }

  // `code` is the HTTP status (e.g. 404, 429) shown in place of the icon —
  // see Toast.vue. Pass it whenever the caller knows the status; omit it and
  // the toast falls back to the plain error icon.
  const error = (message, code = null, duration = 7000) => {
    return show({
      variant: 'error',
      message,
      code,
      duration,
    })
  }

  const warning = (message, duration = 6000) => {
    return show({
      variant: 'warning',
      message,
      duration,
    })
  }

  const info = (message, duration = 5000) => {
    return show({
      variant: 'info',
      message,
      duration,
    })
  }

  const remove = (id) => {
    const index = toasts.value.findIndex((t) => t.id === id)
    if (index !== -1) {
      toasts.value.splice(index, 1)
    }
  }

  const clear = () => {
    toasts.value = []
  }

  return {
    toasts,
    show,
    success,
    error,
    warning,
    info,
    remove,
    clear,
  }
}
