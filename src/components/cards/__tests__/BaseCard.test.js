import { mount } from '@vue/test-utils'
import BaseCard from '@/components/cards/BaseCard.vue'

const mountCard = (props = {}, slots = {}) =>
  mount(BaseCard, {
    props: { title: 'Card Teste', ...props },
    slots,
    global: {
      stubs: {
        PhImage: { template: '<svg class="ph-image-stub" />' },
      },
    },
  })

describe('BaseCard — renderização inicial', () => {
  it('renderiza o título', () => {
    const w = mountCard({ title: 'Meu Card' })
    expect(w.text()).toContain('Meu Card')
  })

  it('exibe a imagem quando imageSrc é fornecido', () => {
    const w = mountCard({ imageSrc: 'logo.png' })
    expect(w.find('img').exists()).toBe(true)
  })

  it('exibe ícone de fallback quando imageSrc não é fornecido', () => {
    const w = mountCard({ imageSrc: '' })
    expect(w.find('.ph-image-stub').exists()).toBe(true)
  })

  it('não exibe ícone de fallback quando imageSrc está presente', () => {
    const w = mountCard({ imageSrc: 'logo.png' })
    expect(w.find('.ph-image-stub').exists()).toBe(false)
  })

  it('aplica backgroundColor no estilo do header', () => {
    const w = mountCard({ backgroundColor: '#ff0000' })
    const header = w.find('.h-32')
    expect(header.attributes('style')).toContain('rgb(255, 0, 0)')
  })

  it('usa #f3f4f6 como cor de fundo padrão quando backgroundColor não é fornecido', () => {
    const w = mountCard({ backgroundColor: '' })
    const header = w.find('.h-32')
    expect(header.attributes('style')).toContain('rgb(243, 244, 246)')
  })
})

describe('BaseCard — eventos', () => {
  it('emite evento click ao clicar no card', async () => {
    const w = mountCard()
    await w.find('div').trigger('click')
    expect(w.emitted('click')).toHaveLength(1)
  })
})

describe('BaseCard — tratamento de erro de imagem', () => {
  it('define fallbackImage como src quando imagem falha e fallbackImage está definido', async () => {
    const w = mountCard({ imageSrc: 'broken.jpg', fallbackImage: 'fallback.jpg' })
    await w.find('img').trigger('error')
    expect(w.find('img').element.src).toContain('fallback.jpg')
  })

  it('oculta a imagem quando ocorre erro e não há fallbackImage', async () => {
    const w = mountCard({ imageSrc: 'broken.jpg' })
    await w.find('img').trigger('error')
    expect(w.find('img').element.style.display).toBe('none')
  })
})

describe('BaseCard — slots', () => {
  it('renderiza conteúdo do slot content', () => {
    const w = mountCard({}, { content: '<p class="slot-content">Conteúdo Custom</p>' })
    expect(w.find('.slot-content').exists()).toBe(true)
  })

  it('renderiza conteúdo do slot footer', () => {
    const w = mountCard({}, { footer: '<span class="slot-footer">Rodapé</span>' })
    expect(w.find('.slot-footer').exists()).toBe(true)
  })

  it('renderiza conteúdo do slot image-overlay', () => {
    const w = mountCard({}, { 'image-overlay': '<div class="slot-overlay">Overlay</div>' })
    expect(w.find('.slot-overlay').exists()).toBe(true)
  })
})
