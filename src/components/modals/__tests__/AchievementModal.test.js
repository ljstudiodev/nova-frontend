import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import { createI18n } from 'vue-i18n'
import AchievementModal from '@/components/modals/AchievementModal.vue'

vi.mock('@/composables/useTenantColors', () => ({
  useTenantColors: vi.fn(() => ({ primaryColor: ref('#000000') })),
}))

const i18n = createI18n({
  legacy: false,
  locale: 'pt',
  messages: {
    pt: {
      achievements_manage: {
        modal_create_title: 'Nova Conquista',
        modal_create_subtitle: 'Defina o nome, nível e critérios',
        modal_edit_title: 'Editar Conquista',
        field_family_key: 'Chave da família',
        field_family_key_placeholder: 'ex: maratonista',
        field_family_key_hint: 'Agrupa as 4 variantes de nível',
        create_new_family: '+ Criar nova família',
        choose_existing_family: 'Escolher família existente',
        field_name: 'Nome',
        field_name_placeholder: 'ex: Maratonista Ouro',
        field_description: 'Descrição',
        field_description_placeholder: 'ex: Conclua 50 cursos',
        field_level: 'Nível',
        field_icon: 'Ícone',
        field_background_color: 'Cor de fundo',
        field_criteria: 'Critérios',
        add_criterion: 'Adicionar critério',
        field_metric: 'Métrica',
        field_target_value: 'Meta',
        select_placeholder: 'Selecione',
        cancel: 'Cancelar',
        saving: 'Salvando...',
        save_changes: 'Salvar alterações',
        create: 'Criar',
        error_family_key_required: 'A chave da família é obrigatória',
        error_name_required: 'O nome é obrigatório',
        error_description_required: 'A descrição é obrigatória',
        error_level_required: 'Selecione um nível',
        error_icon_required: 'Selecione um ícone',
        error_background_color_required: 'Selecione uma cor de fundo',
        error_criteria_invalid: 'Critério inválido',
        error_save: 'Não foi possível salvar',
        level_bronze: 'Bronze',
        level_silver: 'Prata',
        level_gold: 'Ouro',
        level_platinum: 'Platina',
        metric_courses_completed: 'Cursos concluídos',
        metric_trails_completed: 'Trilhas concluídas',
        metric_trainings_completed: 'Treinamentos concluídos',
        metric_exams_passed: 'Exames aprovados',
        metric_exam_min_score: 'Nota mínima em exame',
        metric_video_active_days: 'Dias com vídeo assistido',
      },
    },
  },
})

function mountModal(props = {}) {
  return mount(AchievementModal, {
    props: {
      isOpen: true,
      achievement: null,
      existingFamilies: ['maratonista', 'desbravador'],
      onSave: vi.fn().mockResolvedValue(),
      ...props,
    },
    global: { plugins: [i18n] },
  })
}

const familyTextInput = (w) => w.find('input[placeholder="ex: maratonista"]')
const findByText = (w, text) => w.findAll('button').find((b) => b.text().includes(text))

describe('AchievementModal — modo padrão de família', () => {
  it('abre no modo "escolher família existente" quando há famílias cadastradas', () => {
    const w = mountModal()
    expect(w.text()).toContain('+ Criar nova família')
    expect(w.text()).not.toContain('Escolher família existente')
    expect(familyTextInput(w).exists()).toBe(false)
  })

  it('clicar em "+ Criar nova família" alterna para o campo de texto livre', async () => {
    const w = mountModal()
    await findByText(w, 'Criar nova família').trigger('click')
    expect(familyTextInput(w).exists()).toBe(true)
    expect(w.text()).toContain('Escolher família existente')
  })

  it('mesmo sem famílias existentes, abre no modo select (não força modo texto)', () => {
    const w = mountModal({ existingFamilies: [] })
    expect(familyTextInput(w).exists()).toBe(false)
  })
})

describe('AchievementModal — cor de fundo', () => {
  it('preview usa borda neutra quando nenhum nível foi selecionado ainda', () => {
    const w = mountModal()
    expect(w.html()).toContain('border-zinc-200 dark:border-zinc-600')
  })

  it('a cor de fundo já nasce branca, então salvar sem escolher cor não gera erro de cor', async () => {
    const w = mountModal()
    await w.find('button.submit-button').trigger('click')
    expect(w.text()).not.toContain('Selecione uma cor de fundo')
  })

  it('salvar sem nível exibe o erro de nível (a seção de aparência fica visível pelo erro)', async () => {
    const w = mountModal()
    await w.find('button.submit-button').trigger('click')
    expect(w.text()).toContain('Selecione um nível')
  })
})

// A seção de aparência começa recolhida: o preview a expande e o swatch abre a grade.
async function openIconGrid(w) {
  await w.find('.appearance-preview-trigger').trigger('click')
  await w.find('.swatch-trigger').trigger('click')
}

describe('AchievementModal — seletor de ícone (dropdown)', () => {
  it('a grade de ícones fica escondida até o seletor de ícone ser clicado', () => {
    const w = mountModal()
    expect(w.find('.icon-option').exists()).toBe(false)
  })

  it('expandir a aparência e clicar no ícone abre a grade com pelo menos 20 ícones', async () => {
    const w = mountModal()
    await openIconGrid(w)

    const iconButtons = w.findAll('.icon-option')
    expect(iconButtons.length).toBeGreaterThanOrEqual(20)
  })

  it('o ícone padrão já vem marcado como selecionado ao abrir a grade', async () => {
    const w = mountModal()
    await openIconGrid(w)
    expect(w.find('.icon-option-selected').exists()).toBe(true)
  })

  it('clicar em outro ícone da grade atualiza a seleção e fecha o dropdown', async () => {
    const w = mountModal()
    await openIconGrid(w)
    const iconButtons = w.findAll('.icon-option')

    await iconButtons[3].trigger('click')

    expect(w.find('.icon-option').exists()).toBe(false)
    await w.find('.swatch-trigger').trigger('click')
    expect(w.findAll('.icon-option')[3].classes()).toContain('icon-option-selected')
  })
})

describe('AchievementModal — critérios', () => {
  it('inicia com 1 critério e permite adicionar mais', async () => {
    const w = mountModal()
    expect(w.findAll('input[type="number"]')).toHaveLength(1)

    await w.find('button.add-criterion-link').trigger('click')

    expect(w.findAll('input[type="number"]')).toHaveLength(2)
  })

  it('botão de remover critério fica desabilitado quando só resta 1', () => {
    const w = mountModal()
    const removeButtons = w.findAll('button').filter((b) => b.attributes('disabled') !== undefined)
    expect(removeButtons.length).toBeGreaterThan(0)
  })
})

describe('AchievementModal — edição', () => {
  it('preenche o formulário com os dados da conquista', () => {
    const w = mountModal({
      achievement: {
        id: 5,
        family_key: 'maratonista',
        name: 'Maratonista Ouro',
        description: 'Conclua 50 cursos',
        level: 'GOLD',
        is_active: true,
        criteria: [{ metric: 'COURSES_COMPLETED', target_value: 50 }],
      },
    })
    expect(familyTextInput(w).exists()).toBe(false)
    expect(w.text()).toContain('Editar Conquista')
  })
})

describe('AchievementModal — fechar', () => {
  it('emite "close" ao clicar no X do header', async () => {
    const w = mountModal()
    await w.find('.modal-header button').trigger('click')
    expect(w.emitted('close')).toBeTruthy()
  })
})

describe('AchievementModal — texto de apoio dos critérios', () => {
  const expected = {
    pt: 'TODOS os critérios',
    en: 'ALL criteria',
    es: 'TODOS los criterios',
  }

  it.each(Object.keys(expected))('existe em %s no arquivo de tradução real', async (locale) => {
    const messages = (await import(`@/i18n/${locale}.json`)).default
    const realI18n = createI18n({ legacy: false, locale, messages: { [locale]: messages } })
    const w = mount(AchievementModal, {
      props: { isOpen: true, achievement: null, existingFamilies: [], onSave: vi.fn() },
      global: { plugins: [realI18n] },
    })
    expect(w.find('[data-testid="criteria-all-required"]').text()).toContain(expected[locale])
  })
})
