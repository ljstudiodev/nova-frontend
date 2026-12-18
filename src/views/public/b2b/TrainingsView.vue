<template>
  <div class="max-w-full mx-auto px-2 pb-10 min-h-screen">
    <PageHeader
      title="Treinamentos Corporativos"
      subtitle="Capacitação sob medida para as necessidades da sua organização"
      :show-breadcrumbs="true"
    />
    <ServiceCards
      :cards="cards"
      intro="Do planejamento à execução, desenvolvemos programas de capacitação alinhados aos objetivos estratégicos da sua empresa."
      cta-title="Vamos conversar sobre a sua empresa?"
      cta-description="Nossa equipe de especialistas em T&D irá entender suas necessidades e propor a solução ideal."
      cta-text="Solicitar proposta"
      cta-link="/contact"
    />
  </div>
</template>

<script setup>
import { PageHeader } from '@/components/headers'
import { ServiceCards } from '@/components/widgets'

const cards = [
  {
    icon: ['fas', 'pen-ruler'],
    title: 'Conteúdo Customizado',
    description: 'Desenvolvemos trilhas e cursos específicos para os processos e a cultura da sua organização.',
  },
  {
    icon: ['fas', 'building'],
    title: 'In-Company',
    description: 'Instrutores especializados que vão até a sua empresa para conduzir treinamentos presenciais ou híbridos.',
  },
  {
    icon: ['fas', 'desktop'],
    title: 'LMS White-Label',
    description: 'Plataforma com a identidade visual da sua empresa, domínio próprio e experiência de aprendizado personalizada.',
  },
  {
    icon: ['fas', 'medal'],
    title: 'Certificação Corporativa',
    description: 'Programas de certificação internos para reconhecer e padronizar o nível técnico dos colaboradores.',
  },
  {
    icon: ['fas', 'users'],
    title: 'Gestão de Times',
    description: 'Painel de gestão para líderes acompanharem o progresso, engajamento e performance das equipes em tempo real.',
  },
  {
    icon: ['fas', 'handshake'],
    title: 'Parceria Estratégica',
    description: 'Não somos apenas fornecedores. Atuamos como parceiros na construção de uma cultura de aprendizado contínuo.',
  },
]
</script>
