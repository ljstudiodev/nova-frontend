<template>
  <div class="max-w-full mx-auto px-2 pb-10 min-h-screen">
    <PageHeader
      title="Benefícios"
      subtitle="Tudo o que você ganha ao aprender com a Nova"
      :show-breadcrumbs="true"
    />
    <ServiceCards
      :cards="cards"
      intro="Mais do que cursos — uma plataforma pensada para impulsionar sua carreira de ponta a ponta."
      cta-title="Pronto para começar?"
      cta-description="Escolha seu plano e tenha acesso a todos esses benefícios hoje mesmo."
      cta-text="Ver planos"
      cta-link="/people/plans"
    />
  </div>
</template>

<script setup>
import { PageHeader } from '@/components/headers'
import { ServiceCards } from '@/components/widgets'

const cards = [
  {
    icon: ['fas', 'award'],
    title: 'Certificados reconhecidos',
    description: 'Certificações aceitas por empresas e consultorias de todo o Brasil.',
  },
  {
    icon: ['fas', 'users'],
    title: 'Comunidade ativa',
    description: 'Conecte-se com milhares de profissionais, participe de fóruns e acelere seu aprendizado com troca de experiências.',
  },
  {
    icon: ['fas', 'chalkboard'],
    title: 'Mentoria com especialistas',
    description: 'Tire dúvidas, receba orientação de carreira e acompanhe seu progresso com profissionais experientes do mercado.',
  },
  {
    icon: ['fas', 'rotate'],
    title: 'Conteúdo sempre atualizado',
    description: 'Nosso time de especialistas atualiza regularmente os cursos para acompanhar as últimas tendências do setor.',
  },
  {
    icon: ['fas', 'mobile-screen'],
    title: 'Aprenda onde quiser',
    description: 'Acesse pelo celular, tablet ou computador. O progresso é sincronizado automaticamente entre todos os dispositivos.',
  },
  {
    icon: ['fas', 'chart-line'],
    title: 'Acompanhe sua evolução',
    description: 'Dashboard pessoal com histórico de cursos, horas de aprendizado, badges conquistados e metas de desenvolvimento.',
  },
]
</script>
