<template>
  <div class="max-w-full mx-auto px-2 pb-10 min-h-screen">
    <PageHeader
      title="Casos de Sucesso"
      subtitle="Empresas que transformaram o desenvolvimento das suas equipes com a Nova"
      :show-breadcrumbs="true"
    />

    <p class="text-center text-zinc-600 dark:text-zinc-400 max-w-xl mx-auto mb-10">
      Veja como empresas de diversos setores usam a Nova para capacitar times, reduzir turnover e acelerar resultados.
    </p>

    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto mb-14">
      <div v-for="story in stories" :key="story.company" class="story-card">
        <div class="story-header" :style="{ background: story.gradient }">
          <font-awesome-icon :icon="['fas', story.icon]" class="text-white text-3xl" />
          <div class="story-tag">{{ story.tag }}</div>
        </div>
        <div class="p-5 flex flex-col flex-1">
          <p class="text-xs font-semibold uppercase tracking-wider mb-1" :style="{ color: primaryColor }">{{ story.company }}</p>
          <h3 class="story-title mb-3 leading-snug">{{ story.title }}</h3>
          <p class="story-desc flex-1 mb-4">{{ story.description }}</p>
          <div class="grid grid-cols-3 gap-2 pt-4 story-divider">
            <div v-for="metric in story.metrics" :key="metric.label" class="text-center">
              <p class="text-lg font-extrabold" :style="{ color: primaryColor }">{{ metric.value }}</p>
              <p class="story-metric-label leading-tight">{{ metric.label }}</p>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="max-w-2xl mx-auto bg-white dark:bg-zinc-700 rounded-2xl p-8 text-center shadow-sm border border-zinc-100 dark:border-zinc-600">
      <font-awesome-icon :icon="['fas', 'comments']" class="text-3xl mb-3" :style="{ color: primaryColor }" />
      <h2 class="text-xl font-bold text-zinc-900 dark:text-zinc-100 mb-2">A sua empresa pode ser o próximo caso de sucesso</h2>
      <p class="text-sm text-zinc-500 dark:text-zinc-400 mb-5">
        Fale com um especialista e descubra como a Nova pode transformar o aprendizado da sua equipe.
      </p>
      <router-link
        to="/contact"
        class="inline-block px-6 py-2.5 rounded-lg text-white text-sm font-semibold transition hover:brightness-90"
        :style="{ background: primaryColor }"
      >
        Agendar conversa
      </router-link>
    </div>
  </div>
</template>

<script setup>
import { PageHeader } from '@/components/headers'
import { useTenantColors } from '@/composables/useTenantColors'

const { primaryColor } = useTenantColors()

const stories = [
  {
    company: 'Empresa 1',
    tag: 'Setor 1',
    icon: 'chart-line',
    gradient: 'linear-gradient(135deg, #1e3a5f 0%, #2563eb 100%)',
    title: 'Resultado de exemplo 1 alcançado com trilhas estruturadas',
    description: 'A Empresa 1 estruturou um programa de capacitação interno com a plataforma Nova e acompanhou os resultados ao longo do tempo.',
    metrics: [
      { value: '300', label: 'Técnicos certificados' },
      { value: '87%', label: 'Taxa de aprovação' },
      { value: '-40%', label: 'Tempo de rollout' },
    ],
  },
  {
    company: 'Empresa 2',
    tag: 'Setor 2',
    icon: 'bolt',
    gradient: 'linear-gradient(135deg, #064e3b 0%, #10b981 100%)',
    title: 'Resultado de exemplo 2 alcançado com trilhas estruturadas',
    description: 'A Empresa 2 estruturou um programa de capacitação interno com a plataforma Nova e acompanhou os resultados ao longo do tempo.',
    metrics: [
      { value: '-35%', label: 'Tempo de instalação' },
      { value: '1.200', label: 'Colaboradores treinados' },
      { value: '4.8', label: 'Avaliação média' },
    ],
  },
  {
    company: 'Empresa 3',
    tag: 'Setor 3',
    icon: 'handshake',
    gradient: 'linear-gradient(135deg, #4c1d95 0%, #8b5cf6 100%)',
    title: 'Resultado de exemplo 3 alcançado com trilhas estruturadas',
    description: 'A Empresa 3 estruturou um programa de capacitação interno com a plataforma Nova e acompanhou os resultados ao longo do tempo.',
    metrics: [
      { value: '2×', label: 'Onboarding mais rápido' },
      { value: '-28%', label: 'Turnover no 1º ano' },
      { value: '95%', label: 'Satisfação da equipe' },
    ],
  },
  {
    company: 'Empresa 4',
    tag: 'Setor 4',
    icon: 'coins',
    gradient: 'linear-gradient(135deg, #78350f 0%, #f59e0b 100%)',
    title: 'Resultado de exemplo 4 alcançado com trilhas estruturadas',
    description: 'A Empresa 4 estruturou um programa de capacitação interno com a plataforma Nova e acompanhou os resultados ao longo do tempo.',
    metrics: [
      { value: '80', label: 'Engenheiros certificados' },
      { value: '+22%', label: 'Projetos concluídos' },
      { value: '3 meses', label: 'Para certificar' },
    ],
  },
  {
    company: 'Empresa 5',
    tag: 'Setor 5',
    icon: 'cloud',
    gradient: 'linear-gradient(135deg, #1e1b4b 0%, #6366f1 100%)',
    title: 'Resultado de exemplo 5 alcançado com trilhas estruturadas',
    description: 'A Empresa 5 estruturou um programa de capacitação interno com a plataforma Nova e acompanhou os resultados ao longo do tempo.',
    metrics: [
      { value: '2×', label: 'Orçamento de T&D' },
      { value: '60%', label: 'Mais certificações/ano' },
      { value: 'R$ 1,2M', label: 'ROI estimado' },
    ],
  },
  {
    company: 'Empresa 6',
    tag: 'Setor 6',
    icon: 'book-open',
    gradient: 'linear-gradient(135deg, #134e4a 0%, #14b8a6 100%)',
    title: 'Resultado de exemplo 6 alcançado com trilhas estruturadas',
    description: 'A Empresa 6 estruturou um programa de capacitação interno com a plataforma Nova e acompanhou os resultados ao longo do tempo.',
    metrics: [
      { value: '40', label: 'Trilhas criadas' },
      { value: '200+', label: 'Cursos internos' },
      { value: '98%', label: 'Engajamento mensal' },
    ],
  },
]
</script>

<style scoped>
.story-card {
  background: #ffffff;
  border: 1px solid #e4e4e7;
  border-radius: 0.875rem;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  transition: box-shadow 0.2s, transform 0.2s;
}
.dark .story-card {
  background: #3f3f46;
  border-color: #52525b;
}
.story-card:hover {
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.1);
  transform: translateY(-3px);
}
.dark .story-card:hover {
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
}
.story-header {
  height: 7rem;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
}
.story-tag {
  position: absolute;
  top: 0.75rem;
  right: 0.75rem;
  background: rgba(255, 255, 255, 0.2);
  color: white;
  font-size: 0.6rem;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  padding: 0.2rem 0.5rem;
  border-radius: 9999px;
  backdrop-filter: blur(4px);
}
.story-title {
  font-size: 0.9375rem;
  font-weight: 700;
  color: #18181b;
}
.dark .story-title {
  color: #f4f4f5;
}
.story-desc {
  font-size: 0.875rem;
  color: #52525b;
}
.dark .story-desc {
  color: #d4d4d8;
}
.story-divider {
  border-top: 1px solid #e4e4e7;
}
.dark .story-divider {
  border-top-color: #52525b;
}
.story-metric-label {
  font-size: 0.7rem;
  color: #71717a;
}
.dark .story-metric-label {
  color: #a1a1aa;
}
</style>
