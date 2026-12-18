import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import NodeExamModal from '@/components/admin/NodeExamModal.vue'

vi.mock('@/composables/useTenantColors', () => ({
  useTenantColors: vi.fn(() => ({ primaryColor: ref('#000000') })),
}))

vi.mock('@/composables/useNodeExamModal', () => ({
  useNodeExamModal: vi.fn(),
}))

vi.mock('@/components/feedback', () => ({
  AlertBox: { name: 'AlertBox', template: '<div class="alert-box" />' },
}))

import { useNodeExamModal } from '@/composables/useNodeExamModal'

const makeExamData = (overrides = {}) => ({
  name: '',
  description: '',
  duration_minutes: 60,
  passing_score: 70,
  max_attempts: 3,
  ...overrides,
})

let mockState

beforeEach(() => {
  vi.clearAllMocks()

  mockState = {
    step: ref(1),
    examId: ref(null),
    isSaving: ref(false),
    saveError: ref(null),
    errors: ref({}),
    examData: ref(makeExamData()),
    questions: ref([]),
    showQuestionForm: ref(false),
    questionStep: ref(1),
    isCreatingQuestion: ref(false),
    qErrors: ref({}),
    qForm: ref({
      question: '',
      question_type: '',
      score: 10,
      options: [''],
      correct_answer_multiple: [],
      correct_answer_simple: null,
    }),
    editingQuestionId: ref(null),
    questionTypeLabel: vi.fn((type) => type),
    selectQuestionType: vi.fn((type) => {
      mockState.qForm.value.question_type = type
    }),
    goToQuestionDetails: vi.fn(() => {
      mockState.questionStep.value = 2
    }),
    goBackToQuestionType: vi.fn(() => {
      mockState.questionStep.value = 1
    }),
    startCreateQuestion: vi.fn(() => {
      mockState.showQuestionForm.value = true
      mockState.questionStep.value = 1
    }),
    removeOption: vi.fn(),
    isOptionCorrect: vi.fn((idx) =>
      mockState.qForm.value.question_type === 'multiple_choice'
        ? mockState.qForm.value.correct_answer_multiple.includes(idx)
        : mockState.qForm.value.correct_answer_simple === idx,
    ),
    toggleCorrectOption: vi.fn((idx) => {
      if (mockState.qForm.value.question_type === 'multiple_choice') {
        const i = mockState.qForm.value.correct_answer_multiple.indexOf(idx)
        if (i === -1) mockState.qForm.value.correct_answer_multiple.push(idx)
        else mockState.qForm.value.correct_answer_multiple.splice(i, 1)
      } else {
        mockState.qForm.value.correct_answer_simple = idx
      }
    }),
    cancelQuestionForm: vi.fn(),
    startEditQuestion: vi.fn(),
    createQuestion: vi.fn(),
    updateQuestion: vi.fn(),
    deleteQuestion: vi.fn(),
    loadQuestions: vi.fn(),
    goBack: vi.fn(() => {
      mockState.step.value = 1
    }),
    goToQuestions: vi.fn(),
    finish: vi.fn(),
  }

  useNodeExamModal.mockReturnValue(mockState)
})

const mountModal = (nodeId = 1, existingExam = null) =>
  mount(NodeExamModal, {
    props: { nodeId, existingExam },
    global: {
      stubs: {
        Teleport: { template: '<div><slot /></div>' },
      },
    },
  })

describe('NodeExamModal — renderização inicial (etapa 1, Informações)', () => {
  it('exibe "Etapa 1 de 2" e o título da etapa', () => {
    const w = mountModal()
    expect(w.text()).toContain('Etapa 1 de 2')
    expect(w.text()).toContain('Informações da Prova')
  })

  it('exibe campos de informações da prova', () => {
    const w = mountModal()
    expect(w.find('input[placeholder="Ex: Prova do Módulo 1"]').exists()).toBe(true)
    expect(w.find('textarea[placeholder="Objetivo da prova"]').exists()).toBe(true)
    expect(w.find('input[placeholder="60"]').exists()).toBe(true)
    expect(w.find('input[placeholder="70"]').exists()).toBe(true)
    expect(w.find('input[placeholder="3"]').exists()).toBe(true)
  })

  it('exibe botão "Continuar"', () => {
    const w = mountModal()
    expect(w.text()).toContain('Continuar')
  })

  it('exibe botão "Cancelar" (não "Fechar", já que ainda não avançou)', () => {
    const w = mountModal()
    const cancelBtn = w.findAll('button').find((b) => b.text().trim() === 'Cancelar')
    expect(cancelBtn).toBeDefined()
  })

  it('não exibe botão de voltar na etapa 1', () => {
    const w = mountModal()
    expect(w.find('[title="Voltar"]').exists()).toBe(false)
  })
})

describe('NodeExamModal — depois do passo de escolha (stepOffset=1)', () => {
  const mountOffset = () =>
    mount(NodeExamModal, {
      props: { nodeId: 1, existingExam: null, stepOffset: 1 },
      global: { stubs: { Teleport: { template: '<div><slot /></div>' } } },
    })

  it('desloca a contagem: "Etapa 2 de 3" na primeira etapa da prova', () => {
    expect(mountOffset().text()).toContain('Etapa 2 de 3')
  })

  it('mostra o Voltar já na primeira etapa e ele emite back (sem chamar goBack)', async () => {
    const w = mountOffset()
    await w.find('[title="Voltar"]').trigger('click')
    expect(w.emitted('back')).toBeTruthy()
    expect(mockState.goBack).not.toHaveBeenCalled()
  })

  it('sem o passo de escolha, não mostra o Voltar na primeira etapa', () => {
    expect(mountModal().find('[title="Voltar"]').exists()).toBe(false)
  })
})

describe('NodeExamModal — interações do cabeçalho e rodapé', () => {
  it('clicar "Cancelar" no rodapé chama finish', async () => {
    const w = mountModal()
    const cancelBtn = w.findAll('button').find((b) => b.text().trim() === 'Cancelar')
    await cancelBtn.trigger('click')
    expect(mockState.finish).toHaveBeenCalledTimes(1)
  })

  it('clicar no backdrop não chama finish', async () => {
    const w = mountModal()
    await w.find('.fixed.inset-0').trigger('click')
    expect(mockState.finish).not.toHaveBeenCalled()
  })

  it('clicar "Continuar" chama goToQuestions', async () => {
    const w = mountModal()
    const continueBtn = w.findAll('button').find((b) => b.text().includes('Continuar'))
    await continueBtn.trigger('click')
    expect(mockState.goToQuestions).toHaveBeenCalledTimes(1)
  })

  it('botão "Continuar" fica desabilitado quando isSaving=true', () => {
    mockState.isSaving.value = true
    const w = mountModal()
    const continueBtn = w.findAll('button').find((b) => b.text().includes('Salvando...'))
    expect(continueBtn.element.disabled).toBe(true)
  })

  it('botão "Continuar" mostra "Salvando..." quando isSaving=true', () => {
    mockState.isSaving.value = true
    const w = mountModal()
    expect(w.text()).toContain('Salvando...')
  })
})

describe('NodeExamModal — etapa 2 (Perguntas)', () => {
  beforeEach(() => {
    mockState.step.value = 2
    mockState.examId.value = 42
  })

  it('exibe "Etapa 2 de 2" e o título da etapa', () => {
    const w = mountModal()
    expect(w.text()).toContain('Etapa 2 de 2')
    expect(w.text()).toContain('Perguntas')
  })

  it('exibe o botão de voltar', () => {
    const w = mountModal()
    expect(w.find('[title="Voltar"]').exists()).toBe(true)
  })

  it('clicar em voltar chama goBack', async () => {
    const w = mountModal()
    await w.find('[title="Voltar"]').trigger('click')
    expect(mockState.goBack).toHaveBeenCalledTimes(1)
  })

  it('botão do rodapé diz "Fechar" (não "Cancelar") e chama finish', async () => {
    const w = mountModal()
    const closeBtn = w.findAll('button').find((b) => b.text().trim() === 'Fechar')
    expect(closeBtn).toBeDefined()
    await closeBtn.trigger('click')
    expect(mockState.finish).toHaveBeenCalledTimes(1)
  })

  it('botão primário diz "Concluir" e chama finish', async () => {
    const w = mountModal()
    const finishBtn = w.findAll('button').find((b) => b.text().trim() === 'Concluir')
    expect(finishBtn).toBeDefined()
    await finishBtn.trigger('click')
    expect(mockState.finish).toHaveBeenCalledTimes(1)
  })

  it('exibe o botão "Adicionar Pergunta" quando já há perguntas', () => {
    mockState.questions.value = [{ id: 1, question: 'Q1', question_type: 'simple_choice', score: 10 }]
    const w = mountModal()
    expect(w.text()).toContain('Adicionar Pergunta')
  })

  it('não exibe mais contagem de perguntas (badge removida)', () => {
    mockState.questions.value = [{ id: 1, question: 'Q1', question_type: 'simple_choice', score: 10 }]
    const w = mountModal()
    expect(w.text()).not.toContain('1 pergunta')
  })

  it('exibe lista de perguntas cadastradas', () => {
    mockState.questions.value = [
      { id: 1, question: 'Qual é 2+2?', question_type: 'simple_choice', score: 5 },
    ]
    const w = mountModal()
    expect(w.text()).toContain('Qual é 2+2?')
  })

  it('exibe estado vazio padronizado (ícone + título + CTA) quando lista está vazia', () => {
    mockState.questions.value = []
    mockState.showQuestionForm.value = false
    const w = mountModal()
    expect(w.text()).toContain('Nenhuma pergunta criada')
    expect(w.text()).toContain('Comece adicionando a primeira pergunta da prova')
    expect(w.find('svg').exists()).toBe(true)
  })

  it('não exibe botão "Adicionar Pergunta" no cabeçalho quando a lista está vazia', () => {
    mockState.questions.value = []
    mockState.showQuestionForm.value = false
    const w = mountModal()
    expect(w.text()).not.toContain('Adicionar Pergunta')
  })

  it('clicar "Criar Primeira Pergunta" no estado vazio chama startCreateQuestion', async () => {
    mockState.questions.value = []
    const w = mountModal()
    const addBtn = w.findAll('button').find((b) => b.text().includes('Criar Primeira Pergunta'))
    await addBtn.trigger('click')
    expect(mockState.startCreateQuestion).toHaveBeenCalledTimes(1)
  })

  it('clicar "Adicionar Pergunta" no cabeçalho chama startCreateQuestion', async () => {
    mockState.questions.value = [{ id: 1, question: 'Q1', question_type: 'simple_choice', score: 10 }]
    const w = mountModal()
    const addBtn = w.findAll('button').find((b) => b.text().trim() === 'Adicionar Pergunta')
    await addBtn.trigger('click')
    expect(mockState.startCreateQuestion).toHaveBeenCalledTimes(1)
  })

  it('clicar Excluir na pergunta chama deleteQuestion com o id correto', async () => {
    mockState.questions.value = [
      { id: 7, question: 'Pergunta 1', question_type: 'simple_choice', score: 10 },
    ]
    const w = mountModal()
    // Os botões de ação por questão são: [editar, excluir] — pega o último (.p-1)
    const actionBtns = w.findAll('button.p-1')
    await actionBtns[actionBtns.length - 1].trigger('click')
    expect(mockState.deleteQuestion).toHaveBeenCalledWith(7)
  })
})

describe('NodeExamModal — sub-etapa 1 do formulário de pergunta (tipo)', () => {
  beforeEach(() => {
    mockState.step.value = 2
    mockState.examId.value = 42
    mockState.showQuestionForm.value = true
    mockState.questionStep.value = 1
  })

  it('exibe os dois cards de tipo, com nomes que deixam clara a diferença', () => {
    const w = mountModal()
    expect(w.text()).toContain('Qual o tipo da pergunta?')
    expect(w.text()).toContain('Escolha Única')
    expect(w.text()).toContain('Apenas 1 opção correta')
    expect(w.text()).toContain('Múltiplas Respostas')
    expect(w.text()).toContain('Mais de uma opção pode estar certa')
  })

  it('não exibe os campos de detalhes (enunciado, opções etc.) nesta sub-etapa', () => {
    const w = mountModal()
    expect(w.find('textarea[placeholder="Escreve aqui a pergunta"]').exists()).toBe(false)
  })

  it('não exibe o botão de voltar ao tipo (é a primeira sub-etapa)', () => {
    const w = mountModal()
    expect(w.find('[title="Voltar ao tipo"]').exists()).toBe(false)
  })

  it('clicar num card chama selectQuestionType com o tipo certo', async () => {
    const w = mountModal()
    const cards = w.findAll('button.q-type-card')
    expect(cards).toHaveLength(2)
    await cards[0].trigger('click')
    expect(mockState.selectQuestionType).toHaveBeenCalledWith('simple_choice')
    await cards[1].trigger('click')
    expect(mockState.selectQuestionType).toHaveBeenCalledWith('multiple_choice')
  })

  it('destaca o card selecionado', () => {
    mockState.qForm.value.question_type = 'multiple_choice'
    const w = mountModal()
    const cards = w.findAll('button.q-type-card')
    expect(cards[0].classes()).not.toContain('q-type-card-selected')
    expect(cards[1].classes()).toContain('q-type-card-selected')
  })

  it('botão "Continuar" fica desabilitado até escolher um tipo', () => {
    const w = mountModal()
    const continueBtn = w.findAll('button').find((b) => b.text().trim() === 'Continuar')
    expect(continueBtn.element.disabled).toBe(true)
  })

  it('clicar "Continuar" com tipo escolhido chama goToQuestionDetails', async () => {
    mockState.qForm.value.question_type = 'simple_choice'
    const w = mountModal()
    const continueBtn = w.findAll('button').find((b) => b.text().trim() === 'Continuar')
    expect(continueBtn.element.disabled).toBe(false)
    await continueBtn.trigger('click')
    expect(mockState.goToQuestionDetails).toHaveBeenCalledTimes(1)
  })

  it('clicar Cancelar chama cancelQuestionForm', async () => {
    const w = mountModal()
    const cancelBtn = w.findAll('button').find((b) => b.text().trim() === 'Cancelar')
    await cancelBtn.trigger('click')
    expect(mockState.cancelQuestionForm).toHaveBeenCalledTimes(1)
  })
})

describe('NodeExamModal — sub-etapa 2 do formulário de pergunta (detalhes)', () => {
  beforeEach(() => {
    mockState.step.value = 2
    mockState.examId.value = 42
    mockState.showQuestionForm.value = true
    mockState.questionStep.value = 2
    mockState.qForm.value.question_type = 'multiple_choice'
  })

  it('exibe formulário de detalhes quando questionStep=2', () => {
    const w = mountModal()
    expect(w.text()).toContain('Nova Pergunta')
    expect(w.find('textarea[placeholder="Escreve aqui a pergunta"]').exists()).toBe(true)
  })

  it('exibe o botão de voltar pro tipo (criação nova)', () => {
    const w = mountModal()
    expect(w.find('[title="Voltar ao tipo"]').exists()).toBe(true)
  })

  it('clicar em voltar chama goBackToQuestionType', async () => {
    const w = mountModal()
    await w.find('[title="Voltar ao tipo"]').trigger('click')
    expect(mockState.goBackToQuestionType).toHaveBeenCalledTimes(1)
  })

  it('exibe o botão de voltar também ao editar (permite trocar o tipo)', () => {
    mockState.editingQuestionId.value = 7
    const w = mountModal()
    expect(w.find('[title="Voltar ao tipo"]').exists()).toBe(true)
  })

  it('não exibe mais o dropdown de tipo — o tipo já foi escolhido na sub-etapa 1', () => {
    const w = mountModal()
    expect(w.find('select').exists()).toBe(false)
  })

  it('clicar Cancelar chama cancelQuestionForm', async () => {
    const w = mountModal()
    const cancelBtn = w.findAll('button').find((b) => b.text().trim() === 'Cancelar')
    await cancelBtn.trigger('click')
    expect(mockState.cancelQuestionForm).toHaveBeenCalledTimes(1)
  })

  it('clicar Adicionar chama createQuestion', async () => {
    const w = mountModal()
    // O botão do formulário tem texto exato 'Adicionar' (diferente de 'Adicionar Pergunta')
    const addBtn = w.findAll('button').find((b) => b.text().trim() === 'Adicionar')
    await addBtn.trigger('click')
    expect(mockState.createQuestion).toHaveBeenCalledTimes(1)
  })

  it('botão Adicionar fica desabilitado quando isCreatingQuestion=true', () => {
    mockState.isCreatingQuestion.value = true
    const w = mountModal()
    const addBtn = w.findAll('button').find((b) => b.text().includes('Salvando...'))
    expect(addBtn.element.disabled).toBe(true)
  })

  it('exibe as alternativas com o placeholder certo (sem label — minimalista)', () => {
    mockState.qForm.value.options = ['Opção A', 'Opção B', 'Opção C']
    const w = mountModal()
    expect(w.find('textarea[placeholder="Alternativa 1"]').exists()).toBe(true)
  })

  it('não exibe mais textarea de gabarito — dissertativa foi removida', () => {
    const w = mountModal()
    expect(w.find('textarea[placeholder="Gabarito esperado"]').exists()).toBe(false)
  })

  it('não exibe mais botão manual de "Adicionar opção" — a próxima aparece sozinha ao preencher', () => {
    mockState.qForm.value.options = ['A', 'B']
    const w = mountModal()
    expect(w.text()).not.toContain('Adicionar opção')
  })

  it('renderiza uma linha de alternativa por item em qForm.options (revelação incremental é feita pelo composable)', () => {
    mockState.qForm.value.options = ['A', '']
    const w = mountModal()
    const optionInputs = w.findAll('textarea.option-input')
    expect(optionInputs).toHaveLength(2)
  })

  it('clicar no X de uma alternativa chama removeOption com o índice', async () => {
    mockState.qForm.value.options = ['Opção A', 'Opção B']
    const w = mountModal()
    const removeBtns = w.findAll('button.option-remove')
    expect(removeBtns.length).toBe(2)
    await removeBtns[0].trigger('click')
    expect(mockState.removeOption).toHaveBeenCalledWith(0)
  })

  it('não exibe o X de remover quando só há 1 alternativa', () => {
    mockState.qForm.value.options = ['Única']
    const w = mountModal()
    expect(w.find('button.option-remove').exists()).toBe(false)
  })

  it('clicar no seletor da alternativa chama toggleCorrectOption com o índice', async () => {
    mockState.qForm.value.question_type = 'simple_choice'
    mockState.qForm.value.options = ['A', 'B']
    const w = mountModal()
    const markers = w.findAll('button.option-marker')
    await markers[1].trigger('click')
    expect(mockState.toggleCorrectOption).toHaveBeenCalledWith(1)
  })

  it('destaca a linha da alternativa marcada como correta', () => {
    mockState.qForm.value.question_type = 'simple_choice'
    mockState.qForm.value.options = ['A', 'B']
    mockState.qForm.value.correct_answer_simple = 1
    const w = mountModal()
    const rows = w.findAll('.option-row')
    expect(rows[0].classes()).not.toContain('option-row-correct')
    expect(rows[1].classes()).toContain('option-row-correct')
  })

  it('usa marcador redondo (radio) pra Escolha Única e quadrado (checkbox) pra Múltiplas Respostas', () => {
    mockState.qForm.value.question_type = 'simple_choice'
    mockState.qForm.value.options = ['A']
    const wSimple = mountModal()
    expect(wSimple.find('.option-marker-radio').exists()).toBe(true)
    expect(wSimple.find('.option-marker-checkbox').exists()).toBe(false)

    mockState.qForm.value.question_type = 'multiple_choice'
    const wMultiple = mountModal()
    expect(wMultiple.find('.option-marker-checkbox').exists()).toBe(true)
    expect(wMultiple.find('.option-marker-radio').exists()).toBe(false)
  })

  it('desabilita o seletor de uma alternativa ainda vazia', () => {
    mockState.qForm.value.options = ['Preenchida', '']
    const w = mountModal()
    const markers = w.findAll('button.option-marker')
    expect(markers[0].element.disabled).toBe(false)
    expect(markers[1].element.disabled).toBe(true)
  })
})

describe('NodeExamModal — AlertBox de erro', () => {
  it('exibe AlertBox quando saveError está definido', () => {
    mockState.saveError.value = 'Ocorreu um erro ao salvar'
    const w = mountModal()
    expect(w.find('.alert-box').exists()).toBe(true)
  })

  it('não exibe AlertBox quando saveError é null', () => {
    mockState.saveError.value = null
    const w = mountModal()
    expect(w.find('.alert-box').exists()).toBe(false)
  })

  it('dismiss do AlertBox limpa saveError', async () => {
    mockState.saveError.value = 'Erro X'
    const w = mountModal()
    const alertBox = w.findComponent({ name: 'AlertBox' })
    await alertBox.vm.$emit('dismiss')
    expect(mockState.saveError.value).toBeNull()
  })
})

describe('NodeExamModal — onMounted', () => {
  it('chama loadQuestions quando examId existe ao montar', () => {
    mockState.examId.value = 10
    mountModal(1, { id: 10, name: 'Prova X' })
    expect(mockState.loadQuestions).toHaveBeenCalledTimes(1)
  })

  it('não chama loadQuestions quando examId é null ao montar', () => {
    mockState.examId.value = null
    mountModal()
    expect(mockState.loadQuestions).not.toHaveBeenCalled()
  })
})

describe('NodeExamModal — mensagens de erro de validação', () => {
  it('exibe erro de validação do campo nome', () => {
    mockState.errors.value = { name: 'Nome é obrigatório' }
    const w = mountModal()
    expect(w.text()).toContain('Nome é obrigatório')
  })

  it('exibe erro de validação da descrição', () => {
    mockState.errors.value = { description: 'Descrição é obrigatória' }
    const w = mountModal()
    expect(w.text()).toContain('Descrição é obrigatória')
  })
})

describe('NodeExamModal — v-model do formulário de informações', () => {
  it('v-model atualiza examData.name ao digitar', async () => {
    const w = mountModal()
    await w.find('input[placeholder="Ex: Prova do Módulo 1"]').setValue('Minha Prova')
    expect(mockState.examData.value.name).toBe('Minha Prova')
  })

  it('v-model atualiza examData.description ao digitar', async () => {
    const w = mountModal()
    await w.find('textarea[placeholder="Objetivo da prova"]').setValue('Testar conhecimentos')
    expect(mockState.examData.value.description).toBe('Testar conhecimentos')
  })

  it('v-model atualiza examData.duration_minutes ao digitar', async () => {
    const w = mountModal()
    await w.find('input[placeholder="60"]').setValue(90)
    expect(mockState.examData.value.duration_minutes).toBe(90)
  })

  it('v-model atualiza examData.passing_score ao digitar', async () => {
    const w = mountModal()
    await w.find('input[placeholder="70"]').setValue(80)
    expect(mockState.examData.value.passing_score).toBe(80)
  })

  it('v-model atualiza examData.max_attempts ao digitar', async () => {
    const w = mountModal()
    await w.find('input[placeholder="3"]').setValue(5)
    expect(mockState.examData.value.max_attempts).toBe(5)
  })
})

describe('NodeExamModal — v-model no formulário de questão', () => {
  beforeEach(() => {
    mockState.step.value = 2
    mockState.examId.value = 42
    mockState.showQuestionForm.value = true
    mockState.questionStep.value = 2
    mockState.qForm.value.question_type = 'multiple_choice'
  })

  it('v-model atualiza qForm.question ao digitar', async () => {
    const w = mountModal()
    await w.find('textarea[placeholder="Escreve aqui a pergunta"]').setValue('Nova pergunta?')
    expect(mockState.qForm.value.question).toBe('Nova pergunta?')
  })

  it('v-model atualiza qForm.score ao digitar', async () => {
    const w = mountModal()
    await w.find('input[placeholder="10"]').setValue(20)
    expect(mockState.qForm.value.score).toBe(20)
  })

  it('v-model atualiza o texto de uma alternativa', async () => {
    mockState.qForm.value.options = ['', '', '']
    const w = mountModal()
    const optionInputs = w.findAll('textarea.option-input')
    await optionInputs[0].setValue('Resposta A')
    expect(mockState.qForm.value.options[0]).toBe('Resposta A')
  })

  // A marcação de resposta correta não é mais v-model num input nativo —
  // é um clique no seletor da própria linha (toggleCorrectOption), coberto
  // em "NodeExamModal — sub-etapa 2 do formulário de pergunta (detalhes)".
})

describe('NodeExamModal — classes condicionais de erro nos campos da prova', () => {
  it('aplica a borda vermelha no campo nome quando há erro', () => {
    mockState.errors.value = { name: 'Obrigatório' }
    const w = mountModal()
    expect(w.find('input[placeholder="Ex: Prova do Módulo 1"]').classes()).toContain('border-red-600')
  })

  it('não aplica a borda vermelha no campo nome quando não há erro', () => {
    mockState.errors.value = {}
    const w = mountModal()
    expect(w.find('input[placeholder="Ex: Prova do Módulo 1"]').classes()).not.toContain('border-red-600')
  })

  it('aplica a borda vermelha na descrição quando há erro', () => {
    mockState.errors.value = { description: 'Obrigatório' }
    const w = mountModal()
    expect(w.find('textarea[placeholder="Objetivo da prova"]').classes()).toContain('border-red-600')
  })

  it('aplica a borda vermelha na duração quando há erro', () => {
    mockState.errors.value = { duration_minutes: 'Inválido' }
    const w = mountModal()
    expect(w.find('input[placeholder="60"]').classes()).toContain('border-red-600')
  })

  it('aplica a borda vermelha na nota mínima quando há erro', () => {
    mockState.errors.value = { passing_score: 'Inválido' }
    const w = mountModal()
    expect(w.find('input[placeholder="70"]').classes()).toContain('border-red-600')
  })

  it('aplica a borda vermelha nas tentativas quando há erro', () => {
    mockState.errors.value = { max_attempts: 'Inválido' }
    const w = mountModal()
    expect(w.find('input[placeholder="3"]').classes()).toContain('border-red-600')
  })
})

describe('NodeExamModal — classes condicionais de erro no formulário de questão', () => {
  beforeEach(() => {
    mockState.step.value = 2
    mockState.examId.value = 42
    mockState.showQuestionForm.value = true
    mockState.questionStep.value = 2
    mockState.qForm.value.question_type = 'multiple_choice'
  })

  it('aplica input-error no enunciado quando há erro', () => {
    mockState.qErrors.value = { question: 'Obrigatório' }
    const w = mountModal()
    expect(w.find('textarea[placeholder="Escreve aqui a pergunta"]').classes()).toContain('input-error')
  })

  it('não aplica input-error no enunciado quando não há erro', () => {
    mockState.qErrors.value = {}
    const w = mountModal()
    expect(w.find('textarea[placeholder="Escreve aqui a pergunta"]').classes()).not.toContain('input-error')
  })

  it('aplica score-badge-error no badge de pontuação quando há erro', () => {
    mockState.qErrors.value = { score: 'Inválido' }
    const w = mountModal()
    expect(w.find('.score-badge').classes()).toContain('score-badge-error')
  })

  it('exibe a mensagem de erro da pontuação', () => {
    mockState.qErrors.value = { score: 'Inválido' }
    const w = mountModal()
    expect(w.text()).toContain('Inválido')
  })
})
