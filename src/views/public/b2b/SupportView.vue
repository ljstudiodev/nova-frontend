<template>
  <div class="max-w-full mx-auto px-2 pb-10 min-h-screen">
    <PageHeader
      title="Suporte Empresarial"
      subtitle="Atendimento dedicado para garantir o sucesso da sua operação"
      :show-breadcrumbs="true"
    />
    <ServiceCards
      :cards="cards"
      intro="Do onboarding ao dia a dia, nossa equipe de suporte está ao lado da sua empresa para garantir o máximo aproveitamento da plataforma."
      cta-title="Precisa de ajuda agora?"
      cta-description="Entre em contato com nossa equipe de suporte e receba atendimento prioritário."
      cta-text="Abrir chamado"
      cta-link="/contact"
    />
  </div>
</template>

<script setup>
import { PageHeader } from '@/components/headers'
import { ServiceCards } from '@/components/widgets'

const cards = [
  {
    icon: ['fas', 'headset'],
    title: 'Suporte Dedicado',
    description: 'Canal exclusivo com atendimento prioritário por e-mail, chat e telefone para clientes Business e Enterprise.',
  },
  {
    icon: ['fas', 'rocket'],
    title: 'Onboarding Assistido',
    description: 'Implantação guiada com gerente de conta dedicado: configuração inicial, migração de dados e treinamento da equipe de gestão.',
  },
  {
    icon: ['fas', 'book-open'],
    title: 'Base de Conhecimento',
    description: 'Documentação completa, tutoriais em vídeo e FAQs para que sua equipe resolva dúvidas com autonomia a qualquer hora.',
  },
  {
    icon: ['fas', 'shield-halved'],
    title: 'SLA Garantido',
    description: 'Acordo de nível de serviço com tempo de resposta e resolução definidos em contrato. Disponibilidade 99,9% garantida.',
  },
  {
    icon: ['fas', 'rotate'],
    title: 'Atualizações Contínuas',
    description: 'Receba todas as atualizações da plataforma automaticamente, sem interrupção do serviço e com notas de versão detalhadas.',
  },
  {
    icon: ['fas', 'chart-line'],
    title: 'Revisões Periódicas',
    description: 'Reuniões mensais com o Customer Success para analisar indicadores, ajustar estratégias e garantir o ROI da sua operação.',
  },
]
</script>
