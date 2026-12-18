<template>
  <div class="max-w-full mx-auto px-2 pb-10 min-h-screen">
    <PageHeader
      title="Analytics & Relatórios"
      subtitle="Dados e insights para decisões estratégicas em T&D"
      :show-breadcrumbs="true"
    />
    <ServiceCards
      :cards="cards"
      intro="Transforme dados de aprendizado em evidências para justificar investimentos em capacitação e medir o impacto real no negócio."
      cta-title="Veja o impacto real do seu investimento em T&D"
      cta-description="Solicite uma demonstração e conheça o painel de analytics da Nova com dados da sua equipe."
      cta-text="Solicitar demo"
      cta-link="/contact"
    />
  </div>
</template>

<script setup>
import { PageHeader } from '@/components/headers'
import { ServiceCards } from '@/components/widgets'

const cards = [
  {
    icon: ['fas', 'chart-pie'],
    title: 'Dashboards em Tempo Real',
    description: 'Visualize engajamento, progresso e conclusão por equipe, área ou colaborador. Atualizações em tempo real sem necessidade de relatórios manuais.',
  },
  {
    icon: ['fas', 'table-cells'],
    title: 'Relatórios Detalhados',
    description: 'Relatórios exportáveis de horas de treinamento, desempenho em provas, certificações emitidas e evolução de competências.',
  },
  {
    icon: ['fas', 'arrow-trend-up'],
    title: 'ROI de Treinamento',
    description: 'Métricas que conectam capacitação a resultados de negócio, como redução de turnover, aumento de produtividade e certificações conquistadas.',
  },
  {
    icon: ['fas', 'bell'],
    title: 'Alertas Inteligentes',
    description: 'Notificações automáticas para gestores quando colaboradores estão inativos, com prazos vencendo ou atingindo metas de aprendizado.',
  },
  {
    icon: ['fas', 'sitemap'],
    title: 'Segmentação por Área',
    description: 'Filtre dados por departamento, cargo, localidade ou grupo de usuários para análises precisas e ações direcionadas.',
  },
  {
    icon: ['fas', 'file-export'],
    title: 'Exportação e Integração',
    description: 'Exporte para Excel, PDF ou integre via API com sistemas de RH como SAP, Workday e plataformas de BI como Power BI e Tableau.',
  },
]
</script>
