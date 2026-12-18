import { useToast } from '@/composables/useToast'

describe('useToast', () => {
  let toast

  beforeEach(() => {
    toast = useToast()
    toast.clear()
  })

  it('começa com lista de toasts vazia', () => {
    expect(toast.toasts.value).toHaveLength(0)
  })

  it('show adiciona um toast e retorna o id numérico', () => {
    const id = toast.show({ message: 'Mensagem' })
    expect(typeof id).toBe('number')
    expect(toast.toasts.value).toHaveLength(1)
    expect(toast.toasts.value[0].message).toBe('Mensagem')
  })

  it('show usa valores padrão quando opções não são passadas', () => {
    toast.show({})
    const t = toast.toasts.value[0]
    expect(t.variant).toBe('info')
    expect(t.code).toBeNull()
    expect(t.duration).toBe(5000)
    expect(t.position).toBe('top-right')
  })

  it('success cria toast com variant=success', () => {
    toast.success('Operação concluída')
    const t = toast.toasts.value[0]
    expect(t.variant).toBe('success')
    expect(t.message).toBe('Operação concluída')
    expect(t.duration).toBe(5000)
  })

  it('error cria toast com variant=error, duração maior e code opcional', () => {
    toast.error('Algo deu errado', 404)
    const t = toast.toasts.value[0]
    expect(t.variant).toBe('error')
    expect(t.code).toBe(404)
    expect(t.duration).toBe(7000)
  })

  it('error sem code definido fica null', () => {
    toast.error('Algo deu errado')
    expect(toast.toasts.value[0].code).toBeNull()
  })

  it('warning cria toast com variant=warning', () => {
    toast.warning('Atenção aqui')
    expect(toast.toasts.value[0].variant).toBe('warning')
    expect(toast.toasts.value[0].duration).toBe(6000)
  })

  it('info cria toast com variant=info', () => {
    toast.info('Informação')
    expect(toast.toasts.value[0].variant).toBe('info')
  })

  it('remove exclui o toast pelo id mantendo os demais', () => {
    const id = toast.show({ message: 'Para remover' })
    toast.show({ message: 'Para manter' })
    toast.remove(id)
    expect(toast.toasts.value).toHaveLength(1)
    expect(toast.toasts.value[0].message).toBe('Para manter')
  })

  it('remove não faz nada para id inexistente', () => {
    toast.show({ message: 'Existente' })
    toast.remove(99999)
    expect(toast.toasts.value).toHaveLength(1)
  })

  it('clear remove todos os toasts', () => {
    toast.success('Um')
    toast.error('Dois')
    toast.warning('Três')
    toast.clear()
    expect(toast.toasts.value).toHaveLength(0)
  })

  it('ids são únicos entre chamadas consecutivas', () => {
    const id1 = toast.show({ message: 'A' })
    const id2 = toast.show({ message: 'B' })
    expect(id1).not.toBe(id2)
  })
})
