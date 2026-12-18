import { describe, it, expect } from 'vitest'
import { createApp, defineComponent, h, nextTick, ref } from 'vue'
import { provideFormFieldStyle, useFormFieldStyle } from '@/composables/useFormFieldStyle'

function mountField(props, surface) {
  let result
  const Field = defineComponent({
    setup() {
      result = useFormFieldStyle(props)
      return () => null
    },
  })
  const Root = defineComponent({
    setup() {
      if (surface) provideFormFieldStyle(surface)
      return () => h(Field)
    },
  })
  createApp(Root).mount(document.createElement('div'))
  return result
}

describe('useFormFieldStyle', () => {
  it('sem superfície e sem props: floating e flat desligados', () => {
    const { isFloating, isFlat } = mountField({})
    expect(isFloating.value).toBe(false)
    expect(isFlat.value).toBe(false)
  })

  it('herda o estilo da superfície quando as props não foram definidas', () => {
    const { isFloating, isFlat } = mountField({}, { floating: true, flat: true })
    expect(isFloating.value).toBe(true)
    expect(isFlat.value).toBe(true)
  })

  it('uma superfície sem opções não liga nada além do que for informado', () => {
    const { isFloating, isFlat } = mountField({}, {})
    expect(isFloating.value).toBe(false)
    expect(isFlat.value).toBe(false)
  })

  it('a prop explícita tem prioridade sobre a superfície', () => {
    const { isFloating, isFlat } = mountField({ floating: false, flat: false }, { floating: true, flat: true })
    expect(isFloating.value).toBe(false)
    expect(isFlat.value).toBe(false)
  })

  it('a superfície pode ligar só um dos modos', () => {
    const { isFloating, isFlat } = mountField({}, { floating: true })
    expect(isFloating.value).toBe(true)
    expect(isFlat.value).toBe(false)
  })

  it('reage a mudanças nas props', async () => {
    const props = ref({ floating: undefined })
    const reactiveProps = new Proxy({}, { get: (_, k) => props.value[k] })
    const { isFloating } = mountField(reactiveProps, { floating: true })
    expect(isFloating.value).toBe(true)
    props.value = { floating: false }
    await nextTick()
    expect(isFloating.value).toBe(false)
  })
})
