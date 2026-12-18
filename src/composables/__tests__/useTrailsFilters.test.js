import { describe, it, expect } from 'vitest'
import { ref } from 'vue'
import { useTrailsFilters, DEFAULT_TRAIL_SORT } from '@/composables/useTrailsFilters'

const t = (key) => key

const TRAILS = [
  { id: 1, name: 'Vendas', description: 'Técnicas de negociação', created_at: '2026-03-01T10:00:00Z' },
  { id: 2, name: 'Administração', description: 'Gestão de equipes', created_at: '2026-05-10T10:00:00Z' },
  { id: 3, name: 'Excel avançado', description: null, created_at: '2026-01-15T10:00:00Z' },
  { id: 4, name: 'água e meio ambiente', description: 'Sustentabilidade', created_at: '2026-04-20T10:00:00Z' },
]

function make(list = TRAILS) {
  const trails = ref(list)
  return { trails, ...useTrailsFilters({ trails, t }) }
}

const names = (list) => list.map((trail) => trail.name)

describe('useTrailsFilters — estado inicial', () => {
  it('começa sem busca e na ordem padrão (mais recentes)', () => {
    const { filters } = make()
    expect(filters.value).toEqual({ search: '', sort: DEFAULT_TRAIL_SORT })
    expect(DEFAULT_TRAIL_SORT).toBe('recent')
  })

  it('não há filtro ativo e o contador é zero', () => {
    const { hasActiveFilters, activeCount } = make()
    expect(hasActiveFilters.value).toBe(false)
    expect(activeCount.value).toBe(0)
  })

  it('lista todas as trilhas, das mais recentes para as mais antigas', () => {
    expect(names(make().filteredTrails.value)).toEqual([
      'Administração',
      'água e meio ambiente',
      'Vendas',
      'Excel avançado',
    ])
  })

  it('expõe as quatro opções de ordenação traduzidas', () => {
    const { sortOptions } = make()
    expect(sortOptions.value).toEqual([
      { value: 'recent', label: 'trails_manage.sort_recent' },
      { value: 'oldest', label: 'trails_manage.sort_oldest' },
      { value: 'name_asc', label: 'trails_manage.sort_name_asc' },
      { value: 'name_desc', label: 'trails_manage.sort_name_desc' },
    ])
  })
})

describe('useTrailsFilters — busca', () => {
  it('filtra pelo nome ignorando maiúsculas', () => {
    const { filters, filteredTrails } = make()
    filters.value.search = 'VENDAS'
    expect(names(filteredTrails.value)).toEqual(['Vendas'])
  })

  it('ignora acentos nos dois lados', () => {
    const { filters, filteredTrails } = make()
    filters.value.search = 'agua'
    expect(names(filteredTrails.value)).toEqual(['água e meio ambiente'])
    filters.value.search = 'administracao'
    expect(names(filteredTrails.value)).toEqual(['Administração'])
  })

  it('também procura na descrição', () => {
    const { filters, filteredTrails } = make()
    filters.value.search = 'negociacao'
    expect(names(filteredTrails.value)).toEqual(['Vendas'])
  })

  it('aceita trilha sem descrição', () => {
    const { filters, filteredTrails } = make()
    filters.value.search = 'excel'
    expect(names(filteredTrails.value)).toEqual(['Excel avançado'])
  })

  it('espaços nas pontas não contam como busca', () => {
    const { filters, filteredTrails, hasActiveFilters } = make()
    filters.value.search = '   '
    expect(filteredTrails.value).toHaveLength(4)
    expect(hasActiveFilters.value).toBe(false)
  })

  it('busca sem resultado devolve lista vazia', () => {
    const { filters, filteredTrails } = make()
    filters.value.search = 'zzz'
    expect(filteredTrails.value).toEqual([])
  })
})

describe('useTrailsFilters — ordenação', () => {
  it('mais antigas primeiro', () => {
    const { filters, filteredTrails } = make()
    filters.value.sort = 'oldest'
    expect(names(filteredTrails.value)).toEqual([
      'Excel avançado',
      'Vendas',
      'água e meio ambiente',
      'Administração',
    ])
  })

  it('nome de A a Z ignora acento e maiúscula', () => {
    const { filters, filteredTrails } = make()
    filters.value.sort = 'name_asc'
    expect(names(filteredTrails.value)).toEqual([
      'Administração',
      'água e meio ambiente',
      'Excel avançado',
      'Vendas',
    ])
  })

  it('nome de Z a A', () => {
    const { filters, filteredTrails } = make()
    filters.value.sort = 'name_desc'
    expect(names(filteredTrails.value)).toEqual([
      'Vendas',
      'Excel avançado',
      'água e meio ambiente',
      'Administração',
    ])
  })

  it('ordem desconhecida cai na padrão', () => {
    const { filters, filteredTrails } = make()
    filters.value.sort = 'qualquer'
    expect(names(filteredTrails.value)[0]).toBe('Administração')
  })

  it('não altera a lista original', () => {
    const { trails, filters, filteredTrails } = make()
    filters.value.sort = 'name_desc'
    filteredTrails.value
    expect(names(trails.value)).toEqual(names(TRAILS))
  })

  it('trilhas sem data ficam por último nas mais recentes', () => {
    const { filteredTrails } = make([
      { id: 1, name: 'A', created_at: null },
      { id: 2, name: 'B', created_at: '2026-01-01T00:00:00Z' },
    ])
    expect(names(filteredTrails.value)).toEqual(['B', 'A'])
  })
})

describe('useTrailsFilters — filtros ativos', () => {
  it('ordem diferente da padrão conta como filtro', () => {
    const { filters, hasActiveFilters, activeCount } = make()
    filters.value.sort = 'name_asc'
    expect(hasActiveFilters.value).toBe(true)
    expect(activeCount.value).toBe(1)
  })

  it('busca e ordem somam dois', () => {
    const { filters, activeCount } = make()
    filters.value.search = 'a'
    filters.value.sort = 'oldest'
    expect(activeCount.value).toBe(2)
  })

  it('clearFilters volta ao estado inicial', () => {
    const { filters, clearFilters, hasActiveFilters } = make()
    filters.value.search = 'x'
    filters.value.sort = 'name_desc'
    clearFilters()
    expect(filters.value).toEqual({ search: '', sort: 'recent' })
    expect(hasActiveFilters.value).toBe(false)
  })
})

describe('useTrailsFilters — lista vazia por causa do filtro', () => {
  it('é verdadeiro quando há trilhas mas a busca esconde todas', () => {
    const { filters, isFilteredEmpty } = make()
    filters.value.search = 'zzz'
    expect(isFilteredEmpty.value).toBe(true)
  })

  it('é falso quando não existe nenhuma trilha', () => {
    const { filters, isFilteredEmpty } = make([])
    filters.value.search = 'zzz'
    expect(isFilteredEmpty.value).toBe(false)
  })

  it('é falso quando a busca encontra algo', () => {
    const { filters, isFilteredEmpty } = make()
    filters.value.search = 'vendas'
    expect(isFilteredEmpty.value).toBe(false)
  })

  it('acompanha mudanças na lista de trilhas', () => {
    const { trails, filteredTrails } = make()
    trails.value = [...trails.value, { id: 9, name: 'Nova', created_at: '2027-01-01T00:00:00Z' }]
    expect(names(filteredTrails.value)[0]).toBe('Nova')
  })

  it('lida com trails indefinido', () => {
    const trails = ref(undefined)
    const { filteredTrails, isFilteredEmpty } = useTrailsFilters({ trails, t })
    expect(filteredTrails.value).toEqual([])
    expect(isFilteredEmpty.value).toBe(false)
  })
})
