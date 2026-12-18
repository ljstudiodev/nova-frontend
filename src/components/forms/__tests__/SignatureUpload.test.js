import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import SignatureUpload from '@/components/forms/SignatureUpload.vue'

const i18n = createI18n({
  legacy: false,
  locale: 'pt',
  messages: {
    pt: {
      signature: {
        preview_alt: 'Prévia da assinatura',
        empty: 'Nenhuma imagem escolhida',
        choose: 'Escolher imagem',
        replace: 'Substituir imagem',
        remove: 'Remover',
        hint: 'PNG ou JPG',
      },
    },
  },
})

const mountUpload = (props = {}) => mount(SignatureUpload, { props, global: { plugins: [i18n] } })

describe('SignatureUpload', () => {
  it('sem imagem mostra o estado vazio e o botão "Escolher imagem"', () => {
    const w = mountUpload()
    expect(w.text()).toContain('Nenhuma imagem escolhida')
    expect(w.find('[data-testid="signature-choose"]').text()).toBe('Escolher imagem')
    expect(w.find('[data-testid="signature-preview"]').exists()).toBe(false)
    expect(w.find('[data-testid="signature-remove"]').exists()).toBe(false)
  })

  it('com imagem mostra a prévia sobre fundo claro e troca o botão para "Substituir imagem"', () => {
    const w = mountUpload({ preview: 'data:image/png;base64,AAAA' })
    const img = w.find('[data-testid="signature-preview"]')
    expect(img.attributes('src')).toBe('data:image/png;base64,AAAA')
    expect(img.element.parentElement.className).toContain('bg-white')
    expect(w.find('[data-testid="signature-choose"]').text()).toBe('Substituir imagem')
  })

  it('o botão abre o seletor de arquivos', async () => {
    const w = mountUpload()
    const click = vi.spyOn(w.find('[data-testid="signature-input"]').element, 'click')
    await w.find('[data-testid="signature-choose"]').trigger('click')
    expect(click).toHaveBeenCalled()
  })

  it('o input só aceita PNG e JPG', () => {
    expect(mountUpload().find('[data-testid="signature-input"]').attributes('accept')).toBe('image/png,image/jpeg')
  })

  it('emite select com o arquivo escolhido e zera o input', async () => {
    const w = mountUpload()
    const input = w.find('[data-testid="signature-input"]')
    const file = new File(['x'], 's.png', { type: 'image/png' })
    Object.defineProperty(input.element, 'files', { value: [file], configurable: true })
    await input.trigger('change')
    expect(w.emitted('select')[0]).toEqual([file])
    expect(input.element.value).toBe('')
  })

  it('cancelar o seletor (sem arquivo) não emite nada', async () => {
    const w = mountUpload()
    const input = w.find('[data-testid="signature-input"]')
    Object.defineProperty(input.element, 'files', { value: [], configurable: true })
    await input.trigger('change')
    expect(w.emitted('select')).toBeUndefined()
  })

  it('remover emite clear', async () => {
    const w = mountUpload({ preview: 'data:image/png;base64,AAAA' })
    await w.find('[data-testid="signature-remove"]').trigger('click')
    expect(w.emitted('clear')).toHaveLength(1)
  })

  it('mostra o erro recebido e desabilita os botões quando disabled', () => {
    const w = mountUpload({ preview: 'data:image/png;base64,AAAA', error: 'Use PNG', disabled: true })
    expect(w.find('[data-testid="signature-error"]').text()).toBe('Use PNG')
    expect(w.find('[data-testid="signature-choose"]').attributes('disabled')).toBeDefined()
    expect(w.find('[data-testid="signature-remove"]').attributes('disabled')).toBeDefined()
  })
})
