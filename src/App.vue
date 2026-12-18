<template>
  <RouterView />
  <ToastContainer />
  <UploadTray />
  <TenantSwitcher />
</template>

<script setup>
import { RouterView } from 'vue-router'
import { onMounted } from 'vue'
import { useAuthStore } from '@/stores/auth.store'
import { TenantSwitcher } from '@/components/dev'
import { ToastContainer, UploadTray } from '@/components/feedback'
import { useTenantFavicon } from '@/composables/useTenantFavicon'

const authStore = useAuthStore()
useTenantFavicon()

onMounted(() => {
  authStore.checkAuth()
})
</script>
