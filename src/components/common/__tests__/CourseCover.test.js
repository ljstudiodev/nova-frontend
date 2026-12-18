import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import CourseCover from '@/components/common/CourseCover.vue'

const mountCover = (course) =>
  mount(CourseCover, {
    props: { course },
    slots: { default: `<template #default="{ hasImage }"><span data-testid="slot">{{ hasImage }}</span></template>` },
  })

describe('CourseCover', () => {
  it('com thumbnail_path mostra a imagem com alt e lazy', () => {
    const wrapper = mountCover({ name: 'Excel', thumbnail_path: 'https://pub/c.png' })
    const img = wrapper.find('[data-testid="course-cover-img"]')
    expect(img.exists()).toBe(true)
    expect(img.attributes('src')).toBe('https://pub/c.png')
    expect(img.attributes('alt')).toBe('Excel')
    expect(img.attributes('loading')).toBe('lazy')
    // com capa, nada é desenhado por cima — o slot (visual de reserva) não aparece
    expect(wrapper.find('[data-testid="slot"]').exists()).toBe(false)
  })

  it('aceita thumbnailPath (camelCase) usado pelos mapeamentos de tela', () => {
    const wrapper = mountCover({ name: 'X', thumbnailPath: 'https://pub/d.png' })
    expect(wrapper.find('img').attributes('src')).toBe('https://pub/d.png')
  })

  it('sem imagem não desenha <img> e avisa o slot', () => {
    const wrapper = mountCover({ name: 'Excel', thumbnail_path: null })
    expect(wrapper.find('img').exists()).toBe(false)
    expect(wrapper.get('[data-testid="slot"]').text()).toBe('false')
  })

  it('sem curso não quebra', () => {
    const wrapper = mountCover(null)
    expect(wrapper.find('img').exists()).toBe(false)
  })

  it('imagem quebrada cai no fallback', async () => {
    const wrapper = mountCover({ name: 'Excel', thumbnail_path: 'https://pub/c.png' })
    await wrapper.find('img').trigger('error')
    expect(wrapper.find('img').exists()).toBe(false)
    expect(wrapper.get('[data-testid="slot"]').text()).toBe('false')
  })

  it('trocar a imagem depois de um erro tenta de novo', async () => {
    const wrapper = mountCover({ name: 'Excel', thumbnail_path: 'https://pub/c.png' })
    await wrapper.find('img').trigger('error')
    await wrapper.setProps({ course: { name: 'Excel', thumbnail_path: 'https://pub/novo.png' } })
    expect(wrapper.find('img').attributes('src')).toBe('https://pub/novo.png')
  })
})
