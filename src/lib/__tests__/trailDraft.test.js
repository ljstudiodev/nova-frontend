import { describe, it, expect, vi, beforeEach } from 'vitest'
import { saveTrailDraft, loadTrailDraft, clearTrailDraft, hasDraftContent } from '@/lib/trailDraft'

const draft = { name: 'Minha trilha', is_public: false, courses: [{ id: 1, name: 'A' }], step: 2 }

beforeEach(() => {
  sessionStorage.clear()
  vi.restoreAllMocks()
})

describe('hasDraftContent', () => {
  it('nome ou cursos preenchidos contam como conteúdo', () => {
    expect(hasDraftContent({ name: 'x', courses: [] })).toBe(true)
    expect(hasDraftContent({ name: '', courses: [{ id: 1 }] })).toBe(true)
  })

  it('vazio, só espaços ou ausente não conta', () => {
    expect(hasDraftContent({ name: '   ', courses: [] })).toBe(false)
    expect(hasDraftContent({})).toBe(false)
    expect(hasDraftContent(null)).toBe(false)
  })
})

describe('salvar e carregar', () => {
  it('guarda e devolve o rascunho do mesmo usuário e escopo', () => {
    saveTrailDraft(7, 'new', draft)
    expect(loadTrailDraft(7, 'new')).toEqual(draft)
  })

  it('é separado por usuário e por escopo (criação x edição de cada trilha)', () => {
    saveTrailDraft(7, 'new', draft)
    expect(loadTrailDraft(8, 'new')).toBeNull()
    expect(loadTrailDraft(7, '5')).toBeNull()
    saveTrailDraft(7, '5', { ...draft, name: 'edição' })
    expect(loadTrailDraft(7, '5').name).toBe('edição')
    expect(loadTrailDraft(7, 'new').name).toBe('Minha trilha')
  })

  it('sem rascunho devolve nulo', () => {
    expect(loadTrailDraft(7, 'new')).toBeNull()
  })

  it('usa sessionStorage, não localStorage (não vaza para outras abas nem sobrevive ao navegador)', () => {
    saveTrailDraft(7, 'new', draft)
    expect(sessionStorage.length).toBe(1)
    expect(localStorage.length).toBe(0)
  })

  it('corrige campos inválidos e descarta cursos sem id', () => {
    sessionStorage.setItem(
      'nova_trail_draft:7:new',
      JSON.stringify({ name: 123, is_public: 1, courses: [{ id: 1 }, { name: 'sem id' }, null], step: 'x' }),
    )
    expect(loadTrailDraft(7, 'new')).toEqual({ name: '', is_public: true, courses: [{ id: 1 }], step: 1 })
  })

  it('conteúdo corrompido ou sem a lista de cursos vira nulo', () => {
    sessionStorage.setItem('nova_trail_draft:7:new', '{quebrado')
    expect(loadTrailDraft(7, 'new')).toBeNull()
    sessionStorage.setItem('nova_trail_draft:7:new', JSON.stringify({ name: 'x' }))
    expect(loadTrailDraft(7, 'new')).toBeNull()
  })

  it('sem usuário não guarda nem carrega', () => {
    saveTrailDraft(null, 'new', draft)
    saveTrailDraft(undefined, 'new', draft)
    expect(sessionStorage.length).toBe(0)
    expect(loadTrailDraft(null, 'new')).toBeNull()
  })
})

describe('limpar', () => {
  it('remove só o rascunho do escopo pedido', () => {
    saveTrailDraft(7, 'new', draft)
    saveTrailDraft(7, '5', draft)
    clearTrailDraft(7, 'new')
    expect(loadTrailDraft(7, 'new')).toBeNull()
    expect(loadTrailDraft(7, '5')).not.toBeNull()
  })

  it('sem usuário não faz nada', () => {
    saveTrailDraft(7, 'new', draft)
    clearTrailDraft(null, 'new')
    expect(loadTrailDraft(7, 'new')).not.toBeNull()
  })
})

describe('storage indisponível', () => {
  it('não lança ao salvar, carregar nem limpar', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError')
    })
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(() => saveTrailDraft(7, 'new', draft)).not.toThrow()
    expect(loadTrailDraft(7, 'new')).toBeNull()
    expect(() => clearTrailDraft(7, 'new')).not.toThrow()
  })
})
