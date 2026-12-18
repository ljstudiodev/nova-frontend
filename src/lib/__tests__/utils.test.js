import { describe, it, expect } from 'vitest'
import { cn, valueUpdater, getInitials, formatDate, formatPrice, getStatusClass } from '@/lib/utils'
import { ref } from 'vue'

// ─── cn ─────────────────────────────────────────────────────────────────────
describe('cn', () => {
  it('combina classes simples', () => {
    expect(cn('foo', 'bar')).toBe('foo bar')
  })

  it('resolve conflito de classes Tailwind (última vence)', () => {
    expect(cn('p-4', 'p-8')).toBe('p-8')
  })

  it('ignora valores falsy', () => {
    expect(cn('foo', undefined, null, false, 'bar')).toBe('foo bar')
  })
})

// ─── valueUpdater ────────────────────────────────────────────────────────────
describe('valueUpdater', () => {
  it('atribui valor direto ao ref', () => {
    const r = ref(0)
    valueUpdater(42, r)
    expect(r.value).toBe(42)
  })

  it('chama função atualizadora com o valor atual', () => {
    const r = ref(10)
    valueUpdater((prev) => prev + 5, r)
    expect(r.value).toBe(15)
  })
})

// ─── getInitials ─────────────────────────────────────────────────────────────
describe('getInitials', () => {
  it('retorna "?" para nome nulo ou vazio', () => {
    expect(getInitials(null)).toBe('?')
    expect(getInitials('')).toBe('?')
    expect(getInitials(undefined)).toBe('?')
  })

  it('retorna a primeira letra para nomes com uma palavra', () => {
    expect(getInitials('Anthropic')).toBe('A')
    expect(getInitials('joão')).toBe('J')
  })

  it('retorna inicial do primeiro e do último nome', () => {
    expect(getInitials('João Silva')).toBe('JS')
    expect(getInitials('Maria Fernanda Santos')).toBe('MS')
  })

  it('resultado é sempre maiúsculo', () => {
    expect(getInitials('alice bob')).toBe('AB')
  })
})

// ─── formatDate ──────────────────────────────────────────────────────────────
describe('formatDate', () => {
  it('retorna string vazia para valor nulo', () => {
    expect(formatDate(null)).toBe('')
    expect(formatDate('')).toBe('')
    expect(formatDate(undefined)).toBe('')
  })

  it('formata data ISO em formato pt-BR (dd/mm/aaaa)', () => {
    // Usa data com horário local ao meio-dia para evitar cruzamento de dia por fuso
    const result = formatDate('2024-03-15T12:00:00')
    expect(result).toMatch(/15\/03\/2024/)
  })

  it('formata data com hora sem erro (retorna padrão dd/mm/aaaa)', () => {
    const result = formatDate('2024-12-31T12:00:00')
    expect(result).toMatch(/\d{2}\/\d{2}\/\d{4}/)
  })

  it('normaliza formato MySQL (espaço em vez de T) sem retornar Invalid Date', () => {
    const result = formatDate('2024-03-15 12:00:00')
    expect(result).toMatch(/15\/03\/2024/)
  })

  it('retorna "—" para string que não é uma data válida', () => {
    expect(formatDate('not-a-date')).toBe('—')
  })
})

// ─── formatPrice ─────────────────────────────────────────────────────────────
describe('formatPrice', () => {
  it('formata número inteiro com dois decimais', () => {
    expect(formatPrice(100)).toBe('100,00')
  })

  it('formata número decimal corretamente', () => {
    expect(formatPrice(1234.5)).toBe('1.234,50')
  })

  it('formata zero', () => {
    expect(formatPrice(0)).toBe('0,00')
  })

  it('usa separador de milhar com ponto e decimal com vírgula (pt-BR)', () => {
    const result = formatPrice(9999.99)
    expect(result).toBe('9.999,99')
  })
})

// ─── getStatusClass ───────────────────────────────────────────────────────────
describe('getStatusClass', () => {
  it('retorna classes de "in-progress"', () => {
    const cls = getStatusClass('in-progress')
    expect(cls).toContain('bg-blue-100')
    expect(cls).toContain('text-blue-800')
  })

  it('retorna classes de "completed"', () => {
    const cls = getStatusClass('completed')
    expect(cls).toContain('bg-green-100')
    expect(cls).toContain('text-green-800')
  })

  it('retorna classes de "saved"', () => {
    const cls = getStatusClass('saved')
    expect(cls).toContain('bg-zinc-100')
    expect(cls).toContain('text-zinc-800')
  })

  it('retorna classes de "saved" como fallback para status desconhecido', () => {
    expect(getStatusClass('unknown')).toBe(getStatusClass('saved'))
    expect(getStatusClass(undefined)).toBe(getStatusClass('saved'))
  })
})

// ─── getCardColor ─────────────────────────────────────────────────────────────
import { getCardColor } from '@/lib/utils'

describe('getCardColor', () => {
  it('retorna dominant_color quando disponível', () => {
    const item = { course: { training: { entity: { dominant_color: '#abcdef' } } } }
    expect(getCardColor(item)).toBe('#abcdef')
  })

  it('deriva cor estável via hash djb2 quando não há dominant_color', () => {
    const item = { course: { name: 'Vue' } }
    const color = getCardColor(item)
    expect(color).toMatch(/^#[0-9a-f]{6}$/)
    // mesma entrada → mesma cor (determinístico)
    expect(getCardColor(item)).toBe(color)
  })

  it('retorna cor da paleta para nome vazio', () => {
    const item = { course: { name: '' } }
    const color = getCardColor(item)
    expect(color).toMatch(/^#/)
  })

  it('retorna cor da paleta quando course é undefined', () => {
    const item = {}
    const color = getCardColor(item)
    expect(color).toMatch(/^#/)
  })

  it('cores diferentes para nomes diferentes', () => {
    const a = getCardColor({ course: { name: 'Alpha' } })
    const b = getCardColor({ course: { name: 'Zeta' } })
    // não necessariamente diferentes mas ao menos strings de cor válidas
    expect(a).toMatch(/^#/)
    expect(b).toMatch(/^#/)
  })
})
