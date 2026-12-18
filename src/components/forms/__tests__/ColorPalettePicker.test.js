import { mount } from '@vue/test-utils'
import ColorPalettePicker from '@/components/forms/ColorPalettePicker.vue'
import ModalBody from '@/components/modals/ModalBody.vue'

const palette = ['#112233', '#445566']

const mountPicker = (props = {}) =>
  mount(ColorPalettePicker, { props: { palette, ...props }, global: { stubs: { Teleport: true } } })

describe('ColorPalettePicker — modo padrão', () => {
  it('renderiza o rótulo acima, o swatch e o campo de texto', () => {
    const w = mountPicker({ label: 'Cor', modelValue: '#112233' })
    expect(w.find('label').text()).toContain('Cor')
    expect(w.find('input[readonly]').exists()).toBe(true)
    expect(w.find('[data-testid="color-field"]').exists()).toBe(false)
  })

  it('abre a paleta ao clicar e emite a cor escolhida', async () => {
    const w = mountPicker({ label: 'Cor' })
    await w.find('.group').trigger('click')
    const swatches = w.findAll('button[type="button"][style]')
    expect(swatches.length).toBeGreaterThan(0)
    await swatches[0].trigger('click')
    expect(w.emitted('update:modelValue')[0]).toEqual(['#112233'])
  })

  it('swatchOnly mantém o gatilho compacto mesmo com floating', () => {
    const w = mountPicker({ swatchOnly: true, floating: true })
    expect(w.find('[data-testid="color-field"]').exists()).toBe(false)
    expect(w.find('input[readonly]').exists()).toBe(false)
  })
})

describe('ColorPalettePicker — rótulo flutuante', () => {
  it('flat: rótulo dentro do campo, sem borda visível e com sombra', () => {
    const w = mountPicker({ label: 'Cor Dominante', floating: true, flat: true })
    const field = w.find('[data-testid="color-field"]')
    expect(field.exists()).toBe(true)
    expect(field.classes()).toContain('border-transparent')
    expect(field.classes()).toContain('shadow-sm')
    expect(w.findAll('label')).toHaveLength(0)
    expect(field.text()).toContain('Cor Dominante')
  })

  it('sem valor o rótulo fica parado; com valor ele sobe e mostra o hex', () => {
    const vazio = mountPicker({ label: 'Cor', floating: true, flat: true })
    expect(vazio.find('.color-float-label').classes()).not.toContain('color-float-label-up')
    const cheio = mountPicker({ label: 'Cor', floating: true, flat: true, modelValue: '#112233' })
    expect(cheio.find('.color-float-label').classes()).toContain('color-float-label-up')
    expect(cheio.find('[data-testid="color-field"]').text()).toContain('#112233')
  })

  it('outlined: mantém a borda cinza', () => {
    const w = mountPicker({ label: 'Cor', floating: true })
    expect(w.find('[data-testid="color-field"]').classes()).toContain('border-zinc-300')
  })

  it('erro deixa a borda vermelha e mostra a mensagem', () => {
    const w = mountPicker({ label: 'Cor', floating: true, flat: true, error: 'Obrigatória' })
    expect(w.find('[data-testid="color-field"]').classes()).toContain('!border-red-600')
    expect(w.text()).toContain('Obrigatória')
  })

  it('desabilitado mostra o placeholder como dica e não abre a paleta', async () => {
    const w = mountPicker({ label: 'Cor', floating: true, disabled: true, placeholder: 'Adicione uma logo primeiro' })
    expect(w.text()).toContain('Adicione uma logo primeiro')
    await w.find('[data-testid="color-field"]').trigger('click')
    expect(w.findAll('button[style]')).toHaveLength(0)
  })

  it('abre a paleta pelo campo flutuante', async () => {
    const w = mountPicker({ label: 'Cor', floating: true, flat: true })
    await w.find('[data-testid="color-field"]').trigger('click')
    expect(w.findAll('button[style]').length).toBeGreaterThan(0)
  })

  it('herda floating e flat dentro de ModalBody', () => {
    const w = mount({
      components: { ModalBody, ColorPalettePicker },
      template: '<ModalBody><ColorPalettePicker label="Cor" :palette="[]" /></ModalBody>',
    })
    expect(w.find('[data-testid="color-field"]').classes()).toContain('border-transparent')
  })
})
