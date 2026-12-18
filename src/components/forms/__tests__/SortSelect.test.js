import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import SortSelect from '@/components/forms/SortSelect.vue'

const options = [
  { value: 'name_asc', label: 'Nome A-Z' },
  { value: 'price_asc', label: 'Menor preço' },
]

const mountSort = (props = {}) => mount(SortSelect, { props: { label: 'Ordenar', options, modelValue: 'name_asc', ...props } })

describe('SortSelect', () => {
  it('mostra o rótulo e as opções', () => {
    const w = mountSort()
    expect(w.text()).toContain('Ordenar')
    expect(w.findAll('option').map((o) => o.text())).toEqual(['Nome A-Z', 'Menor preço'])
  })

  it('seleciona o valor atual', () => {
    expect(mountSort({ modelValue: 'price_asc' }).get('select').element.value).toBe('price_asc')
  })

  it('emite o valor escolhido', async () => {
    const w = mountSort()
    await w.get('select').setValue('price_asc')
    expect(w.emitted('update:modelValue')[0]).toEqual(['price_asc'])
    expect(w.emitted('change')[0]).toEqual(['price_asc'])
  })
})
