import { describe, it, expect, vi } from 'vitest'
import { ref } from 'vue'
import { mount } from '@vue/test-utils'
import ModalBody from '@/components/modals/ModalBody.vue'
import FormInput from '@/components/forms/FormInput.vue'

vi.mock('@/composables/useTenantColors', () => ({
  useTenantColors: vi.fn(() => ({ primaryColor: ref('#ff0000'), secondaryColor: ref('#000000') })),
}))

describe('ModalBody', () => {
  it('renderiza o conteúdo com a superfície clara', () => {
    const w = mount(ModalBody, { slots: { default: '<p data-testid="x">oi</p>' } })
    expect(w.find('[data-testid="x"]').exists()).toBe(true)
    expect(w.classes()).toContain('bg-zinc-100')
    expect(w.classes()).toContain('overflow-y-auto')
  })

  it('campos dentro dela ficam flutuantes e sem borda sem props extras', () => {
    const dentro = mount({
      components: { ModalBody, FormInput },
      template: '<ModalBody><FormInput label="Nome" /></ModalBody>',
    })
    const input = dentro.find('input')
    expect(input.classes()).toContain('float-input')
    expect(input.classes()).toContain('border-transparent')
  })

  it('campos fora dela continuam no visual padrão', () => {
    const w = mount(FormInput, { props: { label: 'Nome' } })
    expect(w.find('input').classes()).not.toContain('float-input')
    expect(w.find('label').classes()).toContain('block')
  })
})
