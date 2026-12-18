import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import FormInput from '@/components/forms/FormInput.vue'

vi.mock('@/composables/useTenantColors', () => ({
  useTenantColors: vi.fn(() => ({ primaryColor: ref('#ff0000'), secondaryColor: ref('#000000') })),
}))

const mountInput = (props = {}, slots = {}) => mount(FormInput, { props, slots })

describe('FormInput — modo padrão', () => {
  it('renderiza o rótulo acima do campo', () => {
    const w = mountInput({ label: 'Nome', id: 'a' })
    const label = w.find('label')
    expect(label.text()).toContain('Nome')
    expect(label.classes()).toContain('block')
    expect(w.find('input').classes()).not.toContain('float-input')
  })

  it('emite update:modelValue ao digitar', async () => {
    const w = mountInput({ modelValue: '' })
    await w.find('input').setValue('abc')
    expect(w.emitted('update:modelValue')[0]).toEqual(['abc'])
  })

  it('mostra o asterisco quando obrigatório', () => {
    expect(mountInput({ label: 'Nome', required: true }).find('label').text()).toContain('*')
  })

  it('mostra erro e dica', () => {
    expect(mountInput({ error: 'Inválido' }).text()).toContain('Inválido')
    expect(mountInput({ hint: 'Ajuda' }).text()).toContain('Ajuda')
  })
})

describe('FormInput — rótulo flutuante e ícone', () => {
  it('o rótulo fica dentro do campo, depois do input', () => {
    const w = mountInput({ label: 'Nome', floating: true, id: 'n' })
    const label = w.find('label.float-label')
    expect(label.exists()).toBe(true)
    expect(label.attributes('for')).toBe('n')
    expect(w.find('input').classes()).toContain('float-input')
    expect(w.findAll('label')).toHaveLength(1)
  })

  it('usa um placeholder em branco para o :placeholder-shown funcionar', () => {
    expect(mountInput({ label: 'Nome', floating: true }).find('input').attributes('placeholder')).toBe(' ')
  })

  it('mantém o placeholder informado', () => {
    const w = mountInput({ label: 'CPF', floating: true, placeholder: '000.000.000-00' })
    expect(w.find('input').attributes('placeholder')).toBe('000.000.000-00')
  })

  it('o asterisco de obrigatório aparece no rótulo flutuante', () => {
    expect(mountInput({ label: 'Nome', floating: true, required: true }).find('label').text()).toContain('*')
  })

  it('renderiza o ícone e reserva espaço à esquerda', () => {
    const w = mountInput({ label: 'Nome', floating: true, icon: 'M0 0h24' })
    expect(w.find('svg.field-icon path').attributes('d')).toBe('M0 0h24')
    expect(w.find('input').classes()).toContain('pl-11')
    expect(w.find('label').classes()).toContain('left-11')
  })

  it('sem ícone, não renderiza svg do campo', () => {
    const w = mountInput({ label: 'Nome', floating: true })
    expect(w.find('svg.field-icon').exists()).toBe(false)
    expect(w.find('input').classes()).toContain('pl-4')
  })

  it('exibe o slot trailing e reserva espaço à direita', () => {
    const w = mountInput({ label: 'Senha', floating: true }, { trailing: '<button data-testid="eye">o</button>' })
    expect(w.find('[data-testid="eye"]').exists()).toBe(true)
    expect(w.find('input').classes()).toContain('pr-11')
  })

  it('o slot trailing substitui o ícone de erro', () => {
    const w = mountInput({ error: 'x' }, { trailing: '<span data-testid="t"></span>' })
    expect(w.find('[data-testid="t"]').exists()).toBe(true)
    expect(w.findAll('svg')).toHaveLength(1) // só o da mensagem de erro
  })
})

describe('FormInput — visual flat', () => {
  it('sem borda visível, com sombra e altura de 52px', () => {
    const w = mountInput({ label: 'Nome', floating: true, flat: true })
    const classes = w.find('input').classes()
    expect(classes).toContain('border-transparent')
    expect(classes).toContain('shadow-sm')
    expect(classes).toContain('h-[52px]')
  })

  it('o rótulo recebe a classe flat-label e a posição horizontal conforme o ícone', () => {
    const semIcone = mountInput({ label: 'Nome', floating: true, flat: true })
    expect(semIcone.find('label').classes()).toContain('flat-label')
    expect(semIcone.find('label').attributes('style')).toContain('--lx: 1rem')
    const comIcone = mountInput({ label: 'Nome', floating: true, flat: true, icon: 'M0 0' })
    expect(comIcone.find('label').attributes('style')).toContain('--lx: 2.75rem')
  })

  it('com erro mantém a borda vermelha mesmo no modo flat', () => {
    const w = mountInput({ label: 'Nome', floating: true, flat: true, error: 'x' })
    expect(w.find('input').classes()).toContain('border-red-600')
    expect(w.find('input').classes()).not.toContain('border-transparent')
  })

  it('sem flat, mantém a borda cinza', () => {
    const w = mountInput({ label: 'Nome', floating: true })
    expect(w.find('input').classes()).toContain('border-zinc-300')
  })
})

describe('FormInput — autofocus', () => {
  it('repassa autofocus ao input', () => {
    expect(mountInput({ autofocus: true }).find('input').attributes('autofocus')).toBeDefined()
    expect(mountInput({}).find('input').attributes('autofocus')).toBeUndefined()
  })
})
