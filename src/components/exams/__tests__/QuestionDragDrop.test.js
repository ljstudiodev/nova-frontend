import { mount } from '@vue/test-utils'
import QuestionDragDrop from '@/components/exams/QuestionDragDrop.vue'

const question = {
  question: 'Ordene as etapas:',
  items: [
    { id: 'a', text: 'Passo 1' },
    { id: 'b', text: 'Passo 2' },
    { id: 'c', text: 'Passo 3' },
  ],
}

const mountQ = (props = {}) =>
  mount(QuestionDragDrop, { props: { question, ...props } })

describe('QuestionDragDrop', () => {
  it('exibe o texto da pergunta', () => {
    const wrapper = mountQ()
    expect(wrapper.text()).toContain('Ordene as etapas:')
  })

  it('renderiza todos os itens na ordem inicial', () => {
    const wrapper = mountQ()
    const items = wrapper.findAll('[draggable="true"]')
    expect(items).toHaveLength(3)
    expect(items[0].text()).toContain('Passo 1')
    expect(items[2].text()).toContain('Passo 3')
  })

  // ─── reordenação ──────────────────────────────────────────────────────────

  it('emite "update:modelValue" com a nova ordem após drop', async () => {
    const wrapper = mountQ()
    const items = wrapper.findAll('[draggable="true"]')

    await items[0].trigger('dragstart')
    await items[2].trigger('dragenter')
    await items[2].trigger('drop')

    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toEqual(['b', 'c', 'a'])
  })

  it('reordena os itens visualmente após drop', async () => {
    const wrapper = mountQ()
    const items = wrapper.findAll('[draggable="true"]')

    await items[0].trigger('dragstart')
    await items[2].trigger('dragenter')
    await items[2].trigger('drop')

    const reordered = wrapper.findAll('[draggable="true"]')
    expect(reordered[2].text()).toContain('Passo 1')
  })

  // ─── disabled ─────────────────────────────────────────────────────────────

  it('não emite quando disabled=true', async () => {
    const wrapper = mountQ({ disabled: true })
    const items = wrapper.findAll('[draggable="true"]')
    await items[0].trigger('dragstart')
    await items[1].trigger('drop')
    expect(wrapper.emitted('update:modelValue')).toBeFalsy()
  })

  // ─── dragLeave limpa dragOverIndex ────────────────────────────────────────

  it('dragLeave não lança erro', async () => {
    const wrapper = mountQ()
    const items = wrapper.findAll('[draggable="true"]')
    await items[0].trigger('dragstart')
    await items[1].trigger('dragenter')
    await expect(items[1].trigger('dragleave')).resolves.not.toThrow()
  })

  // ─── watch modelValue ────────────────────────────────────────────────────

  it('reordena itens quando modelValue muda externamente', async () => {
    const wrapper = mountQ({ modelValue: [] })
    await wrapper.setProps({ modelValue: ['c', 'a', 'b'] })
    await wrapper.vm.$nextTick()
    const items = wrapper.findAll('[draggable="true"]')
    expect(items[0].text()).toContain('Passo 3')
    expect(items[1].text()).toContain('Passo 1')
  })
})
