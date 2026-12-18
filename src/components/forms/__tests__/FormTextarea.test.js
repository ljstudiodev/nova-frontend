import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import FormTextarea from '@/components/forms/FormTextarea.vue'
import ModalBody from '@/components/modals/ModalBody.vue'

vi.mock('@/composables/useTenantColors', () => ({
  useTenantColors: vi.fn(() => ({ primaryColor: ref('#ff0000'), secondaryColor: ref('#000000') })),
}))

const mountArea = (props = {}) => mount(FormTextarea, { props })

describe('FormTextarea — modo padrão', () => {
  it('renderiza o rótulo acima do campo', () => {
    const w = mountArea({ label: 'Conteúdo', id: 'c' })
    expect(w.find('label').classes()).toContain('block')
    expect(w.find('label').attributes('for')).toBe('c')
    expect(w.find('textarea').classes()).toContain('rounded-lg')
  })

  it('emite update:modelValue ao digitar', async () => {
    const w = mountArea({ modelValue: '' })
    await w.find('textarea').setValue('abc')
    expect(w.emitted('update:modelValue')[0]).toEqual(['abc'])
  })

  it('aplica as linhas e o asterisco de obrigatório', () => {
    const w = mountArea({ label: 'X', rows: 8, required: true })
    expect(w.find('textarea').attributes('rows')).toBe('8')
    expect(w.find('label').text()).toContain('*')
  })

  it('mostra erro com borda vermelha e dica', () => {
    const comErro = mountArea({ error: 'Inválido' })
    expect(comErro.text()).toContain('Inválido')
    expect(comErro.find('textarea').classes()).toContain('border-red-600')
    expect(mountArea({ hint: 'Ajuda' }).text()).toContain('Ajuda')
  })

  it('resize=false desliga o redimensionamento', () => {
    expect(mountArea({ resize: false }).find('textarea').classes()).toContain('resize-none')
    expect(mountArea().find('textarea').classes()).toContain('resize-y')
  })
})

describe('FormTextarea — rótulo flutuante', () => {
  it('flat: rótulo dentro do campo, sem borda visível e com sombra', () => {
    const w = mountArea({ label: 'Conteúdo', floating: true, flat: true })
    expect(w.findAll('label')).toHaveLength(1)
    expect(w.find('label').classes()).toContain('textarea-label-flat')
    const ta = w.find('textarea').classes()
    expect(ta).toContain('border-transparent')
    expect(ta).toContain('shadow-sm')
    expect(ta).toContain('pt-6')
  })

  it('outlined: rótulo sobe até a borda', () => {
    const w = mountArea({ label: 'Conteúdo', floating: true })
    expect(w.find('label').classes()).toContain('textarea-label-outlined')
    expect(w.find('textarea').classes()).toContain('border-zinc-300')
  })

  it('ícone reserva espaço à esquerda e desloca o rótulo', () => {
    const w = mountArea({ label: 'Conteúdo', floating: true, flat: true, icon: 'M0 0' })
    expect(w.find('textarea').classes()).toContain('pl-11')
    expect(w.find('label').classes()).toContain('left-11')
    expect(w.find('svg path').attributes('d')).toBe('M0 0')
  })

  it('herda floating e flat quando renderizado dentro de ModalBody', () => {
    const w = mount({
      components: { ModalBody, FormTextarea },
      template: '<ModalBody><FormTextarea label="Conteúdo" /></ModalBody>',
    })
    expect(w.find('label').classes()).toContain('textarea-label-flat')
    expect(w.find('textarea').classes()).toContain('border-transparent')
  })
})
