import { describe, it, expect, vi } from 'vitest'
import { ref } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import NewsletterModal from '@/components/modals/NewsletterModal.vue'

vi.mock('@/composables/useTenantColors', () => ({
  useTenantColors: vi.fn(() => ({ primaryColor: ref('#000000') })),
}))

const i18n = createI18n({
  legacy: false,
  locale: 'pt',
  missingWarn: false,
  fallbackWarn: false,
  messages: {
    pt: {
      newsletters_manage: {
        field_title_placeholder: 'Título da newsletter',
        field_content_placeholder: 'Conteúdo da newsletter',
        field_active: 'Ativa',
        field_active_hint: 'Newsletters inativas deixam de aparecer para os leitores.',
        error_title_required: 'Título obrigatório',
        error_content_required: 'Conteúdo obrigatório',
      },
    },
  },
})

function mountModal(props = {}) {
  const onSave = vi.fn().mockResolvedValue()
  const wrapper = mount(NewsletterModal, {
    props: { isOpen: true, newsletter: null, onSave, ...props },
    global: { plugins: [i18n] },
  })
  return { wrapper, onSave }
}

const toggle = (w) => w.find('[data-testid="active-toggle"]')
const saveButton = (w) => w.find('button.submit-button')

describe('NewsletterModal — toggle Ativa', () => {
  it('aparece com o texto de ajuda e ligado por padrão ao criar', async () => {
    const { wrapper } = mountModal({ isOpen: false })
    await wrapper.setProps({ isOpen: true })

    expect(wrapper.text()).toContain('Ativa')
    expect(wrapper.text()).toContain('Newsletters inativas deixam de aparecer para os leitores.')
    expect(toggle(wrapper).attributes('aria-checked')).toBe('true')
  })

  it('clicar desliga e liga de novo', async () => {
    const { wrapper } = mountModal({ isOpen: false })
    await wrapper.setProps({ isOpen: true })

    await toggle(wrapper).trigger('click')
    expect(toggle(wrapper).attributes('aria-checked')).toBe('false')
    await toggle(wrapper).trigger('click')
    expect(toggle(wrapper).attributes('aria-checked')).toBe('true')
  })

  it('criar: envia is_active true por padrão', async () => {
    const { wrapper, onSave } = mountModal({ isOpen: false })
    await wrapper.setProps({ isOpen: true })
    const [title] = wrapper.findAll('input')
    await title.setValue('Novidades')
    await wrapper.find('textarea').setValue('Texto da newsletter')

    await saveButton(wrapper).trigger('click')
    await flushPromises()

    expect(onSave).toHaveBeenCalledWith(
      { title: 'Novidades', content: 'Texto da newsletter', is_active: true },
      undefined,
      null,
    )
    expect(wrapper.emitted('saved')).toBeTruthy()
  })

  it('criar inativa: envia is_active false', async () => {
    const { wrapper, onSave } = mountModal({ isOpen: false })
    await wrapper.setProps({ isOpen: true })
    await wrapper.findAll('input')[0].setValue('Rascunho')
    await wrapper.find('textarea').setValue('Ainda não publicar')
    await toggle(wrapper).trigger('click')

    await saveButton(wrapper).trigger('click')
    await flushPromises()

    expect(onSave.mock.calls[0][0].is_active).toBe(false)
  })

  it('editar: abre com o valor da newsletter e envia a alteração', async () => {
    const newsletter = { id: 9, title: 'Antiga', content: 'Conteúdo', is_active: false }
    const { wrapper, onSave } = mountModal({ isOpen: false, newsletter })
    await wrapper.setProps({ isOpen: true })

    expect(toggle(wrapper).attributes('aria-checked')).toBe('false')
    await toggle(wrapper).trigger('click')
    await saveButton(wrapper).trigger('click')
    await flushPromises()

    expect(onSave).toHaveBeenCalledWith({ title: 'Antiga', content: 'Conteúdo', is_active: true }, 9, null)
  })

  it('editar newsletter sem o campo (backend antigo): abre ativa', async () => {
    const { wrapper } = mountModal({ isOpen: false, newsletter: { id: 3, title: 'T', content: 'C' } })
    await wrapper.setProps({ isOpen: true })

    expect(toggle(wrapper).attributes('aria-checked')).toBe('true')
  })
})

// — remover a mídia já salva
describe('NewsletterModal — remover mídia atual', () => {
  const withMedia = { id: 9, title: 'T', content: 'C', is_active: true, media_path: 'newsletters/9/a.png' }

  async function openEditing(newsletter = withMedia) {
    const ctx = mountModal({ isOpen: false, newsletter })
    await ctx.wrapper.setProps({ isOpen: true })
    return ctx
  }

  it('mostra o botão de remover só quando há mídia salva', async () => {
    const { wrapper } = await openEditing()
    expect(wrapper.find('[data-testid="remove-media"]').exists()).toBe(true)

    const noMedia = await openEditing({ id: 9, title: 'T', content: 'C' })
    expect(noMedia.wrapper.find('[data-testid="remove-media"]').exists()).toBe(false)
  })

  it('remover e salvar envia remove_media', async () => {
    const { wrapper, onSave } = await openEditing()
    await wrapper.find('[data-testid="remove-media"]').trigger('click')
    expect(wrapper.find('[data-testid="media-removal-notice"]').exists()).toBe(true)

    await saveButton(wrapper).trigger('click')
    await flushPromises()
    expect(onSave.mock.calls[0][0]).toEqual({ title: 'T', content: 'C', is_active: true, remove_media: true })
  })

  it('desfazer volta a não enviar a flag', async () => {
    const { wrapper, onSave } = await openEditing()
    await wrapper.find('[data-testid="remove-media"]').trigger('click')
    await wrapper.find('[data-testid="undo-remove-media"]').trigger('click')

    await saveButton(wrapper).trigger('click')
    await flushPromises()
    expect(onSave.mock.calls[0][0]).not.toHaveProperty('remove_media')
  })

  it('sem remover nada, não envia a flag', async () => {
    const { wrapper, onSave } = await openEditing()
    await saveButton(wrapper).trigger('click')
    await flushPromises()
    expect(onSave.mock.calls[0][0]).not.toHaveProperty('remove_media')
  })

  it('a remoção marcada é descartada ao reabrir o modal', async () => {
    const { wrapper, onSave } = await openEditing()
    await wrapper.find('[data-testid="remove-media"]').trigger('click')
    await wrapper.setProps({ isOpen: false })
    await wrapper.setProps({ isOpen: true })

    await saveButton(wrapper).trigger('click')
    await flushPromises()
    expect(onSave.mock.calls[0][0]).not.toHaveProperty('remove_media')
  })
})
