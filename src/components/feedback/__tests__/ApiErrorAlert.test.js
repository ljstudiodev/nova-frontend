import { mount } from '@vue/test-utils'
import ApiErrorAlert from '@/components/feedback/ApiErrorAlert.vue'

const mountAlert = (props = {}) => mount(ApiErrorAlert, { props })

describe('ApiErrorAlert', () => {
  it('não renderiza quando error é null', () => {
    const wrapper = mountAlert({ error: null })
    expect(wrapper.find('div').exists()).toBe(false)
  })

  it('exibe error.friendly', () => {
    const wrapper = mountAlert({ error: { friendly: 'Erro de autenticação', raw: null } })
    expect(wrapper.text()).toContain('Erro de autenticação')
  })

  it('exibe error.raw quando presente', () => {
    const wrapper = mountAlert({ error: { friendly: 'Erro', raw: 'Unauthenticated.' } })
    expect(wrapper.text()).toContain('Unauthenticated.')
  })

  it('não exibe error.raw quando null', () => {
    const wrapper = mountAlert({ error: { friendly: 'Erro', raw: null } })
    const paras = wrapper.findAll('p')
    expect(paras).toHaveLength(1)
  })

  it('exibe botão de dismiss quando dismissible=true (padrão)', () => {
    const wrapper = mountAlert({ error: { friendly: 'Erro', raw: null } })
    expect(wrapper.find('button').exists()).toBe(true)
  })

  it('não exibe botão de dismiss quando dismissible=false', () => {
    const wrapper = mountAlert({ error: { friendly: 'Erro', raw: null }, dismissible: false })
    expect(wrapper.find('button').exists()).toBe(false)
  })

  it('emite "dismiss" ao clicar no botão', async () => {
    const wrapper = mountAlert({ error: { friendly: 'Erro', raw: null } })
    await wrapper.find('button').trigger('click')
    expect(wrapper.emitted('dismiss')).toBeTruthy()
  })
})
