import { mount } from '@vue/test-utils'
import ConfirmModal from '@/components/modals/ConfirmModal.vue'

vi.mock('@/components/buttons/BaseButton.vue', () => ({
  default: {
    template: '<button @click="$emit(\'click\')">{{ text }}</button>',
    props: ['text', 'variant', 'loading', 'disabled'],
    emits: ['click'],
  },
}))

const mountModal = (props = {}) =>
  mount(ConfirmModal, {
    props: { modelValue: true, title: 'Confirmar ação', ...props },
    global: { stubs: { teleport: true } },
  })

describe('ConfirmModal', () => {
  // ─── iconBgClass ──────────────────────────────────────────────────────────

  it.each([
    ['danger', 'bg-red-100'],
    ['warning', 'bg-yellow-100'],
    ['info', 'bg-blue-100'],
    ['success', 'bg-green-100'],
  ])('iconBgClass para iconType="%s" contém "%s"', (iconType, expected) => {
    const wrapper = mountModal({ iconType })
    expect(wrapper.html()).toContain(expected)
  })

  // ─── iconColorClass ───────────────────────────────────────────────────────

  it.each([
    ['danger', 'text-red-600'],
    ['warning', 'text-yellow-600'],
    ['info', 'text-blue-600'],
    ['success', 'text-green-600'],
  ])('iconColorClass para iconType="%s" contém "%s"', (iconType, expected) => {
    const wrapper = mountModal({ iconType })
    expect(wrapper.html()).toContain(expected)
  })

  // ─── iconPath ─────────────────────────────────────────────────────────────

  it('iconPath para success contém "M9 12l2 2 4-4"', () => {
    const wrapper = mountModal({ iconType: 'success' })
    expect(wrapper.html()).toContain('M9 12l2 2 4-4')
  })

  it('iconPath para info contém "M13 16h-1v-4h-1"', () => {
    const wrapper = mountModal({ iconType: 'info' })
    expect(wrapper.html()).toContain('M13 16h-1v-4h-1')
  })

  // ─── handleConfirm ────────────────────────────────────────────────────────

  it('emite "confirm" ao clicar no botão confirmar', async () => {
    const wrapper = mountModal()
    const buttons = wrapper.findAll('button')
    const confirmBtn = buttons[buttons.length - 1]
    await confirmBtn.trigger('click')
    expect(wrapper.emitted('confirm')).toBeTruthy()
  })

  // ─── handleCancel ─────────────────────────────────────────────────────────

  it('emite "update:modelValue" false e "cancel" ao clicar em cancelar', async () => {
    const wrapper = mountModal()
    const cancelBtn = wrapper.findAll('button')[0]
    await cancelBtn.trigger('click')
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([false])
    expect(wrapper.emitted('cancel')).toBeTruthy()
  })

  it('não emite "cancel" quando loading=true', async () => {
    const wrapper = mountModal({ loading: true })
    const cancelBtn = wrapper.findAll('button')[0]
    await cancelBtn.trigger('click')
    expect(wrapper.emitted('cancel')).toBeFalsy()
  })

  // ─── showIcon ─────────────────────────────────────────────────────────────

  it('não exibe ícone quando showIcon=false', () => {
    const wrapper = mountModal({ showIcon: false })
    expect(wrapper.find('svg').exists()).toBe(false)
  })

  // ─── título e mensagem ────────────────────────────────────────────────────

  it('exibe o título', () => {
    const wrapper = mountModal({ title: 'Deletar item' })
    expect(wrapper.text()).toContain('Deletar item')
  })

  it('exibe a mensagem', () => {
    const wrapper = mountModal({ message: 'Esta ação é irreversível.' })
    expect(wrapper.text()).toContain('Esta ação é irreversível.')
  })
})
