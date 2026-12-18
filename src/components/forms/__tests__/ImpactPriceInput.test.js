import { mount } from '@vue/test-utils'
import ImpactPriceInput from '@/components/forms/ImpactPriceInput.vue'

const mountPrice = (props = {}, options = {}) =>
  mount(ImpactPriceInput, {
    props: { label: 'Preço', ...props },
    attachTo: document.body,
    ...options,
  })

const root = (w) => w.find('[data-testid="impact-price"]')
const display = (w) => w.find('[data-testid="price-display"]')
const field = (w) => w.find('[data-testid="impact-price-field"]')
const shown = (w) =>
  w
    .find('.price-input__digits')
    .findAll('span')
    .map((s) => s.text())
    .join('')
const typedIds = (w) => w.findAll('[data-typed="true"]').map((s) => s.attributes('data-testid'))
const typedChars = (w) => w.findAll('[data-typed="true"]').map((s) => s.text())

afterEach(() => {
  document.body.innerHTML = ''
})

describe('ImpactPriceInput — exibição', () => {
  it('sem valor, mostra "0,00" apagado e nenhum dígito digitado', () => {
    const w = mountPrice()
    expect(root(w).classes()).toContain('is-empty')
    expect(w.find('[data-testid="price-placeholder"]').text()).toBe('0,00')
    expect(w.findAll('[data-typed="true"]')).toHaveLength(0)
  })

  it.each([
    ['0,05', '0,05'],
    ['0,53', '0,53'],
    ['5,30', '5,30'],
    ['12,34', '12,34'],
    ['123,45', '123,45'],
    ['1.234,56', '1.234,56'],
    ['12.345,67', '12.345,67'],
    ['123.456,78', '123.456,78'],
  ])('o valor "%s" aparece formatado como "%s"', (value, expected) => {
    expect(shown(mountPrice({ modelValue: value }))).toBe(expected)
  })

  it('valor zero digitado ("0,00") aparece normal, não apagado', () => {
    const w = mountPrice({ modelValue: '0,00' })
    expect(root(w).classes()).not.toContain('is-empty')
    expect(shown(w)).toBe('0,00')
    expect(w.findAll('[data-typed="true"]')).toHaveLength(0)
  })

  it('mostra o prefixo da moeda e permite trocá-lo', () => {
    expect(mountPrice().find('.price-input__prefix').text()).toBe('R$')
    expect(mountPrice({ prefix: '$' }).find('.price-input__prefix').text()).toBe('$')
  })

  it('o rótulo fica ligado ao campo', () => {
    const w = mountPrice({ id: 'price' })
    expect(w.find('label').text()).toBe('Preço')
    expect(w.find('label').attributes('for')).toBe('price')
    expect(field(w).attributes('id')).toBe('price')
    expect(field(w).attributes('aria-label')).toBe('Preço')
  })

  it('sem rótulo, não desenha o <label>', () => {
    expect(mountPrice({ label: '' }).find('label').exists()).toBe(false)
  })

  it('o visual fica escondido de leitores de tela (o campo é quem fala)', () => {
    expect(display(mountPrice({ modelValue: '1,00' })).attributes('aria-hidden')).toBe('true')
  })

  it('não desenha cursor piscando', () => {
    expect(mountPrice({ modelValue: '1,00' }).find('.price-input__caret').exists()).toBe(false)
  })

})

describe('ImpactPriceInput — digitar: o dígito novo chega, os outros ficam', () => {
  it('cada dígito digitado entra com identidade própria e os anteriores mantêm a sua', async () => {
    const w = mountPrice()
    await w.setProps({ modelValue: '0,05' })
    const first = typedIds(w)
    expect(typedChars(w)).toEqual(['5'])

    await w.setProps({ modelValue: '0,53' })
    const second = typedIds(w)
    expect(typedChars(w)).toEqual(['5', '3'])
    expect(second[0]).toBe(first[0]) // o "5" continua sendo o mesmo elemento: só desliza
    expect(second).toHaveLength(2)

    await w.setProps({ modelValue: '5,30' })
    expect(typedChars(w)).toEqual(['5', '3', '0'])
    expect(typedIds(w).slice(0, 2)).toEqual(second)
  })

  it('o número lido na tela acompanha a digitação, centavos primeiro', async () => {
    const w = mountPrice()
    const steps = ['0,01', '0,12', '1,23', '12,34', '123,45', '1.234,56']
    for (const value of steps) {
      await w.setProps({ modelValue: value })
      expect(shown(w)).toBe(value)
    }
    expect(typedChars(w)).toEqual(['1', '2', '3', '4', '5', '6'])
  })

  it('ao ganhar a casa dos milhares, o ponto entra sem trocar os dígitos existentes', async () => {
    const w = mountPrice({ modelValue: '999,99' })
    const before = typedIds(w)
    await w.setProps({ modelValue: '9.999,99' })
    expect(shown(w)).toBe('9.999,99')
    expect(typedIds(w).slice(0, 5)).toEqual(before.concat(typedIds(w)[5]).slice(0, 5))
    expect(w.find('[data-testid="sep-dot-1"]').exists()).toBe(true)
  })

  it('os zeros de preenchimento não são dígitos digitados (não recebem o efeito)', () => {
    const w = mountPrice({ modelValue: '0,05' })
    expect(w.findAll('.pad')).toHaveLength(2)
    expect(w.findAll('[data-typed="true"]')).toHaveLength(1)
  })

  it('digitar um zero à direita acrescenta um dígito "0" digitado', async () => {
    const w = mountPrice({ modelValue: '0,05' })
    await w.setProps({ modelValue: '0,50' })
    expect(typedChars(w)).toEqual(['5', '0'])
  })

  it('o 0 digitado com o campo vazio só mostra "0,00" (sem dígito digitado)', async () => {
    const w = mountPrice()
    await w.setProps({ modelValue: '0,00' })
    expect(shown(w)).toBe('0,00')
    expect(w.findAll('[data-typed="true"]')).toHaveLength(0)
  })
})

describe('ImpactPriceInput — apagar e outras mudanças', () => {
  it('apagar tira o último dígito, e os outros continuam os mesmos', async () => {
    const w = mountPrice({ modelValue: '1,23' })
    const ids = typedIds(w)
    await w.setProps({ modelValue: '0,12' })
    expect(typedChars(w)).toEqual(['1', '2'])
    expect(typedIds(w)).toEqual(ids.slice(0, 2))
    expect(shown(w)).toBe('0,12')
  })

  it('apagar até o último dígito volta ao "0,00" de preenchimento e depois ao vazio', async () => {
    const w = mountPrice({ modelValue: '0,05' })
    await w.setProps({ modelValue: '0,00' })
    expect(shown(w)).toBe('0,00')
    expect(w.findAll('[data-typed="true"]')).toHaveLength(0)
    await w.setProps({ modelValue: '' })
    expect(root(w).classes()).toContain('is-empty')
    expect(w.find('[data-testid="price-placeholder"]').exists()).toBe(true)
  })

  it('colar ou trocar o valor de uma vez redesenha o número certo', async () => {
    const w = mountPrice({ modelValue: '1,00' })
    await w.setProps({ modelValue: '4.990,00' })
    expect(shown(w)).toBe('4.990,00')
    expect(typedChars(w)).toEqual(['4', '9', '9', '0', '0', '0'])
  })

  it('o valor salvo ao abrir a tela aparece de uma vez, com os dígitos certos', () => {
    const w = mountPrice({ modelValue: '49,90' })
    expect(shown(w)).toBe('49,90')
    expect(typedChars(w)).toEqual(['4', '9', '9', '0'])
  })

  it('o mesmo valor reenviado não mexe nos dígitos', async () => {
    const w = mountPrice({ modelValue: '1,23' })
    const ids = typedIds(w)
    await w.setProps({ modelValue: '1,23' })
    expect(typedIds(w)).toEqual(ids)
  })
})

describe('ImpactPriceInput — foco e teclado', () => {
  it('o campo real recebe o valor mascarado', () => {
    expect(field(mountPrice({ modelValue: '12,34' })).element.value).toBe('12,34')
  })

  it('clicar no número foca o campo', async () => {
    const w = mountPrice()
    await display(w).trigger('click')
    expect(document.activeElement).toBe(field(w).element)
  })

  it('focus() exposto foca o campo', () => {
    const w = mountPrice()
    w.vm.focus()
    expect(document.activeElement).toBe(field(w).element)
  })

  it('Enter emite enter, sem enviar formulário', async () => {
    const w = mountPrice()
    await field(w).trigger('keydown.enter')
    expect(w.emitted('enter')).toHaveLength(1)
  })

  it('o evento de digitação do campo sobe até a raiz, onde o pai aplica a máscara', async () => {
    const onInput = vi.fn()
    const w = mount(ImpactPriceInput, { props: { label: 'Preço' }, attrs: { onInput } })
    await field(w).trigger('input')
    expect(onInput).toHaveBeenCalled()
    expect(onInput.mock.calls[0][0].target).toBe(field(w).element)
  })

  it('o campo é numérico, sem autocompletar', () => {
    const f = field(mountPrice())
    expect(f.attributes('inputmode')).toBe('numeric')
    expect(f.attributes('autocomplete')).toBe('off')
  })
})

describe('ImpactPriceInput — erro', () => {
  it('aparece embaixo, como alerta, e marca o campo como inválido', () => {
    const w = mountPrice({ error: 'O preço deve ser maior ou igual a zero' })
    expect(w.find('[data-testid="impact-price-error"]').text()).toContain('maior ou igual a zero')
    expect(w.find('[data-testid="impact-price-error"]').attributes('role')).toBe('alert')
    expect(field(w).attributes('aria-invalid')).toBe('true')
    expect(root(w).classes()).toContain('has-error')
  })

  it('sem erro, não há alerta nem aria-invalid', () => {
    const w = mountPrice()
    expect(w.find('[data-testid="impact-price-error"]').exists()).toBe(false)
    expect(field(w).attributes('aria-invalid')).toBeUndefined()
  })
})
