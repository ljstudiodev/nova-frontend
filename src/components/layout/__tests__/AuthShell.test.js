import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import AuthShell from '@/components/layout/AuthShell.vue'

const h = vi.hoisted(() => ({ language: null, dark: null, dropdown: null }))

vi.mock('@/composables/useLanguage', () => ({ useLanguage: vi.fn(() => h.language) }))
vi.mock('@/composables/useDarkMode', () => ({ useDarkMode: vi.fn(() => h.dark) }))
vi.mock('@/composables/useDropdown', () => ({ useDropdown: vi.fn(() => h.dropdown) }))

const i18n = createI18n({
  legacy: false,
  locale: 'pt',
  missingWarn: false,
  fallbackWarn: false,
  messages: { pt: { auth: { language: 'Idioma', back_to_login: 'Voltar ao login' } } },
})

const LANGUAGES = [
  { code: 'pt', label: 'Português', countryCode: 'br' },
  { code: 'en', label: 'English', countryCode: 'us' },
  { code: 'es', label: 'Español', countryCode: 'es' },
]

function mountShell(props = {}, slots = {}) {
  return mount(AuthShell, {
    props: { title: 'Redefinir senha', ...props },
    slots,
    global: {
      plugins: [i18n],
      stubs: { 'router-link': { props: ['to'], template: '<a :href="to" v-bind="$attrs"><slot /></a>' } },
    },
  })
}

const langButton = (w) => w.find('button[aria-label="Idioma"]')
const darkButton = (w) => w.find('button[aria-label="Toggle dark mode"]')

beforeEach(() => {
  vi.clearAllMocks()
  h.language = {
    locale: ref('pt'),
    languages: LANGUAGES,
    currentLanguage: ref(LANGUAGES[0]),
    setLanguage: vi.fn(),
  }
  h.dark = { isDark: ref(false), toggle: vi.fn() }
  h.dropdown = {
    isOpen: ref(false),
    triggerRef: ref(null),
    dropdownRef: ref(null),
    toggle: vi.fn(),
    open: vi.fn(),
    close: vi.fn(),
  }
})

describe('AuthShell — conteúdo', () => {
  it('mostra o título e o subtítulo quando informado', () => {
    const w = mountShell({ subtitle: 'Escolha uma nova senha' })
    expect(w.find('h1').text()).toBe('Redefinir senha')
    expect(w.text()).toContain('Escolha uma nova senha')
  })

  it('sem subtítulo, não desenha o parágrafo', () => {
    expect(mountShell().find('h1 + p').exists()).toBe(false)
  })

  it('renderiza o conteúdo do slot dentro do cartão', () => {
    const w = mountShell({}, { default: '<form data-testid="form">campos</form>' })
    expect(w.find('[data-testid="form"]').exists()).toBe(true)
  })

  it('tem o link de voltar ao login, com rótulo acessível', () => {
    const back = mountShell().find('[data-testid="auth-shell-back"]')
    expect(back.attributes('href')).toBe('/login')
    expect(back.attributes('aria-label')).toBe('Voltar ao login')
  })
})

describe('AuthShell — logo conforme o tema', () => {
  it('no claro usa o logo claro', () => {
    expect(mountShell().find('img').attributes('src')).toBe('/images/app/logo-light.png')
  })

  it('no escuro usa o logo do escuro', () => {
    h.dark.isDark.value = true
    expect(mountShell().find('img').attributes('src')).toBe('/images/nova/logo.png')
  })

  it('só mostra um logo por vez', () => {
    expect(mountShell().findAll('img')).toHaveLength(1)
  })
})

describe('AuthShell — modo escuro', () => {
  it('o botão alterna o tema', async () => {
    const w = mountShell()
    await darkButton(w).trigger('click')
    expect(h.dark.toggle).toHaveBeenCalledTimes(1)
  })

  it('o ícone muda conforme o tema (lua no claro, sol no escuro)', async () => {
    const w = mountShell()
    expect(darkButton(w).find('svg').classes()).toContain('text-zinc-700')

    h.dark.isDark.value = true
    await w.vm.$nextTick()
    expect(darkButton(w).find('svg').classes()).toContain('text-yellow-400')
  })
})

describe('AuthShell — idioma', () => {
  it('mostra a bandeira do idioma atual e a lista fechada', () => {
    const w = mountShell()
    expect(langButton(w).find('span.fi').classes()).toContain('fi-br')
    expect(w.text()).not.toContain('English')
  })

  it('o botão abre e fecha o menu pelo composable', async () => {
    const w = mountShell()
    await langButton(w).trigger('click')
    expect(h.dropdown.toggle).toHaveBeenCalledTimes(1)
  })

  it('aberto, lista todos os idiomas e destaca o atual', () => {
    h.dropdown.isOpen.value = true
    const w = mountShell()
    const options = w.findAll('.min-w-\\[130px\\] button')
    expect(options.map((o) => o.text())).toEqual(['Português', 'English', 'Español'])
    expect(options[0].classes()).toContain('font-semibold')
    expect(options[1].classes()).not.toContain('font-semibold')
  })

  it('a seta do botão gira quando o menu está aberto', () => {
    expect(langButton(mountShell()).find('svg').classes()).not.toContain('rotate-180')
    h.dropdown.isOpen.value = true
    expect(langButton(mountShell()).find('svg').classes()).toContain('rotate-180')
  })

  it('escolher um idioma troca o idioma e fecha o menu', async () => {
    h.dropdown.isOpen.value = true
    const w = mountShell()
    await w.findAll('.min-w-\\[130px\\] button')[1].trigger('click')

    expect(h.language.setLanguage).toHaveBeenCalledWith('en')
    expect(h.dropdown.close).toHaveBeenCalledTimes(1)
  })
})
