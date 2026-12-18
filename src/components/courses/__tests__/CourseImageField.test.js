import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import CourseImageField from '@/components/courses/CourseImageField.vue'

const i18n = createI18n({
  legacy: false,
  locale: 'pt',
  messages: {
    pt: {
      course_image: {
        label: 'Imagem de capa',
        hint: 'dica',
        drop: 'Clique ou arraste',
        change: 'Trocar',
        remove: 'Remover',
        uploading: 'Enviando...',
        error_type: 'Tipo inválido',
      },
    },
  },
})

const mountField = (props = {}) => mount(CourseImageField, { props, global: { plugins: [i18n] } })
const png = () => new File(['x'], 'c.png', { type: 'image/png' })

describe('CourseImageField', () => {
  it('sem imagem mostra a área de arrastar/clicar', () => {
    const w = mountField()
    expect(w.text()).toContain('Clique ou arraste')
    expect(w.find('[data-testid="course-image-preview"]').exists()).toBe(false)
  })

  it('com url mostra a prévia e o botão de remover', () => {
    const w = mountField({ url: 'https://pub/c.png' })
    expect(w.get('[data-testid="course-image-preview"]').attributes('src')).toBe('https://pub/c.png')
    expect(w.find('[data-testid="course-image-remove"]').exists()).toBe(true)
  })

  it('emite clear ao remover', async () => {
    const w = mountField({ url: 'https://pub/c.png' })
    await w.get('[data-testid="course-image-remove"]').trigger('click')
    expect(w.emitted('clear')).toHaveLength(1)
  })

  it('emite select com o arquivo escolhido', async () => {
    const w = mountField()
    const input = w.get('[data-testid="course-image-input"]')
    const file = png()
    Object.defineProperty(input.element, 'files', { value: [file], configurable: true })
    await input.trigger('change')
    expect(w.emitted('select')[0][0]).toBe(file)
  })

  it('ignora a escolha quando nenhum arquivo é selecionado', async () => {
    const w = mountField()
    const input = w.get('[data-testid="course-image-input"]')
    Object.defineProperty(input.element, 'files', { value: [], configurable: true })
    await input.trigger('change')
    expect(w.emitted('select')).toBeUndefined()
  })

  it('emite select ao soltar um arquivo na área', async () => {
    const w = mountField()
    const file = png()
    await w.get('[data-testid="course-image-drop"]').trigger('drop', { dataTransfer: { files: [file] } })
    expect(w.emitted('select')[0][0]).toBe(file)
  })

  it('soltar sem arquivo não emite nada', async () => {
    const w = mountField()
    await w.get('[data-testid="course-image-drop"]').trigger('drop', { dataTransfer: { files: [] } })
    expect(w.emitted('select')).toBeUndefined()
  })

  it('desabilitado ignora soltar arquivo e desabilita o botão de remover', async () => {
    const w = mountField({ url: 'x', disabled: true })
    await w.get('[data-testid="course-image-drop"]').trigger('drop', { dataTransfer: { files: [png()] } })
    expect(w.emitted('select')).toBeUndefined()
    expect(w.get('[data-testid="course-image-remove"]').attributes('disabled')).toBeDefined()
  })

  it('arrastar sobre a área e sair não quebra', async () => {
    const w = mountField()
    const drop = w.get('[data-testid="course-image-drop"]')
    await drop.trigger('dragover')
    await drop.trigger('dragleave')
    expect(w.exists()).toBe(true)
  })

  it('mostra a mensagem de erro traduzida', () => {
    const w = mountField({ errorKey: 'course_image.error_type' })
    expect(w.get('[data-testid="course-image-error"]').text()).toBe('Tipo inválido')
  })

  it('mostra "enviando" enquanto envia e não há erro', () => {
    expect(mountField({ uploading: true }).text()).toContain('Enviando...')
  })
})

describe('CourseImageField — orientação 16:9', () => {
  it('a prévia usa a moldura 16:9', () => {
    const w = mountField({ url: 'https://pub/c.png' })
    const classes = w.get('[data-testid="course-image-preview"]').classes()
    expect(classes).toContain('aspect-video')
    expect(classes).not.toContain('h-32')
  })

  it('mostra o aviso quando existe e não há erro', () => {
    const w = mountField({ url: 'https://pub/c.png', warningKey: 'course_image.warning_ratio' })
    expect(w.find('[data-testid="course-image-warning"]').exists()).toBe(true)
  })

  it('o erro tem prioridade sobre o aviso', () => {
    const w = mountField({ errorKey: 'course_image.error_type', warningKey: 'course_image.warning_ratio' })
    expect(w.find('[data-testid="course-image-error"]').exists()).toBe(true)
    expect(w.find('[data-testid="course-image-warning"]').exists()).toBe(false)
  })

  it('sem aviso não mostra nada', () => {
    const w = mountField({ url: 'https://pub/c.png' })
    expect(w.find('[data-testid="course-image-warning"]').exists()).toBe(false)
  })
})
