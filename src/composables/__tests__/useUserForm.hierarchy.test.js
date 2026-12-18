import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'
import { useUserForm } from '../useUserForm'

function makeForm(userValue = null, { onTabSwitch, actorRole } = {}) {
  const userProp = ref(userValue)
  return { ...useUserForm(userProp, { onTabSwitch, actorRole }), userProp }
}

const fillCreate = (form, role) => {
  form.value.name = 'Bob'
  form.value.email = 'bob@test.com'
  form.value.user_doc = '123'
  form.value.password = 'secret123'
  form.value.password_confirmation = 'secret123'
  form.value.role = role
}

beforeEach(() => vi.clearAllMocks())

// — Manager exige customer (CustomerHierarchyRule do backend)
describe('validateForm — Manager exige customer', () => {
  it('Admin criando um Manager sem customer: erro no campo, na aba de acesso', () => {
    const onTabSwitch = vi.fn()
    const { form, errors, validateForm } = makeForm(null, { actorRole: 'admin', onTabSwitch })
    fillCreate(form, 'Manager')
    expect(validateForm()).toBe(false)
    expect(errors.value.customer_id).toMatch(/Manager/)
    expect(onTabSwitch).toHaveBeenCalledWith('access')
  })

  it('Director criando um Manager também precisa informar o customer', () => {
    const { form, errors, validateForm } = makeForm(null, { actorRole: 'Director' })
    fillCreate(form, 'manager')
    expect(validateForm()).toBe(false)
    expect(errors.value.customer_id).toBeTruthy()
  })

  it('com customer escolhido, passa', () => {
    const { form, validateForm } = makeForm(null, { actorRole: 'admin' })
    fillCreate(form, 'Manager')
    form.value.customer_id = 4
    expect(validateForm()).toBe(true)
  })

  it('quem não escolhe o customer não é bloqueado (o backend usa o do Manager logado)', () => {
    const { form, validateForm } = makeForm(null, { actorRole: 'manager' })
    fillCreate(form, 'Manager')
    expect(validateForm()).toBe(true)
  })

  it('sem actorRole informado não bloqueia', () => {
    const { form, validateForm } = makeForm()
    fillCreate(form, 'Manager')
    expect(validateForm()).toBe(true)
  })

  it('actorRole aceita um ref e segue o valor atual', () => {
    const actor = ref('manager')
    const { form, validateForm } = useUserForm(ref(null), { actorRole: actor })
    fillCreate(form, 'Manager')
    expect(validateForm()).toBe(true)
    actor.value = 'admin'
    expect(validateForm()).toBe(false)
  })

  it.each(['Trainer', 'Student', 'Admin', 'Director'])('perfil %s não exige customer', (role) => {
    const { form, validateForm } = makeForm(null, { actorRole: 'admin' })
    fillCreate(form, role)
    expect(validateForm()).toBe(true)
  })

  it('editar um Manager já existente sem mexer no perfil não revalida o customer', () => {
    const { form, errors, validateForm } = makeForm(
      { name: 'M', email: 'm@t.com', user_doc: '1', roles: [{ name: 'Manager' }], customer: null },
      { actorRole: 'admin' },
    )
    expect(validateForm()).toBe(true)
    expect(errors.value.customer_id).toBeUndefined()
    expect(form.value.role).toBe('Manager')
  })

  it('editar trocando o perfil para Manager sem customer exige o customer', () => {
    const { form, errors, validateForm } = makeForm(
      { name: 'S', email: 's@t.com', user_doc: '1', roles: [{ name: 'Student' }], customer: null },
      { actorRole: 'admin' },
    )
    form.value.role = 'Manager'
    expect(validateForm()).toBe(false)
    expect(errors.value.customer_id).toBeTruthy()
  })
})
