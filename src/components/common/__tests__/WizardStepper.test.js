import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import WizardStepper from '@/components/common/WizardStepper.vue'

vi.mock('@/composables/useTenantColors', () => ({
  useTenantColors: vi.fn(() => ({ primaryColor: ref('#000000') })),
}))

const steps = [
  { key: 'info', label: 'Informações' },
  { key: 'curriculum', label: 'Currículo' },
  { key: 'exam', label: 'Prova final', optional: true },
  { key: 'price', label: 'Preço' },
]

const mountStepper = (props = {}) =>
  mount(WizardStepper, { props: { steps, current: 2, ...props } })

const step = (w, n) => w.find(`[data-testid="step-${n}"]`)

describe('WizardStepper — renderização', () => {
  it('mostra uma etapa por item, com o nome', () => {
    const w = mountStepper()
    expect(w.findAll('li')).toHaveLength(4)
    expect(w.text()).toContain('Informações')
    expect(w.text()).toContain('Preço')
  })

  it('só liga as etapas entre si (uma linha a menos que etapas)', () => {
    expect(mountStepper().findAll('.connector')).toHaveLength(3)
  })

  it('marca como concluídas as linhas antes da etapa atual', () => {
    const w = mountStepper({ current: 3 })
    expect(w.findAll('.connector--done')).toHaveLength(2)
  })

  it('a etapa atual leva aria-current="step" e as outras não', () => {
    const w = mountStepper({ current: 2 })
    expect(step(w, 2).attributes('aria-current')).toBe('step')
    expect(step(w, 1).attributes('aria-current')).toBeUndefined()
    expect(step(w, 3).attributes('aria-current')).toBeUndefined()
  })

  it('estados: concluída, atual e próxima', () => {
    const w = mountStepper({ current: 2 })
    expect(step(w, 1).classes()).toContain('step--done')
    expect(step(w, 2).classes()).toContain('step--current')
    expect(step(w, 3).classes()).toContain('step--todo')
    expect(step(w, 4).classes()).toContain('step--todo')
  })

  it('concluída mostra o check; atual e próximas mostram o número', () => {
    const w = mountStepper({ current: 3 })
    expect(step(w, 1).find('.step__circle').text()).toBe('')
    expect(step(w, 3).find('.step__circle').text()).toBe('3')
    expect(step(w, 4).find('.step__circle').text()).toBe('4')
  })

  it('etapa opcional mostra o rótulo "Opcional" (e as outras não)', () => {
    const w = mountStepper()
    expect(step(w, 3).find('.step__optional').text()).toBe('Opcional')
    expect(step(w, 1).find('.step__optional').exists()).toBe(false)
  })

  it('o texto de "Opcional" pode ser traduzido', () => {
    const w = mountStepper({ optionalLabel: 'Optional' })
    expect(step(w, 3).find('.step__optional').text()).toBe('Optional')
  })
})

describe('WizardStepper — navegação', () => {
  it('clicar numa etapa concluída emite select com o número dela', async () => {
    const w = mountStepper({ current: 3 })
    await step(w, 1).trigger('click')
    expect(w.emitted('select')).toEqual([[1]])
  })

  it('só etapas concluídas são clicáveis', () => {
    const w = mountStepper({ current: 3 })
    expect(step(w, 1).element.disabled).toBe(false)
    expect(step(w, 2).element.disabled).toBe(false)
    expect(step(w, 3).element.disabled).toBe(true)
    expect(step(w, 4).element.disabled).toBe(true)
  })

  it('na primeira etapa nada é clicável', () => {
    const w = mountStepper({ current: 1 })
    expect([1, 2, 3, 4].every((n) => step(w, n).element.disabled)).toBe(true)
  })

  it('clicar na etapa atual ou numa futura não emite nada', async () => {
    const w = mountStepper({ current: 2 })
    await step(w, 2).trigger('click')
    await step(w, 4).trigger('click')
    expect(w.emitted('select')).toBeUndefined()
  })

  it('disabled trava até as etapas concluídas', async () => {
    const w = mountStepper({ current: 3, disabled: true })
    expect(step(w, 1).element.disabled).toBe(true)
    await step(w, 1).trigger('click')
    expect(w.emitted('select')).toBeUndefined()
  })
})
