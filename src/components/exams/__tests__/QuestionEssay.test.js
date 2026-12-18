import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import QuestionEssay from '../QuestionEssay.vue'

const question = { question: 'Explique o conceito de Vue 3.' }

function mountComponent(props = {}) {
  return mount(QuestionEssay, {
    props: { question, modelValue: '', ...props },
  })
}

// ─── renderização ─────────────────────────────────────────────────────────────

describe('QuestionEssay — renderização', () => {
  it('exibe o enunciado da questão', () => {
    const wrapper = mountComponent()
    expect(wrapper.text()).toContain('Explique o conceito de Vue 3.')
  })

  it('exibe aviso de correção manual', () => {
    const wrapper = mountComponent()
    expect(wrapper.text()).toContain('será corrigida manualmente')
  })

  it('renderiza o textarea com o valor do modelValue', () => {
    const wrapper = mountComponent({ modelValue: 'Minha resposta' })
    expect(wrapper.find('textarea').element.value).toBe('Minha resposta')
  })
})

// ─── interação ────────────────────────────────────────────────────────────────

describe('QuestionEssay — interação', () => {
  it('emite update:modelValue ao digitar', async () => {
    const wrapper = mountComponent()
    await wrapper.find('textarea').setValue('Nova resposta')
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toBe('Nova resposta')
  })

  it('textarea fica desabilitado com disabled=true', () => {
    const wrapper = mountComponent({ disabled: true })
    expect(wrapper.find('textarea').element.disabled).toBe(true)
  })
})
