import { describe, it, expect, vi, beforeEach } from 'vitest'
import { useProfileEditor } from '../useProfileEditor'

vi.mock('@/services/user.service', () => ({
  default: { getUser: vi.fn(), update: vi.fn() },
}))
import userService from '@/services/user.service'

const makeT = () => (key) => key
const makeAuthStore = (user = { id: 1, name: 'Alice', email: 'alice@test.com' }) => ({
  user,
  updateUser: vi.fn(),
})

function make(user = { id: 1, name: 'Alice', email: 'alice@test.com' }) {
  const authStore = makeAuthStore(user)
  const toastError = vi.fn()
  const t = makeT()
  return { ...useProfileEditor(authStore, t, toastError), authStore, toastError }
}

beforeEach(() => vi.clearAllMocks())

// ─── loadUser ─────────────────────────────────────────────────────────────────

describe('loadUser', () => {
  it('pre-fills form from authStore then merges API data', async () => {
    userService.getUser.mockResolvedValue({ data: { data: { name: 'Alice Full', email: 'af@test.com', phone: '11999999999', user_doc: '12345678901' } } })
    const { loadUser, form } = make()
    await loadUser()
    expect(form.value.name).toBe('Alice Full')
    expect(form.value.phone).toMatch(/\d/)
    expect(form.value.user_doc).toMatch(/\d/)
  })

  it('keeps store values on API failure', async () => {
    userService.getUser.mockRejectedValue(new Error())
    const { loadUser, form } = make()
    await loadUser()
    expect(form.value.name).toBe('Alice')
  })
})

// ─── startEdit / cancelEdit ───────────────────────────────────────────────────

describe('startEdit / cancelEdit', () => {
  it('startEdit sets editingField and tempValue', () => {
    const { startEdit, editingField, tempValue } = make()
    startEdit('name', 'Alice')
    expect(editingField.value).toBe('name')
    expect(tempValue.value).toBe('Alice')
  })

  it('cancelEdit clears editing state', () => {
    const { startEdit, cancelEdit, editingField } = make()
    startEdit('name', 'Alice')
    cancelEdit()
    expect(editingField.value).toBeNull()
  })
})

// ─── validation via saveField ─────────────────────────────────────────────────
// validateField is internal; tested indirectly through saveField behaviour.

describe('validation via saveField', () => {
  it('does not call API when name is blank', async () => {
    const { startEdit, saveField } = make()
    startEdit('name', '')
    await saveField('name')
    expect(userService.update).not.toHaveBeenCalled()
  })

  it('sets name error when name is blank', async () => {
    const { startEdit, saveField, errors } = make()
    startEdit('name', '')
    await saveField('name')
    expect(errors.value.name).toBe('profile.error_name_required')
  })

  it('sets email error when email is invalid', async () => {
    const { startEdit, saveField, errors } = make()
    startEdit('email', 'bad')
    await saveField('email')
    expect(errors.value.email).toBe('profile.error_email_invalid')
  })

  it('calls API for phone (no format validation)', async () => {
    userService.update.mockResolvedValue({})
    const { startEdit, saveField } = make()
    startEdit('phone', '11999')
    await saveField('phone')
    expect(userService.update).toHaveBeenCalled()
  })
})

// ─── saveField ────────────────────────────────────────────────────────────────

describe('saveField', () => {
  it('calls userService.update and clears editingField on success', async () => {
    userService.update.mockResolvedValue({})
    const { startEdit, saveField, editingField } = make()
    startEdit('name', 'New Name')
    await saveField('name')
    expect(userService.update).toHaveBeenCalled()
    expect(editingField.value).toBeNull()
  })

  it('updates authStore for name and email fields', async () => {
    userService.update.mockResolvedValue({})
    const { startEdit, saveField, authStore } = make()
    startEdit('email', 'new@test.com')
    await saveField('email')
    expect(authStore.updateUser).toHaveBeenCalledWith(expect.objectContaining({ email: 'new@test.com' }))
  })

  it('sets field error from API response', async () => {
    userService.update.mockRejectedValue({ response: { data: { errors: { email: ['Já existe'] } } } })
    const { startEdit, saveField, errors } = make()
    startEdit('email', 'dup@test.com')
    await saveField('email')
    expect(errors.value.email).toBe('Já existe')
  })

  it('calls toastError for generic failures', async () => {
    userService.update.mockRejectedValue({ response: { data: { message: 'Server error' } } })
    const { startEdit, saveField, toastError } = make()
    startEdit('name', 'Test')
    await saveField('name')
    expect(toastError).toHaveBeenCalledWith('Server error')
  })

  it('does nothing when validation fails', async () => {
    const { startEdit, saveField } = make()
    startEdit('name', '')
    await saveField('name')
    expect(userService.update).not.toHaveBeenCalled()
  })

  it('sets fieldSaving false after completion', async () => {
    userService.update.mockResolvedValue({})
    const { startEdit, saveField, fieldSaving } = make()
    startEdit('name', 'OK')
    await saveField('name')
    expect(fieldSaving.value).toBeNull()
  })
})

// ─── validatePassword / savePassword ─────────────────────────────────────────

describe('validatePassword', () => {
  it('errors when current_password is empty', () => {
    const { passwordForm, savePassword, errors } = make()
    passwordForm.value = { current_password: '', new_password: 'newpass1', new_password_confirmation: 'newpass1' }
    savePassword()
    expect(errors.value.current_password).toBe('profile.error_current_password_required')
  })

  it('errors when new password too short', () => {
    const { passwordForm, savePassword, errors } = make()
    passwordForm.value = { current_password: 'old', new_password: 'abc', new_password_confirmation: 'abc' }
    savePassword()
    expect(errors.value.new_password).toBe('profile.error_password_min_length')
  })

  it('errors when passwords do not match', () => {
    const { passwordForm, savePassword, errors } = make()
    passwordForm.value = { current_password: 'old', new_password: 'newpass1', new_password_confirmation: 'different' }
    savePassword()
    expect(errors.value.new_password_confirmation).toBe('profile.error_passwords_dont_match')
  })
})

describe('validateEmail', () => {
  it('errors when email is empty', () => {
    const { startEdit, saveField, errors } = make()
    startEdit('email', '')
    saveField('email')
    expect(errors.value.email).toBe('profile.error_email_required')
  })
})

describe('validatePassword – new_password empty', () => {
  it('errors when new_password is empty', () => {
    const { passwordForm, savePassword, errors } = make()
    passwordForm.value = { current_password: 'old', new_password: '', new_password_confirmation: '' }
    savePassword()
    expect(errors.value.new_password).toBe('profile.error_new_password_required')
  })
})

describe('savePassword', () => {
  it('calls userService.update with password fields', async () => {
    userService.update.mockResolvedValue({})
    const { passwordForm, savePassword } = make()
    passwordForm.value = { current_password: 'old', new_password: 'newpass1', new_password_confirmation: 'newpass1' }
    await savePassword()
    expect(userService.update).toHaveBeenCalledWith(1, expect.objectContaining({ current_password: 'old', password: 'newpass1' }))
  })

  it('sets passwordJustSaved true on success', async () => {
    userService.update.mockResolvedValue({})
    const { passwordForm, savePassword, passwordJustSaved } = make()
    passwordForm.value = { current_password: 'old', new_password: 'newpass1', new_password_confirmation: 'newpass1' }
    await savePassword()
    expect(passwordJustSaved.value).toBe(true)
  })

  it('sets passwordSaving false after completion', async () => {
    userService.update.mockResolvedValue({})
    const { passwordForm, savePassword, passwordSaving } = make()
    passwordForm.value = { current_password: 'old', new_password: 'newpass1', new_password_confirmation: 'newpass1' }
    await savePassword()
    expect(passwordSaving.value).toBe(false)
  })

  it('maps API field errors on failure (errors object)', async () => {
    userService.update.mockRejectedValue({
      response: {
        data: {
          errors: { password: ['A senha deve ter pelo menos 8 caracteres.'] },
        },
      },
    })
    const { passwordForm, savePassword, errors } = make()
    passwordForm.value = { current_password: 'old', new_password: 'newpass1', new_password_confirmation: 'newpass1' }
    await savePassword()
    expect(errors.value.new_password).toBe('A senha deve ter pelo menos 8 caracteres.')
  })

  it('calls toastError on non-field API error', async () => {
    userService.update.mockRejectedValue({
      response: { data: { message: 'Senha atual incorreta' } },
    })
    const { passwordForm, savePassword, toastError } = make()
    passwordForm.value = { current_password: 'old', new_password: 'newpass1', new_password_confirmation: 'newpass1' }
    await savePassword()
    expect(toastError).toHaveBeenCalledWith('Senha atual incorreta')
  })
})

// ─── _formatPhone / _formatDoc (via loadUser) ─────────────────────────────────

describe('loadUser — phone and doc formatting', () => {
  it('formats 10-digit phone as (xx) xxxx-xxxx', async () => {
    userService.getUser.mockResolvedValue({ data: { data: { name: 'A', email: 'a@a.com', phone: '1133334444', user_doc: null } } })
    const { loadUser, form } = make()
    await loadUser()
    expect(form.value.phone).toMatch(/\(\d{2}\) \d{4}-\d{4}/)
  })

  it('returns raw phone when not 10 or 11 digits', async () => {
    userService.getUser.mockResolvedValue({ data: { data: { name: 'A', email: 'a@a.com', phone: '999', user_doc: null } } })
    const { loadUser, form } = make()
    await loadUser()
    expect(form.value.phone).toBe('999')
  })

  it('returns raw user_doc when not 11 digits', async () => {
    userService.getUser.mockResolvedValue({ data: { data: { name: 'A', email: 'a@a.com', phone: null, user_doc: '123' } } })
    const { loadUser, form } = make()
    await loadUser()
    expect(form.value.user_doc).toBe('123')
  })
})
