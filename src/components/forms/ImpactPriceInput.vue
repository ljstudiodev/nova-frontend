<template>
  <div
    class="price-input"
    :class="{ 'is-empty': isEmpty, 'has-error': !!error }"
    data-testid="impact-price"
  >
    <label v-if="label" class="price-input__label" :for="id">{{ label }}</label>

    <!-- O número que a pessoa vê. O dígito digitado afunda como uma tecla e volta. -->
    <div
      class="price-input__display"
      aria-hidden="true"
      data-testid="price-display"
      @click="focus"
    >
      <span class="price-input__prefix">{{ prefix }}</span>

      <span v-if="isEmpty" class="price-input__placeholder" data-testid="price-placeholder">
        0,00
      </span>

      <TransitionGroup v-else tag="span" name="key" class="price-input__digits">
        <span
          v-for="item in items"
          :key="item.key"
          :class="item.kind"
          :data-testid="item.testid"
          :data-typed="item.kind === 'digit' ? 'true' : undefined"
        >
          {{ item.char }}
        </span>
      </TransitionGroup>
    </div>

    <!-- O campo de verdade: invisível, por cima do número, só para receber o teclado. -->
    <input
      :id="id"
      ref="inputEl"
      class="price-input__field"
      type="text"
      inputmode="numeric"
      autocomplete="off"
      :value="modelValue"
      :aria-label="label || undefined"
      :aria-invalid="error ? 'true' : undefined"
      data-testid="impact-price-field"
      @keydown.enter.prevent="$emit('enter')"
    />

    <p v-if="error" class="price-input__error" role="alert" data-testid="impact-price-error">
      {{ error }}
    </p>
  </div>
</template>

<script setup>
/**
 * ImpactPriceInput — campo de preço grande em que cada número digitado "vira" como a plaquinha de um
 * placar: o dígito novo gira para a frente, passa um pouco do ponto e assenta; os dígitos que já
 * estavam deslizam para a esquerda abrindo espaço. Apagar faz o último dígito sumir.
 *
 * Apresentação apenas: a máscara em reais fica com quem usa (o evento `input` do campo interno sobe
 * até a raiz, onde o pai escuta, e ele reescreve o valor do campo). O campo real é invisível e só
 * recebe o teclado; não há cursor desenhado.
 *
 * Como se sabe qual dígito é novo: o valor mascarado é lido em centavos. Se o novo valor é o antigo
 * com um dígito a mais (ou a menos), é digitação (ou apagar); qualquer outra mudança (colar, carregar
 * o preço salvo) só redesenha o número, sem o efeito.
 */
import { ref, computed, watch } from 'vue'

const props = defineProps({
  /** Valor já mascarado, ex.: "1.234,56". Vazio mostra "0,00" apagado. */
  modelValue: { type: String, default: '' },
  label: { type: String, default: '' },
  prefix: { type: String, default: 'R$' },
  error: { type: String, default: '' },
  id: { type: String, default: 'price' },
})

defineEmits(['enter'])

const inputEl = ref(null)

const isEmpty = computed(() => !props.modelValue)

// ── Dígitos digitados, cada um com identidade própria (é isso que permite o deslize e o "bate") ──
let nextId = 1
const centsOf = (value) => {
  const digits = String(value ?? '').replace(/\D/g, '')
  return digits ? Number(digits) : 0
}
const digitsOfCents = (cents) => (cents > 0 ? String(cents).split('').map(Number) : [])
const fromCents = (cents) => digitsOfCents(cents).map((d) => ({ id: nextId++, d }))
const matches = (list, cents) => list.map((h) => h.d).join('') === (cents > 0 ? String(cents) : '')

let previousCents = centsOf(props.modelValue)
const history = ref(fromCents(previousCents))

watch(
  () => props.modelValue,
  (value) => {
    const cents = centsOf(value)
    let next

    if (!value) {
      next = []
    } else if (cents !== previousCents && Math.floor(cents / 10) === previousCents) {
      next = [...history.value, { id: nextId++, d: cents % 10 }] // digitou um dígito
    } else if (cents !== previousCents && cents === Math.floor(previousCents / 10)) {
      next = history.value.slice(0, -1) // apagou o último
    } else if (cents === previousCents) {
      next = history.value
    } else {
      next = fromCents(cents) // colou ou carregou: redesenha sem efeito
    }

    history.value = matches(next, cents) ? next : fromCents(cents)
    previousCents = cents

  },
)

// ── O que é desenhado: zeros de preenchimento + dígitos digitados, com a vírgula e os pontos ──
const items = computed(() => {
  const typed = history.value
  const pads = Math.max(0, 3 - typed.length) // "0,05": sempre ao menos três casas
  const sequence = [
    ...Array.from({ length: pads }, (_, i) => ({ key: `pad-${i}`, char: '0', kind: 'pad' })),
    ...typed.map((h) => ({
      key: `d-${h.id}`,
      testid: `typed-${h.id}`,
      char: String(h.d),
      kind: 'digit',
    })),
  ]

  const out = []
  const total = sequence.length
  sequence.forEach((item, index) => {
    const fromRight = total - 1 - index // 0 é o último dígito
    out.push(item)
    if (fromRight === 2) {
      out.push({ key: 'comma', testid: 'sep-comma', char: ',', kind: 'separator' })
    } else if (fromRight > 2 && (fromRight - 2) % 3 === 0) {
      const group = (fromRight - 2) / 3
      out.push({ key: `dot-${group}`, testid: `sep-dot-${group}`, char: '.', kind: 'separator' })
    }
  })
  return out
})

const focus = () => inputEl.value?.focus()
defineExpose({ focus })
</script>

<style scoped>
.price-input {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
}

.price-input__label {
  margin-bottom: 0.75rem;
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: rgb(161, 161, 170);
}

.price-input__display {
  position: relative;
  display: flex;
  align-items: baseline;
  justify-content: center;
  font-size: 5rem;
  font-weight: 700;
  line-height: 1;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
  color: rgb(24, 24, 27);
  cursor: text;
}
.dark .price-input__display {
  color: white;
}
@media (min-width: 640px) {
  .price-input__display {
    font-size: 7rem;
  }
}

/* Valor ainda não digitado: "0,00" apagado. */
.is-empty .price-input__display {
  color: rgb(212, 212, 216);
}
.dark .is-empty .price-input__display {
  color: rgb(82, 82, 91);
}

.price-input__prefix {
  margin-right: 0.5rem;
  align-self: flex-start;
  margin-top: 0.4em;
  font-size: 0.3em;
  font-weight: 600;
  letter-spacing: 0;
  color: rgb(161, 161, 170);
}

.price-input__digits {
  position: relative;
  display: inline-flex;
  align-items: baseline;
}
.digit,
.pad {
  display: inline-block;
  width: 0.6em;
  text-align: center;
}
.separator {
  display: inline-block;
  width: 0.3em;
  text-align: center;
}

/* Deslize dos dígitos que já estavam, quando um novo chega ou um sai. */
.key-move {
  transition: transform 0.26s cubic-bezier(0.2, 0.9, 0.25, 1.15);
}

/* O dígito digitado vira para a frente como a plaquinha de um placar, passa um pouco e assenta. */
.digit.key-enter-active {
  transform-origin: 50% 100%;
  animation: flip 0.32s ease-out both;
}
@keyframes flip {
  0% {
    opacity: 0;
    transform: perspective(600px) rotateX(-95deg);
  }
  65% {
    opacity: 1;
    transform: perspective(600px) rotateX(12deg);
  }
  100% {
    opacity: 1;
    transform: perspective(600px) rotateX(0);
  }
}

/* Separador novo (ponto dos milhares) só aparece, sem alarde. */
.separator.key-enter-active {
  animation: sep-in 0.2s ease-out both;
}
@keyframes sep-in {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

/* Ao apagar, o dígito some encolhendo na própria largura (fica no fluxo, sem sobrepor os outros). */
.digit.key-leave-active {
  overflow: hidden;
  animation: out 0.16s ease-in both;
}
.pad.key-leave-active,
.separator.key-leave-active {
  display: none;
}
@keyframes out {
  to {
    width: 0;
    opacity: 0;
    transform: scale(0.6);
  }
}

/* O campo real cobre o número, invisível: clicar em qualquer lugar do valor digita nele. */
.price-input__field {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  cursor: text;
  font-size: 16px; /* evita o zoom automático do iOS ao focar */
}

.price-input__error {
  margin-top: 0.875rem;
  font-size: 0.875rem;
  text-align: center;
  color: rgb(220, 38, 38);
}
.dark .price-input__error {
  color: rgb(252, 165, 165);
}
.has-error .price-input__display {
  color: rgb(220, 38, 38);
}

@media (prefers-reduced-motion: reduce) {
  .key-move,
  .digit.key-enter-active,
  .separator.key-enter-active,
  .digit.key-leave-active {
    transition: none;
    animation: none;
  }
}
</style>
