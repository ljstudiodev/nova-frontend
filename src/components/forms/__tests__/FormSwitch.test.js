import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import FormSwitch from '@/components/forms/FormSwitch.vue'

vi.mock('@/composables/useTenantColors', () => ({
  useTenantColors: vi.fn(() => ({ primaryColor: ref('#ff0000'), secondaryColor: ref('#000000') })),
}))

const mountSwitch = (props = {}) => mount(FormSwitch, { props: { label: 'Curso ativo', ...props } })

describe('FormSwitch', () => {
  it('renderiza rótulo e dica', () => {
    const w = mountSwitch({ hint: 'Visível no catálogo' })
    expect(w.text()).toContain('Curso ativo')
    expect(w.text()).toContain('Visível no catálogo')
  })

  it('não renderiza a dica quando não informada', () => {
    const w = mountSwitch()
    expect(w.findAll('p')).toHaveLength(1)
  })

  it('reflete o estado em aria-checked', () => {
    expect(mountSwitch({ modelValue: true }).find('button').attributes('aria-checked')).toBe('true')
    expect(mountSwitch({ modelValue: false }).find('button').attributes('aria-checked')).toBe('false')
  })

  it('emite o valor invertido ao clicar', async () => {
    const off = mountSwitch({ modelValue: false })
    await off.find('button').trigger('click')
    expect(off.emitted('update:modelValue')[0]).toEqual([true])

    const on = mountSwitch({ modelValue: true })
    await on.find('button').trigger('click')
    expect(on.emitted('update:modelValue')[0]).toEqual([false])
  })
})
