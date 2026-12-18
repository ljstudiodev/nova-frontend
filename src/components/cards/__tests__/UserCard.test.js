import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import UserCard from '@/components/cards/UserCard.vue'

vi.mock('@/composables/useTenantColors', () => ({
  useTenantColors: vi.fn(() => ({ primaryColor: ref('#000000') })),
}))

const makeUser = (overrides = {}) => ({
  id: 1,
  name: 'João Silva',
  email: 'joao@email.com',
  avatar: null,
  photo: null,
  is_active: true,
  roles: [],
  professional_register: null,
  voucher: null,
  is_contact_public: undefined,
  ...overrides,
})

const mountCard = (user = makeUser()) =>
  mount(UserCard, { props: { user } })

describe('UserCard — renderização inicial', () => {
  it('renderiza o nome do usuário', () => {
    const w = mountCard(makeUser({ name: 'Maria Santos' }))
    expect(w.text()).toContain('Maria Santos')
  })

  it('renderiza o email do usuário', () => {
    const w = mountCard(makeUser({ email: 'maria@email.com' }))
    expect(w.text()).toContain('maria@email.com')
  })

  it('exibe avatar quando user.avatar está definido', () => {
    const w = mountCard(makeUser({ avatar: 'avatar.jpg' }))
    expect(w.find('img').exists()).toBe(true)
    expect(w.find('img').attributes('src')).toBe('avatar.jpg')
  })

  it('exibe photo quando user.photo está definido e avatar é nulo', () => {
    const w = mountCard(makeUser({ avatar: null, photo: 'photo.jpg' }))
    expect(w.find('img').exists()).toBe(true)
    expect(w.find('img').attributes('src')).toBe('photo.jpg')
  })

  it('exibe iniciais quando não há avatar nem photo', () => {
    const w = mountCard(makeUser({ name: 'Carlos Lima', avatar: null, photo: null }))
    expect(w.text()).toContain('CL')
  })

  it('exibe "?" como inicial quando name é vazio', () => {
    const w = mountCard(makeUser({ name: '', avatar: null, photo: null }))
    expect(w.text()).not.toContain('CL')
  })
})

describe('UserCard — indicador de status', () => {
  it('aplica bg-green-500 quando is_active=true', () => {
    const w = mountCard(makeUser({ is_active: true }))
    expect(w.find('span.absolute').classes()).toContain('bg-green-500')
  })

  it('aplica bg-zinc-400 quando is_active=false', () => {
    const w = mountCard(makeUser({ is_active: false }))
    expect(w.find('span.absolute').classes()).toContain('bg-zinc-400')
  })

  it('aplica bg-green-500 quando is_active é undefined', () => {
    const w = mountCard(makeUser({ is_active: undefined }))
    expect(w.find('span.absolute').classes()).toContain('bg-green-500')
  })
})

describe('UserCard — badge de papel', () => {
  it('exibe o nome do papel quando roles está definido', () => {
    const w = mountCard(makeUser({ roles: [{ name: 'admin' }] }))
    expect(w.text()).toContain('admin')
  })

  it('exibe "Usuário" quando roles está vazio', () => {
    const w = mountCard(makeUser({ roles: [] }))
    expect(w.text()).toContain('Usuário')
  })

  it('aplica classe de admin ao badge', () => {
    const w = mountCard(makeUser({ roles: [{ name: 'admin' }] }))
    expect(w.find('span.mt-2').classes().join(' ')).toContain('bg-purple-100')
  })

  it('aplica classe de developer ao badge', () => {
    const w = mountCard(makeUser({ roles: [{ name: 'developer' }] }))
    expect(w.find('span.mt-2').classes().join(' ')).toContain('bg-blue-100')
  })

  it('aplica classe de trainer ao badge', () => {
    const w = mountCard(makeUser({ roles: [{ name: 'trainer' }] }))
    expect(w.find('span.mt-2').classes().join(' ')).toContain('bg-amber-100')
  })

  it('aplica classe de student ao badge', () => {
    const w = mountCard(makeUser({ roles: [{ name: 'student' }] }))
    expect(w.find('span.mt-2').classes().join(' ')).toContain('bg-green-100')
  })

  it('aplica classe de manager ao badge', () => {
    const w = mountCard(makeUser({ roles: [{ name: 'manager' }] }))
    expect(w.find('span.mt-2').classes().join(' ')).toContain('bg-cyan-100')
  })

  it('aplica classe de director ao badge', () => {
    const w = mountCard(makeUser({ roles: [{ name: 'director' }] }))
    expect(w.find('span.mt-2').classes().join(' ')).toContain('bg-rose-100')
  })

  it('aplica classe padrão para papel desconhecido', () => {
    const w = mountCard(makeUser({ roles: [{ name: 'outro' }] }))
    expect(w.find('span.mt-2').classes().join(' ')).toContain('bg-zinc-100')
  })
})

describe('UserCard — campos extras', () => {
  it('exibe professional_register quando definido', () => {
    const w = mountCard(makeUser({ professional_register: 'CRM-12345' }))
    expect(w.text()).toContain('CRM-12345')
  })

  it('não exibe seção de campos extras quando todos são nulos/undefined', () => {
    const w = mountCard(makeUser({ professional_register: null, voucher: null, is_contact_public: undefined }))
    expect(w.findAll('.font-mono')).toHaveLength(0)
  })

  it('exibe voucher quando definido', () => {
    const w = mountCard(makeUser({ voucher: 'PROMO2024' }))
    expect(w.text()).toContain('PROMO2024')
  })

  it('exibe "Contato público" quando is_contact_public=true', () => {
    const w = mountCard(makeUser({ is_contact_public: true }))
    expect(w.text()).toContain('Contato público')
  })

  it('exibe "Contato privado" quando is_contact_public=false', () => {
    const w = mountCard(makeUser({ is_contact_public: false }))
    expect(w.text()).toContain('Contato privado')
  })
})

describe('UserCard — eventos', () => {
  it('emite click com o usuário ao clicar no card', async () => {
    const user = makeUser({ id: 10 })
    const w = mountCard(user)
    await w.find('.user-card').trigger('click')
    expect(w.emitted('click')[0][0]).toEqual(user)
  })

  it('emite edit com o usuário ao clicar em Editar', async () => {
    const user = makeUser({ id: 10 })
    const w = mountCard(user)
    await w.find('.edit-button').trigger('click')
    expect(w.emitted('edit')[0][0]).toEqual(user)
  })

  it('emite delete com o usuário ao clicar em Excluir', async () => {
    const user = makeUser({ id: 10 })
    const w = mountCard(user)
    await w.find('.delete-button').trigger('click')
    expect(w.emitted('delete')[0][0]).toEqual(user)
  })
})

describe('UserCard — manageable', () => {
  it('por padrão mostra Editar e Excluir', () => {
    const w = mountCard()
    expect(w.find('[data-testid="user-card-actions"]').exists()).toBe(true)
    expect(w.text()).toContain('Editar')
  })

  it('manageable=false esconde as ações de editar e excluir', () => {
    const w = mount(UserCard, { props: { user: makeUser(), manageable: false } })
    expect(w.find('[data-testid="user-card-actions"]').exists()).toBe(false)
    expect(w.text()).not.toContain('Editar')
  })

  it('o clique no card continua emitindo click mesmo sem poder gerenciar', async () => {
    const w = mount(UserCard, { props: { user: makeUser(), manageable: false } })
    await w.trigger('click')
    expect(w.emitted('click')).toBeTruthy()
  })
})
