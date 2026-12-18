<template>
  <div v-if="isDev" class="hidden lg:block fixed bottom-0 right-4 z-50">
    <button
      @click="isOpen = !isOpen"
      :class="[
        'absolute bottom-0 right-0 p-2 pt-3 w-16 rounded-t-xl shadow-lg transition-all duration-300 flex items-center justify-center text-2xl',
        isOpen ? 'bg-zinc-500 hover:bg-zinc-600' : 'bg-zinc-800 hover:bg-zinc-700',
      ]"
      title="Dev Tools"
    >
      <font-awesome-icon
        :icon="['fas', 'chevron-up']"
        :class="[
          'w-4 h-4 text-zinc-100 flex-shrink-0 transition-transform duration-300',
          isOpen ? 'rotate-180' : 'rotate-0',
        ]"
      />
    </button>

    <transition name="slide-up">
      <div
        v-if="isOpen"
        ref="panelRef"
        class="absolute bottom-12 right-0 bg-zinc-800 rounded-lg shadow-2xl p-4 border-2 border-zinc-600 w-80 space-y-3 animate-in fade-in slide-in-from-bottom"
      >
        <div>
          <label class="text-xs font-semibold text-zinc-100 block mb-1"> Organização </label>
          <select
            v-model="selectedTenantId"
            @change="switchTenant"
            :disabled="isChanging || isLoadingTenants"
            class="w-full px-3 py-2 pr-8 bg-zinc-700 border-zinc-600 rounded text-sm text-zinc-200 focus:outline-none focus:ring-2 focus:ring-zinc-500 cursor-pointer appearance-none bg-select-arrow bg-no-repeat disabled:opacity-50 disabled:cursor-not-allowed"
            style="background-position: right 0.75rem center; background-size: 1rem"
          >
            <option v-if="isLoadingTenants" disabled>Carregando...</option>
            <option v-for="tenant in availableTenants" :key="tenant.id" :value="tenant.id">
              {{ tenant.name }}
            </option>
          </select>
        </div>

        <div>
          <label class="text-xs font-semibold text-zinc-100 block mb-1"> Role </label>
          <select
            v-model="selectedRole"
            @change="switchRole"
            :disabled="isChanging"
            class="w-full px-3 py-2 pr-8 bg-zinc-700 border-zinc-600 rounded text-sm text-zinc-200 focus:outline-none focus:ring-2 focus:ring-zinc-500 cursor-pointer appearance-none bg-select-arrow bg-no-repeat disabled:opacity-50 disabled:cursor-not-allowed"
            style="background-position: right 0.75rem center; background-size: 1rem"
          >
            <optgroup label="Básico">
              <option value="Student">Student/Aluno</option>
            </optgroup>
            <optgroup label="Educacional">
              <option value="Trainer">Trainer/Instrutor</option>
              <option value="Manager">Manager/Gestor</option>
              <option value="Director">Director/Diretor</option>
            </optgroup>
            <optgroup label="Administração">
              <option value="Admin">Admin</option>
              <option value="Developer">Developer/Desenvolvimento</option>
            </optgroup>
          </select>
        </div>

        <div class="pt-3 border-t border-zinc-300 dark:border-zinc-600">
          <p class="text-xs text-zinc-200 mb-1">
            Organização:
            <strong class="text-zinc-200">{{ tenantStore.tenantName || 'Carregando...' }}</strong>
          </p>
          <p class="text-xs text-zinc-200 mb-1">
            Role:
            <strong class="text-zinc-200">
              {{ authStore.user?.role || 'Nenhum' }}
            </strong>
          </p>
          <p v-if="tenantStore.dominantColor" class="text-xs text-zinc-200">
            Cores:
            <span class="inline-flex items-center gap-1">
              <span
                class="inline-block w-3 h-3 rounded border border-zinc-400"
                :style="{ backgroundColor: tenantStore.dominantColor }"
              ></span>
              <span
                class="inline-block w-3 h-3 rounded border border-zinc-400"
                :style="{ backgroundColor: tenantStore.secondaryColor }"
              ></span>
            </span>
          </p>
        </div>

        <div class="flex items-center gap-2 pt-2">
          <div
            :class="[
              'w-2 h-2 rounded-full',
              isChanging
                ? 'bg-yellow-500 animate-pulse'
                : errorMessage
                  ? 'bg-red-500'
                  : 'bg-green-500',
            ]"
          ></div>
          <span class="text-xs text-zinc-200">
            {{ isChanging ? 'Atualizando...' : errorMessage ? 'Erro' : 'Pronto' }}
          </span>
        </div>

        <div
          v-if="errorMessage"
          class="text-xs text-red-300 bg-red-900/30 border border-red-700 rounded p-2"
        >
          {{ errorMessage }}
        </div>

        <div
          v-if="successMessage"
          class="text-xs text-green-300 bg-green-900/30 border border-green-700 rounded p-2"
        >
          {{ successMessage }}
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch } from 'vue'
import { useTenantColors } from '@/composables/useTenantColors'
import { useDevTenantSwitcher } from '@/composables/useDevTenantSwitcher'
import { useAuthStore } from '@/stores/auth.store'
import { useTenantStore } from '@/stores/tenant.store'

const { primaryColor, secondaryColor } = useTenantColors()
const authStore = useAuthStore()
const tenantStore = useTenantStore()
const isDev = import.meta.env.DEV

const {
  availableTenants,
  isChanging,
  isLoadingTenants,
  errorMessage,
  successMessage,
  loadTenants,
  switchTenant,
  switchRole: switchRoleComposable,
} = useDevTenantSwitcher()

const isOpen = ref(false)
const selectedTenantId = ref(tenantStore.tenantId)
const selectedRole = ref(authStore.user?.role || '')
const panelRef = ref(null)

watch(
  () => authStore.user?.role,
  (newRole) => {
    if (newRole) selectedRole.value = newRole
  },
)

watch(
  () => tenantStore.tenantId,
  (newTenantId) => {
    selectedTenantId.value = newTenantId
  },
)

async function switchRole() {
  await switchRoleComposable(selectedRole.value)
  if (errorMessage.value) {
    selectedRole.value = authStore.user?.role || ''
  }
}

function handleClickOutside(event) {
  if (
    panelRef.value &&
    !panelRef.value.contains(event.target) &&
    !event.target.closest('button[title="Dev Tools"]')
  ) {
    isOpen.value = false
    errorMessage.value = ''
    successMessage.value = ''
  }
}

onMounted(async () => {
  document.addEventListener('click', handleClickOutside)

  // o painel é só de dev; fora dele `GET /tenants/list` (Admin/Developer) não deve
  // ser chamado, senão todo usuário logado dispara a requisição e recebe 403.
  if (isDev && authStore.isAuthenticated) {
    await loadTenants()
  }
})

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside)
})
</script>

<style scoped>
.slide-up-enter-active,
.slide-up-leave-active {
  transition: all 0.3s ease;
}

.slide-up-enter-from {
  opacity: 0;
  transform: translateY(10px);
}

.slide-up-leave-to {
  opacity: 0;
  transform: translateY(10px);
}

@keyframes slideInFromBottom {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.animate-in {
  animation: slideInFromBottom 0.3s ease-out;
}

.fade-in {
  animation: fadeIn 0.3s ease-out;
}

.slide-in-from-bottom {
  animation: slideInFromBottom 0.3s ease-out;
}

@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

.bg-select-arrow {
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3E%3Cpath stroke='%23a1a1aa' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3E%3C/svg%3E");
}
</style>
