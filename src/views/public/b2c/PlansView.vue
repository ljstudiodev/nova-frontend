<template>
  <div class="max-w-full mx-auto px-2 pb-10 min-h-screen">
    <PageHeader
      title="Planos para Pessoas"
      subtitle="Escolha o plano ideal e comece sua jornada de aprendizado hoje"
      :show-breadcrumbs="true"
    />

    <p class="text-center text-zinc-600 dark:text-zinc-400 max-w-xl mx-auto mb-10">
      Todos os planos incluem acesso imediato ao catálogo, suporte via comunidade e certificados reconhecidos pelo mercado.
    </p>

    <div class="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
      <div v-for="plan in plans" :key="plan.name" class="plan-card" :class="{ featured: plan.featured }">
        <div v-if="plan.featured" class="featured-label">Mais Popular</div>
        <div class="p-6 flex flex-col h-full">
          <h3 class="text-lg font-bold text-zinc-900 dark:text-zinc-100 mb-1">{{ plan.name }}</h3>
          <div class="flex items-end gap-1 mb-1">
            <span class="text-3xl font-extrabold" :style="plan.featured ? { color: primaryColor } : {}">{{ plan.price }}</span>
            <span class="text-sm text-zinc-500 pb-1">/mês</span>
          </div>
          <p class="text-xs text-zinc-500 dark:text-zinc-400 mb-5">{{ plan.description }}</p>
          <ul class="space-y-2.5 flex-1 mb-6">
            <li v-for="f in plan.features" :key="f" class="flex items-start gap-2 text-sm text-zinc-700 dark:text-zinc-300">
              <font-awesome-icon :icon="['fas', 'check']" class="w-3.5 mt-0.5 flex-shrink-0" :style="{ color: primaryColor }" />
              {{ f }}
            </li>
          </ul>
          <button class="plan-btn" :class="{ primary: plan.featured }" :style="plan.featured ? { background: primaryColor } : {}">
            Começar agora
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useTenantColors } from '@/composables/useTenantColors'
import { PageHeader } from '@/components/headers'
const { primaryColor } = useTenantColors()

const plans = [
  {
    name: 'Básico', price: 'R$ 49', featured: false,
    description: 'Para quem está começando e quer aprender no próprio ritmo.',
    features: ['Acesso a todos os cursos gravados', 'Certificados de conclusão', 'Fórum da comunidade', '2 certificações/mês'],
  },
  {
    name: 'Pro', price: 'R$ 149', featured: true,
    description: 'O plano mais completo para quem leva a carreira a sério.',
    features: ['Tudo do Básico', 'Bootcamps ao vivo', 'Mentoria em grupo mensal', 'Certificados de especialização', 'Suporte prioritário'],
  },
  {
    name: 'Premium', price: 'R$ 299', featured: false,
    description: 'Aceleração máxima com acompanhamento exclusivo.',
    features: ['Tudo do Pro', 'Mentoria individual', 'Acesso antecipado', 'Certificações ilimitadas', 'Badge verificado'],
  },
]
</script>

<style scoped>
.plan-card {
  background: white; border: 1px solid #e4e4e7; border-radius: 0.875rem;
  overflow: hidden; display: flex; flex-direction: column; position: relative;
  transition: box-shadow 0.2s, transform 0.2s;
}
.plan-card:hover { box-shadow: 0 6px 20px rgba(0,0,0,0.08); transform: translateY(-2px); }
.plan-card.featured { border-color: v-bind('primaryColor'); box-shadow: 0 4px 20px v-bind('primaryColor + "25"'); }
.dark .plan-card { background: #3f3f46; border-color: #52525b; }
.dark .plan-card.featured { border-color: v-bind('primaryColor'); }
.featured-label {
  background: v-bind('primaryColor'); color: white;
  font-size: 0.65rem; font-weight: 700; letter-spacing: 0.06em;
  text-transform: uppercase; text-align: center; padding: 0.3rem;
}
.plan-btn {
  width: 100%; padding: 0.625rem; border-radius: 0.5rem;
  font-size: 0.875rem; font-weight: 600; border: 1px solid #e4e4e7;
  color: #52525b; transition: all 0.15s; cursor: pointer;
}
.plan-btn:hover { background: #f4f4f5; }
.plan-btn.primary { color: white; border-color: transparent; }
.plan-btn.primary:hover { filter: brightness(0.92); }
.dark .plan-btn { border-color: #52525b; color: #a1a1aa; background: #27272a; }
</style>
