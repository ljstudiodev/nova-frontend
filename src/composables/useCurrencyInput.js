import { ref } from 'vue'

/**
 * Composable para formatação de valores monetários em Real Brasileiro (BRL)
 * Formata automaticamente enquanto o usuário digita
 */
export function useCurrencyInput(initialValue = 0) {
  const numericValue = ref(0)

  /**
   * Formata um número para o formato de moeda brasileira
   * @param {number} value - Valor numérico a ser formatado
   * @returns {string} Valor formatado (ex: "1.234,56")
   */
  const formatCurrency = (value) => {
    const num = parseFloat(value) || 0

    return num.toLocaleString('pt-BR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  }

  /**
   * Remove toda formatação e retorna apenas números
   * @param {string} value - Valor formatado
   * @returns {string} Apenas números
   */
  const unformatCurrency = (value) => {
    if (!value) return '0'
    return String(value).replace(/\D/g, '')
  }

  /**
   * Manipula o evento de input do campo
   * @param {Event} event - Evento de input
   */
  const handleInput = (event) => {
    const input = event.target

    let numbers = unformatCurrency(input.value)

    if (numbers.length > 8) {
      numbers = numbers.substring(0, 8)
    }

    const numeric = parseFloat(numbers) / 100 || 0

    numericValue.value = numeric

    const formatted = formatCurrency(numeric)
    input.value = formatted
  }

  /**
   * Manipula o evento de blur (perda de foco)
   * Garante que o valor está formatado corretamente
   */
  const handleBlur = (event) => {
    const input = event.target

    if (numericValue.value === 0) {
      input.value = ''
    } else {
      input.value = formatCurrency(numericValue.value)
    }
  }

  /**
   * Obtém o valor formatado atual
   * @returns {string} Valor formatado ou string vazia se for zero
   */
  const getDisplayValue = () => {
    if (numericValue.value === 0) {
      return ''
    }
    return formatCurrency(numericValue.value)
  }

  /**
   * Define o valor inicial ou atualiza o valor
   * @param {number} value - Valor numérico
   */
  const setValue = (value) => {
    const numeric = parseFloat(value) || 0
    numericValue.value = numeric
  }

  /**
   * Reseta o campo para zero
   */
  const reset = () => {
    numericValue.value = 0
  }

  setValue(initialValue)

  return {
    numericValue,
    handleInput,
    handleBlur,
    setValue,
    reset,
    formatCurrency,
    getDisplayValue,
  }
}
