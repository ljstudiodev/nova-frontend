<template>
  <div class="max-w-full mx-auto px-2 pb-10 min-h-screen">
    <PageHeader
      title="Certificados"
      subtitle="Comprove suas habilidades com certificações reconhecidas pelo mercado"
      :show-breadcrumbs="true"
    />
    <ServiceCards
      :cards="cards"
      intro="Cada certificado emitido pela Nova é validado digitalmente e pode ser compartilhado no LinkedIn e em processos seletivos."
      cta-title="Comece a conquistar suas certificações"
      cta-description="Explore nosso catálogo e encontre os cursos que levam ao certificado que você precisa."
      cta-text="Explorar cursos"
      cta-link="/courses"
    />
  </div>
</template>

<script setup>
import { PageHeader } from '@/components/headers'
import { ServiceCards } from '@/components/widgets'

const cards = [
  {
    icon: ['fas', 'graduation-cap'],
    title: 'Certificado de Conclusão',
    description: 'Emitido ao concluir qualquer curso da plataforma. Comprova dedicação e conhecimento adquirido na área.',
  },
  {
    icon: ['fas', 'medal'],
    title: 'Certificado de Especialização',
    description: 'Conquistado ao finalizar uma trilha de especialização completa. Demonstra domínio aprofundado em uma área específica.',
  },
  {
    icon: ['fas', 'bolt'],
    title: 'Certificado de Bootcamp',
    description: 'Emitido ao concluir um bootcamp intensivo com aprovação nos projetos práticos e avaliações ao vivo.',
  },
  {
    icon: ['fas', 'shield-halved'],
    title: 'Validação de Habilidades',
    description: 'Certificado baseado em prova de nivelamento que atesta competências técnicas específicas reconhecidas pelo mercado.',
  },
  {
    icon: ['fas', 'share-nodes'],
    title: 'Verificação Digital',
    description: 'Todos os certificados possuem QR code e link de verificação pública, garantindo autenticidade em qualquer processo seletivo.',
  },
  {
    icon: ['fas', 'building'],
    title: 'Reconhecimento Corporativo',
    description: 'Parceiros empresariais validam nossas certificações em seus processos de contratação e promoção interna.',
  },
]
</script>
