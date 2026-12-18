import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'
import { useUserForm } from '../useUserForm'

function makeForm(userValue = null, { onTabSwitch } = {}) {
  const userProp = ref(userValue)
  return { ...useUserForm(userProp, { onTabSwitch }), userProp }
}

beforeEach(() => vi.clearAllMocks())

// ─── initial state ────────────────────────────────────────────────────────────

describe('useUserForm – initial state', () => {
  it('starts in create mode with empty form', () => {
    const { form, isEditing } = makeForm()
    expect(form.value.name).toBe('')
    expect(isEditing.value).toBe(false)
  })

  it('populates form when user prop has value', () => {
    const { form, isEditing } = makeForm({ name: 'Alice', email: 'a@b.com', roles: [{ name: 'admin' }] })
    expect(form.value.name).toBe('Alice')
    expect(form.value.email).toBe('a@b.com')
    expect(form.value.role).toBe('admin')
    expect(isEditing.value).toBe(true)
  })
})

describe('useUserForm – groups', () => {
  it('starts with no groups selected', () => {
    expect(makeForm().form.value.groupIds).toEqual([])
  })

  it('maps user.groups to groupIds when editing', () => {
    const { form } = makeForm({ name: 'A', groups: [{ id: 3, name: 'X' }, { id: 5, name: 'Y' }] })
    expect(form.value.groupIds).toEqual([3, 5])
  })

  it('treats a missing groups list as empty', () => {
    expect(makeForm({ name: 'A' }).form.value.groupIds).toEqual([])
  })

  it('counts a groups error as an access-tab error', () => {
    const { errors, tabHasErrors } = makeForm()
    errors.value = { groups: ['invalid'] }
    expect(tabHasErrors('access')).toBe(true)
  })
})

// ─── validateForm ─────────────────────────────────────────────────────────────

describe('validateForm – create mode', () => {
  it('returns true with all required fields', () => {
    const { form, validateForm } = makeForm()
    form.value.name = 'Bob'
    form.value.email = 'bob@test.com'
    form.value.user_doc = '123'
    form.value.password = 'secret123'
    form.value.password_confirmation = 'secret123'
    form.value.role = 'student'
    expect(validateForm()).toBe(true)
  })

  it('errors when name is missing', () => {
    const { form, errors, validateForm } = makeForm()
    form.value.email = 'a@b.com'
    form.value.user_doc = '1'
    form.value.password = 'pass1234'
    form.value.password_confirmation = 'pass1234'
    form.value.role = 'student'
    validateForm()
    expect(errors.value.name).toBeTruthy()
  })

  it('errors when email is invalid', () => {
    const { form, errors, validateForm } = makeForm()
    form.value.name = 'Bob'
    form.value.email = 'not-an-email'
    form.value.user_doc = '1'
    form.value.password = 'pass1234'
    form.value.password_confirmation = 'pass1234'
    form.value.role = 'student'
    validateForm()
    expect(errors.value.email).toBeTruthy()
  })

  it('errors when password is too short', () => {
    const { form, errors, validateForm } = makeForm()
    form.value.name = 'Bob'
    form.value.email = 'bob@t.com'
    form.value.user_doc = '1'
    form.value.password = 'abc'
    form.value.password_confirmation = 'abc'
    form.value.role = 'student'
    validateForm()
    expect(errors.value.password).toBeTruthy()
  })

  it('errors when passwords do not match', () => {
    const { form, errors, validateForm } = makeForm()
    form.value.name = 'Bob'
    form.value.email = 'bob@t.com'
    form.value.user_doc = '1'
    form.value.password = 'pass1234'
    form.value.password_confirmation = 'different'
    form.value.role = 'student'
    validateForm()
    expect(errors.value.password_confirmation).toBeTruthy()
  })

  it('errors when role is missing', () => {
    const { form, errors, validateForm } = makeForm()
    form.value.name = 'Bob'
    form.value.email = 'bob@t.com'
    form.value.user_doc = '1'
    form.value.password = 'pass1234'
    form.value.password_confirmation = 'pass1234'
    form.value.role = ''
    validateForm()
    expect(errors.value.role).toBeTruthy()
  })
})

describe('telefone', () => {
  const fillValid = (form) => {
    form.value.name = 'Bob'
    form.value.email = 'bob@test.com'
    form.value.user_doc = '123'
    form.value.password = 'secret123'
    form.value.password_confirmation = 'secret123'
    form.value.role = 'student'
  }

  it('phoneModel aplica a máscara e descarta letras', () => {
    const { form, phoneModel } = makeForm()
    phoneModel.value = 'a11b98888c7777'
    expect(form.value.phone).toBe('(11) 98888-7777')
    expect(phoneModel.value).toBe('(11) 98888-7777')
  })

  it('formata o telefone vindo da API ao editar', () => {
    const { form } = makeForm({ name: 'A', email: 'a@b.com', phone: '11988887777', roles: [{ name: 'admin' }] })
    expect(form.value.phone).toBe('(11) 98888-7777')
  })

  it('telefone com menos de 8 dígitos gera erro no campo', () => {
    const { form, errors, validateForm } = makeForm()
    fillValid(form)
    form.value.phone = '(11) 123'
    expect(validateForm()).toBe(false)
    expect(errors.value.phone).toBeTruthy()
  })

  it('telefone vazio é aceito (opcional)', () => {
    const { form, errors, validateForm } = makeForm()
    fillValid(form)
    expect(validateForm()).toBe(true)
    expect(errors.value.phone).toBeUndefined()
  })

  it('telefone válido passa', () => {
    const { form, validateForm } = makeForm()
    fillValid(form)
    form.value.phone = '(11) 98888-7777'
    expect(validateForm()).toBe(true)
  })
})

describe('validateForm – edit mode', () => {
  it('does not require password when editing and password is blank', () => {
    const { form, errors, validateForm } = makeForm({ name: 'Alice', email: 'a@b.com', roles: [{ name: 'admin' }] })
    form.value.user_doc = '1'
    form.value.password = ''
    form.value.password_confirmation = ''
    const result = validateForm()
    expect(errors.value.password).toBeFalsy()
    expect(result).toBe(true)
  })

  it('still validates password length when editing and password is provided', () => {
    const { form, errors, validateForm } = makeForm({ name: 'Alice', email: 'a@b.com', roles: [{ name: 'admin' }] })
    form.value.user_doc = '1'
    form.value.password = 'abc'
    validateForm()
    expect(errors.value.password).toBeTruthy()
  })
})

// ─── tabHasErrors ─────────────────────────────────────────────────────────────

describe('tabHasErrors', () => {
  it('returns true for personal tab when name has error', () => {
    const { form, validateForm, tabHasErrors } = makeForm()
    form.value.role = 'student'
    form.value.password = 'pass1234'
    form.value.password_confirmation = 'pass1234'
    form.value.user_doc = '1'
    form.value.email = 'bad-email'
    validateForm()
    expect(tabHasErrors('personal')).toBe(true)
  })

  it('calls onTabSwitch with first tab that has errors', () => {
    const onTabSwitch = vi.fn()
    const { validateForm } = makeForm(null, { onTabSwitch })
    validateForm()
    expect(onTabSwitch).toHaveBeenCalledWith('personal')
  })
})

// ─── reset ────────────────────────────────────────────────────────────────────

describe('reset', () => {
  it('clears all state', () => {
    const { form, reset, isEditing } = makeForm({ name: 'X', email: 'x@x.com', roles: [] })
    reset()
    expect(form.value.name).toBe('')
    expect(isEditing.value).toBe(false)
  })
})
