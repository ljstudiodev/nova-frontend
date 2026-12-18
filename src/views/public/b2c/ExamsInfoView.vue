<template>
  <div class="max-w-full mx-auto px-2 pb-10 min-h-screen">
    <PageHeader
      title="Provas de Nivelamento"
      subtitle="Avalie seu nível e descubra o ponto de partida ideal para sua evolução"
      :show-breadcrumbs="true"
    />
    <ServiceCards :cards="cards" />
  </div>
</template>

<script setup>
import { PageHeader } from '@/components/headers'
import { ServiceCards } from '@/components/widgets'

const cards = [
  {
    icon: ['fas', 'clipboard-check'],
    title: 'Como funciona',
    description: 'A prova é feita online, com tempo determinado, cobrindo conceitos teóricos e práticos da área escolhida. O resultado é disponibilizado em até 24h.',
  },
  {
    icon: ['fas', 'chart-line'],
    title: 'O que é avaliado',
    description: 'Conhecimentos técnicos, raciocínio lógico e aplicação prática. Cada área possui um banco de questões elaborado por especialistas do mercado.',
  },
  {
    icon: ['fas', 'graduation-cap'],
    title: 'Como se preparar',
    description: 'Recomendamos revisar os fundamentos da área antes de realizar a prova. Nosso catálogo de cursos introdutórios é um ótimo ponto de partida.',
  },
]
</script>
