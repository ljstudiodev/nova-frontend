import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import ToastContainer from '@/components/feedback/ToastContainer.vue'

vi.mock('@/composables/useToast', () => ({
  useToast: vi.fn(),
}))

vi.mock('@/components/feedback/Toast.vue', () => ({
  default: {
    template: '<div class="toast" :data-pos="position" @click="$emit(\'close\')" />',
    props: ['variant', 'code', 'message', 'duration', 'position'],
    emits: ['close'],
  },
}))

import { useToast } from '@/composables/useToast'

function makeToast(id, position) {
  return { id, position, variant: 'success', message: 'msg', code: null, duration: 0 }
}

function setup(toastList = []) {
  const toasts = ref(toastList)
  const remove = vi.fn()
  useToast.mockReturnValue({ toasts, remove })
  return { toasts, remove }
}

describe('ToastContainer', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renderiza toasts na posição top-right', () => {
    setup([makeToast(1, 'top-right'), makeToast(2, 'bottom-left')])
    const wrapper = mount(ToastContainer, { global: { stubs: { Teleport: true } } })
    const toasts = wrapper.findAll('[data-pos="top-right"]')
    expect(toasts).toHaveLength(1)
  })

  it('renderiza toasts em todas as 6 posições corretamente', () => {
    const positions = ['top-right', 'top-center', 'top-left', 'bottom-right', 'bottom-center', 'bottom-left']
    setup(positions.map((p, i) => makeToast(i, p)))
    const wrapper = mount(ToastContainer, { global: { stubs: { Teleport: true } } })
    positions.forEach((p) => {
      expect(wrapper.findAll(`[data-pos="${p}"]`)).toHaveLength(1)
    })
  })

  it('chama remove com o id correto ao emitir close', async () => {
    const { remove } = setup([makeToast(99, 'top-right')])
    const wrapper = mount(ToastContainer, { global: { stubs: { Teleport: true } } })
    await wrapper.find('[data-pos="top-right"]').trigger('click')
    expect(remove).toHaveBeenCalledWith(99)
  })

  it('não renderiza toasts de outra posição no slot top-right', () => {
    setup([makeToast(1, 'bottom-left')])
    const wrapper = mount(ToastContainer, { global: { stubs: { Teleport: true } } })
    expect(wrapper.findAll('[data-pos="top-right"]')).toHaveLength(0)
  })

  it('chama remove ao emitir close em top-center', async () => {
    const { remove } = setup([makeToast(10, 'top-center')])
    const wrapper = mount(ToastContainer, { global: { stubs: { Teleport: true } } })
    await wrapper.find('[data-pos="top-center"]').trigger('click')
    expect(remove).toHaveBeenCalledWith(10)
  })

  it('chama remove ao emitir close em top-left', async () => {
    const { remove } = setup([makeToast(11, 'top-left')])
    const wrapper = mount(ToastContainer, { global: { stubs: { Teleport: true } } })
    await wrapper.find('[data-pos="top-left"]').trigger('click')
    expect(remove).toHaveBeenCalledWith(11)
  })

  it('chama remove ao emitir close em bottom-right', async () => {
    const { remove } = setup([makeToast(12, 'bottom-right')])
    const wrapper = mount(ToastContainer, { global: { stubs: { Teleport: true } } })
    await wrapper.find('[data-pos="bottom-right"]').trigger('click')
    expect(remove).toHaveBeenCalledWith(12)
  })

  it('chama remove ao emitir close em bottom-center', async () => {
    const { remove } = setup([makeToast(13, 'bottom-center')])
    const wrapper = mount(ToastContainer, { global: { stubs: { Teleport: true } } })
    await wrapper.find('[data-pos="bottom-center"]').trigger('click')
    expect(remove).toHaveBeenCalledWith(13)
  })

  it('chama remove ao emitir close em bottom-left', async () => {
    const { remove } = setup([makeToast(14, 'bottom-left')])
    const wrapper = mount(ToastContainer, { global: { stubs: { Teleport: true } } })
    await wrapper.find('[data-pos="bottom-left"]').trigger('click')
    expect(remove).toHaveBeenCalledWith(14)
  })
})
