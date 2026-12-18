<template>
  <Teleport to="body">
    <div
      class="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-6"
    >
      <div class="modal-card max-w-xl w-full">
        <!-- ── Header ──────────────────────────────────────────────────── -->
        <div class="flex items-center justify-between px-8 pt-8 pb-0">
          <div>
            <p
              class="text-xs font-medium text-zinc-400 dark:text-zinc-500 uppercase tracking-widest mb-1"
            >
              Etapa 1 de {{ totalSteps }}
            </p>
            <h3 class="text-xl font-bold text-zinc-900 dark:text-white leading-none">
              Novo conteúdo
            </h3>
          </div>
          <div class="flex items-center gap-2">
            <span
              v-for="n in totalSteps"
              :key="n"
              class="step-dot"
              :class="n === 1 ? 'step-dot-active' : ''"
            />
          </div>
        </div>

        <!-- ── Corpo ──────────────────────────────────────────────────── -->
        <div class="px-8 pb-8 pt-7">
          <p class="text-base text-zinc-500 dark:text-zinc-400 mb-7">
            O que você quer adicionar ao módulo
            <span v-if="moduleName" class="font-medium text-zinc-700 dark:text-zinc-200">
              {{ moduleName }}
            </span>
            ?
          </p>

          <div class="grid grid-cols-2 gap-5">
            <button
              type="button"
              class="type-card"
              :class="{ 'type-card-selected': selected === 'lesson' }"
              data-testid="chooser-lesson"
              @click="selected = 'lesson'"
            >
              <span v-if="selected === 'lesson'" class="type-check"
                ><Check class="w-3.5 h-3.5" :stroke-width="3"
              /></span>
              <div class="type-icon-wrap">
                <PlayCircle class="w-12 h-12" :stroke-width="1.5" />
              </div>
              <span class="type-label">Aula</span>
              <span class="type-desc"
                >Conteúdo em vídeo ou materiais de apoio para o aprendizado do aluno.</span
              >
            </button>

            <button
              type="button"
              class="type-card"
              :class="{ 'type-card-selected': selected === 'exam' }"
              data-testid="chooser-exam"
              @click="selected = 'exam'"
            >
              <span v-if="selected === 'exam'" class="type-check"
                ><Check class="w-3.5 h-3.5" :stroke-width="3"
              /></span>
              <div class="type-icon-wrap">
                <ClipboardCheck class="w-12 h-12" :stroke-width="1.5" />
              </div>
              <span class="type-label">Prova</span>
              <span class="type-desc"
                >Teste de aprendizado com questões objetivas e nota mínima.</span
              >
            </button>
          </div>
        </div>

        <!-- ── Footer ─────────────────────────────────────────────────── -->
        <div
          class="flex items-center justify-between px-8 py-5 border-t border-zinc-100 dark:border-zinc-700"
        >
          <button type="button" class="footer-cancel" @click="$emit('close')">Cancelar</button>
          <button
            type="button"
            class="footer-primary"
            :disabled="!selected"
            data-testid="chooser-continue"
            @click="$emit('select', selected)"
          >
            Continuar
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M9 5l7 7-7 7"
              />
            </svg>
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
/**
 * NodeContentChooser — passo extra no início do wizard de um módulo sem prova:
 * pergunta se vai criar uma aula ou a prova. Quem orquestra os passos seguintes é o NodeCard.
 * Etapas: aula = 1 + 3 (tipo, upload, detalhes); prova = 1 + 2 (informações, perguntas).
 */
import { ref, computed } from 'vue'
import { Check, ClipboardCheck, PlayCircle } from 'lucide-vue-next'
import { useTenantColors } from '@/composables/useTenantColors'

const { primaryColor } = useTenantColors()

defineProps({
  moduleName: { type: String, default: '' },
})

defineEmits(['close', 'select'])

const selected = ref(null)
// Sem escolha ainda, mostra o caminho mais longo (aula).
const totalSteps = computed(() => (selected.value === 'exam' ? 3 : 4))
</script>

<style scoped>
.modal-card {
  background-color: white;
  border-radius: 1.25rem;
  box-shadow: 0 25px 60px -12px rgb(0 0 0 / 0.45);
  border: 1px solid rgb(228, 228, 231);
  overflow: hidden;
}
.dark .modal-card {
  background-color: rgb(24, 24, 27);
  border-color: rgb(63, 63, 70);
}

.step-dot {
  display: block;
  width: 0.5rem;
  height: 0.5rem;
  border-radius: 9999px;
  background-color: rgb(228, 228, 231);
  transition:
    background-color 0.3s,
    width 0.3s;
}
.dark .step-dot {
  background-color: rgb(63, 63, 70);
}
.step-dot-active {
  background-color: v-bind('primaryColor');
  width: 1.5rem;
}

.type-card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  padding: 2rem 1.5rem;
  border: 1.5px solid rgb(228, 228, 231);
  border-radius: 1rem;
  transition: all 0.18s;
  cursor: pointer;
}
.type-card:hover {
  border-color: v-bind('primaryColor');
  box-shadow: 0 0 0 3px v-bind('primaryColor + "20"');
  transform: translateY(-2px);
}
.dark .type-card {
  border-color: rgb(63, 63, 70);
}
/* Selecionado: cartão cheio na cor do tenant, ícone e texto brancos, brilho suave embaixo. */
.type-card-selected,
.type-card-selected:hover,
.dark .type-card-selected {
  border-color: transparent;
  background-image: linear-gradient(160deg, rgb(255 255 255 / 0.16), rgb(255 255 255 / 0) 55%);
  background-color: v-bind('primaryColor');
  box-shadow: none;
  transform: translateY(-2px);
}
.type-card-selected .type-label,
.dark .type-card-selected .type-label {
  color: white;
}
.type-card-selected .type-desc,
.dark .type-card-selected .type-desc {
  color: rgb(255 255 255 / 0.85);
}

.type-check {
  position: absolute;
  top: 0.75rem;
  right: 0.75rem;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 1.375rem;
  height: 1.375rem;
  border-radius: 9999px;
  background-color: white;
  color: v-bind('primaryColor');
  box-shadow: 0 2px 6px rgb(0 0 0 / 0.18);
}

.type-icon-wrap {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 5.5rem;
  height: 5.5rem;
  border-radius: 1.25rem;
  background-color: rgb(244, 244, 245);
  color: rgb(113, 113, 122);
  transition: all 0.18s;
}
.dark .type-icon-wrap {
  background-color: rgb(39, 39, 42);
  color: rgb(161, 161, 170);
}
.type-card-selected .type-icon-wrap {
  background-color: rgb(255 255 255 / 0.2);
  color: white;
}

.type-label {
  font-size: 1.0625rem;
  font-weight: 600;
  color: rgb(24, 24, 27);
}
.dark .type-label {
  color: rgb(244, 244, 245);
}
.type-desc {
  font-size: 0.8125rem;
  line-height: 1.5;
  text-align: center;
  color: rgb(113, 113, 122);
  transition: color 0.18s;
}
.dark .type-desc {
  color: rgb(161, 161, 170);
}
.footer-cancel {
  font-size: 0.9375rem;
  font-weight: 500;
  color: rgb(113, 113, 122);
  padding: 0.5rem 0.875rem;
  border-radius: 0.5rem;
  transition:
    color 0.15s,
    background 0.15s;
}
.footer-cancel:hover {
  color: rgb(24, 24, 27);
  background: rgb(244, 244, 245);
}
.dark .footer-cancel {
  color: rgb(161, 161, 170);
}
.dark .footer-cancel:hover {
  color: rgb(244, 244, 245);
  background: rgb(39, 39, 42);
}

.footer-primary {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.625rem 1.375rem;
  font-size: 0.9375rem;
  font-weight: 600;
  color: white;
  background-color: v-bind('primaryColor');
  border-radius: 0.75rem;
  transition: all 0.18s;
}
.footer-primary:hover:not(:disabled) {
  filter: brightness(0.92);
  transform: translateY(-1px);
  box-shadow: 0 4px 14px v-bind('primaryColor + "50"');
}
.footer-primary:disabled {
  opacity: 0.45;
  cursor: not-allowed;
  transform: none;
  box-shadow: none;
}
</style>
