import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import QuestionMultipleSelect from '../QuestionMultipleSelect.vue'

const question = {
  question: 'Quais são corretas?',
  options: [
    { id: 0, text: 'Opção A' },
    { id: 1, text: 'Opção B' },
    { id: 2, text: 'Opção C' },
  ],
}

function mountComponent(props = {}) {
  return mount(QuestionMultipleSelect, {
    props: { question, modelValue: [], ...props },
  })
}

// ─── renderização ─────────────────────────────────────────────────────────────

describe('QuestionMultipleSelect — renderização', () => {
  it('exibe o enunciado da questão', () => {
    const wrapper = mountComponent()
    expect(wrapper.text()).toContain('Quais são corretas?')
  })

  it('renderiza um botão por opção', () => {
    const wrapper = mountComponent()
    expect(wrapper.findAll('button')).toHaveLength(3)
  })

  it('marca opções passadas em modelValue como selecionadas', () => {
    const wrapper = mountComponent({ modelValue: [0, 2] })
    const buttons = wrapper.findAll('button')
    expect(buttons[0].classes()).toContain('border-red-500')
    expect(buttons[1].classes()).not.toContain('border-red-500')
    expect(buttons[2].classes()).toContain('border-red-500')
  })
})

// ─── interação ────────────────────────────────────────────────────────────────

describe('QuestionMultipleSelect — interação', () => {
  it('emite update:modelValue ao selecionar uma opção', async () => {
    const wrapper = mountComponent()
    await wrapper.findAll('button')[1].trigger('click')
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual([1])
  })

  it('remove a opção ao clicar novamente (toggle)', async () => {
    const wrapper = mountComponent({ modelValue: [1] })
    await wrapper.findAll('button')[1].trigger('click')
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0]).not.toContain(1)
  })

  it('não emite ao clicar com disabled=true', async () => {
    const wrapper = mountComponent({ disabled: true })
    await wrapper.findAll('button')[0].trigger('click')
    expect(wrapper.emitted('update:modelValue')).toBeFalsy()
  })
})

// ─── reatividade ao modelValue externo ───────────────────────────────────────

describe('QuestionMultipleSelect — watch modelValue', () => {
  it('atualiza seleção quando modelValue muda externamente', async () => {
    const wrapper = mountComponent({ modelValue: [] })
    await wrapper.setProps({ modelValue: [2] })
    expect(wrapper.findAll('button')[2].classes()).toContain('border-red-500')
  })
})
