import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import NodeContentChooser from '@/components/admin/NodeContentChooser.vue'

vi.mock('@/composables/useTenantColors', () => ({
  useTenantColors: vi.fn(() => ({ primaryColor: ref('#000000') })),
}))

const mountChooser = (props = {}) =>
  mount(NodeContentChooser, {
    props,
    global: { stubs: { Teleport: { template: '<div><slot /></div>' } } },
  })

describe('NodeContentChooser', () => {
  it('começa na etapa 1 de 4 (caminho da aula) e mostra o nome do módulo', () => {
    const w = mountChooser({ moduleName: 'Introdução' })
    expect(w.text()).toContain('Etapa 1 de 4')
    expect(w.text()).toContain('Introdução')
  })

  it('o botão Continuar fica desabilitado até escolher', () => {
    const w = mountChooser()
    expect(w.find('[data-testid="chooser-continue"]').element.disabled).toBe(true)
  })

  it('escolher "Prova" muda para 3 etapas e libera o Continuar', async () => {
    const w = mountChooser()
    await w.find('[data-testid="chooser-exam"]').trigger('click')
    expect(w.text()).toContain('Etapa 1 de 3')
    expect(w.find('[data-testid="chooser-continue"]').element.disabled).toBe(false)
  })

  it('escolher "Aula" mantém 4 etapas', async () => {
    const w = mountChooser()
    await w.find('[data-testid="chooser-lesson"]').trigger('click')
    expect(w.text()).toContain('Etapa 1 de 4')
  })

  it('emite select com o tipo escolhido ao continuar', async () => {
    const w = mountChooser()
    await w.find('[data-testid="chooser-exam"]').trigger('click')
    await w.find('[data-testid="chooser-continue"]').trigger('click')
    expect(w.emitted('select')[0]).toEqual(['exam'])
  })

  it('emite close ao cancelar', async () => {
    const w = mountChooser()
    await w.find('button.footer-cancel').trigger('click')
    expect(w.emitted('close')).toBeTruthy()
  })
})
