<template>
  <div class="max-w-full mx-auto px-2 pb-10 min-h-screen">
    <PageHeader
      v-if="tech"
      :title="tech.title"
      :subtitle="tech.subtitle"
      :show-breadcrumbs="true"
    />

    <div v-if="tech" class="space-y-6">
      <!-- Overview card -->
      <div class="bg-white dark:bg-zinc-700 rounded-lg border border-zinc-200 dark:border-zinc-600 shadow-sm p-6">
        <div class="flex items-center gap-4 mb-4">
          <div
            class="w-12 h-12 rounded-xl flex items-center justify-center text-white flex-shrink-0"
            :style="{ background: tech.gradient }"
          >
            <font-awesome-icon :icon="tech.icon" class="w-5 h-5" />
          </div>
          <div>
            <h2 class="font-bold text-zinc-900 dark:text-zinc-100">{{ tech.title }}</h2>
            <p class="text-sm text-zinc-500 dark:text-zinc-400">{{ tech.courseCount }} cursos disponíveis</p>
          </div>
        </div>
        <p class="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">{{ tech.description }}</p>
      </div>

      <!-- Topics + Courses side by side -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
        <!-- Topics -->
        <div class="bg-white dark:bg-zinc-700 rounded-lg border border-zinc-200 dark:border-zinc-600 shadow-sm p-5">
          <h3 class="font-semibold text-zinc-900 dark:text-zinc-100 mb-4 flex items-center gap-2">
            <font-awesome-icon :icon="['fas', 'list-check']" class="w-4 h-4" :style="{ color: tech.accentColor }" />
            Tópicos abordados
          </h3>
          <ul class="space-y-2">
            <li
              v-for="topic in tech.topics"
              :key="topic"
              class="flex items-start gap-2.5 text-sm text-zinc-700 dark:text-zinc-300"
            >
              <span class="mt-1.5 w-1.5 h-1.5 rounded-full flex-shrink-0" :style="{ background: tech.accentColor }"></span>
              {{ topic }}
            </li>
          </ul>
        </div>

        <!-- Related courses (mock) -->
        <div class="bg-white dark:bg-zinc-700 rounded-lg border border-zinc-200 dark:border-zinc-600 shadow-sm p-5">
          <h3 class="font-semibold text-zinc-900 dark:text-zinc-100 mb-4 flex items-center gap-2">
            <font-awesome-icon :icon="['fas', 'book-open']" class="w-4 h-4" :style="{ color: tech.accentColor }" />
            Cursos relacionados
          </h3>
          <div class="space-y-2.5">
            <div
              v-for="course in tech.courses"
              :key="course.title"
              class="flex items-center justify-between py-2 border-b border-zinc-100 dark:border-zinc-600 last:border-0"
            >
              <div>
                <p class="text-sm font-medium text-zinc-800 dark:text-zinc-200">{{ course.title }}</p>
                <p class="text-xs text-zinc-500 dark:text-zinc-400">{{ course.duration }}</p>
              </div>
              <RouterLink
                to="/courses"
                class="text-xs font-semibold px-2.5 py-1 rounded-lg"
                :style="{ color: tech.accentColor, background: tech.accentColor + '15' }"
              >
                Ver
              </RouterLink>
            </div>
          </div>
        </div>
      </div>

      <!-- Back button -->
      <div>
        <RouterLink
          to="/technologies"
          class="inline-flex items-center gap-2 text-sm font-medium text-zinc-500 dark:text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
          </svg>
          Voltar para áreas
        </RouterLink>
      </div>
    </div>

    <!-- Not found -->
    <div v-else class="text-center py-20">
      <p class="text-zinc-500 dark:text-zinc-400 mb-4">Área não encontrada.</p>
      <RouterLink to="/technologies" class="text-sm underline" :style="{ color: primaryColor }">
        Ver todas as áreas
      </RouterLink>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, RouterLink } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useTenantColors } from '@/composables/useTenantColors'
import { PageHeader } from '@/components/headers'

const { t } = useI18n()
const route = useRoute()
const { primaryColor } = useTenantColors()

const techMap = {
  'area-1': {
    title: 'Área 1',
    subtitle: 'Subtítulo de exemplo da área 1',
    description: 'Descrição de exemplo da área 1. Texto genérico para ilustrar o conteúdo desta página, que pode ser substituído por qualquer assunto.',
    icon: ['fas', 'signal'],
    gradient: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
    accentColor: '#6366f1',
    courseCount: 14,
    topics: [
      'Tópico 1',
      'Tópico 2',
      'Tópico 3',
      'Tópico 4',
      'Tópico 5',
      'Tópico 6',
      'Tópico 7',
    ],
    courses: [
      { title: 'Curso 1.1', duration: '10h · Iniciante' },
      { title: 'Curso 1.2', duration: '12h · Intermediário' },
      { title: 'Curso 1.3', duration: '14h · Avançado' },
      { title: 'Curso 1.4', duration: '16h · Avançado' },
    ],
  },
  'area-2': {
    title: 'Área 2',
    subtitle: 'Subtítulo de exemplo da área 2',
    description: 'Descrição de exemplo da área 2. Texto genérico para ilustrar o conteúdo desta página, que pode ser substituído por qualquer assunto.',
    icon: ['fas', 'bolt'],
    gradient: 'linear-gradient(135deg, #f59e0b, #f97316)',
    accentColor: '#f59e0b',
    courseCount: 18,
    topics: [
      'Tópico 1',
      'Tópico 2',
      'Tópico 3',
      'Tópico 4',
      'Tópico 5',
      'Tópico 6',
      'Tópico 7',
    ],
    courses: [
      { title: 'Curso 2.1', duration: '10h · Iniciante' },
      { title: 'Curso 2.2', duration: '12h · Intermediário' },
      { title: 'Curso 2.3', duration: '14h · Avançado' },
      { title: 'Curso 2.4', duration: '16h · Avançado' },
    ],
  },
  'area-3': {
    title: 'Área 3',
    subtitle: 'Subtítulo de exemplo da área 3',
    description: 'Descrição de exemplo da área 3. Texto genérico para ilustrar o conteúdo desta página, que pode ser substituído por qualquer assunto.',
    icon: ['fas', 'phone'],
    gradient: 'linear-gradient(135deg, #10b981, #059669)',
    accentColor: '#10b981',
    courseCount: 11,
    topics: [
      'Tópico 1',
      'Tópico 2',
      'Tópico 3',
      'Tópico 4',
      'Tópico 5',
      'Tópico 6',
      'Tópico 7',
    ],
    courses: [
      { title: 'Curso 3.1', duration: '10h · Iniciante' },
      { title: 'Curso 3.2', duration: '12h · Intermediário' },
      { title: 'Curso 3.3', duration: '14h · Avançado' },
      { title: 'Curso 3.4', duration: '16h · Avançado' },
    ],
  },
  'area-4': {
    title: 'Área 4',
    subtitle: 'Subtítulo de exemplo da área 4',
    description: 'Descrição de exemplo da área 4. Texto genérico para ilustrar o conteúdo desta página, que pode ser substituído por qualquer assunto.',
    icon: ['fas', 'wifi'],
    gradient: 'linear-gradient(135deg, #06b6d4, #0ea5e9)',
    accentColor: '#06b6d4',
    courseCount: 9,
    topics: [
      'Tópico 1',
      'Tópico 2',
      'Tópico 3',
      'Tópico 4',
      'Tópico 5',
      'Tópico 6',
      'Tópico 7',
    ],
    courses: [
      { title: 'Curso 4.1', duration: '10h · Iniciante' },
      { title: 'Curso 4.2', duration: '12h · Intermediário' },
      { title: 'Curso 4.3', duration: '14h · Avançado' },
      { title: 'Curso 4.4', duration: '16h · Avançado' },
    ],
  },
  'area-5': {
    title: 'Área 5',
    subtitle: 'Subtítulo de exemplo da área 5',
    description: 'Descrição de exemplo da área 5. Texto genérico para ilustrar o conteúdo desta página, que pode ser substituído por qualquer assunto.',
    icon: ['fas', 'cloud'],
    gradient: 'linear-gradient(135deg, #ec4899, #a855f7)',
    accentColor: '#ec4899',
    courseCount: 12,
    topics: [
      'Tópico 1',
      'Tópico 2',
      'Tópico 3',
      'Tópico 4',
      'Tópico 5',
      'Tópico 6',
      'Tópico 7',
    ],
    courses: [
      { title: 'Curso 5.1', duration: '10h · Iniciante' },
      { title: 'Curso 5.2', duration: '12h · Intermediário' },
      { title: 'Curso 5.3', duration: '14h · Avançado' },
      { title: 'Curso 5.4', duration: '16h · Avançado' },
    ],
  },
}

const tech = computed(() => techMap[route.params.techId] ?? null)
</script>
