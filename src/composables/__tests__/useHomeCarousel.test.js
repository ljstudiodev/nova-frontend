import { describe, it, expect, vi } from 'vitest'
import {
  useHomeCarousel,
  groupForRole,
  SLIDES_BY_GROUP,
  SLIDE_IDS,
  themeFor,
} from '@/composables/useHomeCarousel'

const t = (key) => key

function make(role) {
  const router = { push: vi.fn() }
  return { ...useHomeCarousel({ authStore: { role }, router, t }), router }
}

describe('groupForRole', () => {
  it.each([
    ['student', 'student'],
    ['trainer', 'trainer'],
    ['director', 'management'],
    ['manager', 'management'],
    ['admin', 'management'],
    ['developer', 'management'],
  ])('%s → %s', (role, group) => {
    expect(groupForRole(role)).toBe(group)
  })

  it('ignora maiúsculas e minúsculas', () => {
    expect(groupForRole('Admin')).toBe('management')
    expect(groupForRole('TRAINER')).toBe('trainer')
  })

  it('role ausente ou desconhecida é student', () => {
    expect(groupForRole(null)).toBe('student')
    expect(groupForRole(undefined)).toBe('student')
    expect(groupForRole('visitor')).toBe('student')
  })
})

describe('SLIDES_BY_GROUP — regras do carrossel', () => {
  it('cada grupo tem exatamente 4 slides, sem repetir', () => {
    for (const [group, ids] of Object.entries(SLIDES_BY_GROUP)) {
      expect(ids, group).toHaveLength(4)
      expect(new Set(ids).size, group).toBe(4)
    }
  })

  it('todo slide listado existe e tem um destino (rota nomeada)', () => {
    const used = new Set(Object.values(SLIDES_BY_GROUP).flat())
    for (const id of used) {
      expect(SLIDE_IDS, id).toContain(id)
    }
    const { slides } = make('student')
    for (const slide of slides.value) {
      expect(slide.to?.name, slide.id).toBeTruthy()
    }
  })

  it('em TODOS os grupos, todo slide abre uma rota nomeada', () => {
    const roles = ['student', 'trainer', 'director', 'admin']
    for (const role of roles) {
      for (const slide of make(role).slides.value) {
        expect(slide.to?.name, role + ':' + slide.id).toBeTruthy()
      }
    }
  })

  it('themeFor alterna a cor do tenant e a secundária, começando pela do tenant', () => {
    expect([0, 1, 2, 3].map((i) => themeFor(i))).toEqual(['brand', 'secondary', 'brand', 'secondary'])
  })

  it('themeFor repete o padrão além do quarto slide', () => {
    expect([4, 5, 6, 7].map((i) => themeFor(i))).toEqual(['brand', 'secondary', 'brand', 'secondary'])
  })

  it('todo slide definido é usado por algum grupo (sem slide órfão)', () => {
    const used = new Set(Object.values(SLIDES_BY_GROUP).flat())
    for (const id of SLIDE_IDS) expect(used.has(id), id).toBe(true)
  })
})

describe('useHomeCarousel — slides por role', () => {
  it.each(Object.keys(SLIDES_BY_GROUP))('grupo %s: slides com título, descrição e botão traduzidos', (group) => {
    const role = { student: 'student', trainer: 'trainer', management: 'director' }[group]
    const { slides } = make(role)
    expect(slides.value).toHaveLength(SLIDES_BY_GROUP[group].length)
    for (const slide of slides.value) {
      expect(slide.title).toBe(`home.carousel.${slide.id}.title`)
      expect(slide.description).toBe(`home.carousel.${slide.id}.description`)
      expect(slide.buttonText).toBe(`home.carousel.${slide.id}.button`)
      expect(slide.layout).toBe('left-bottom')
      expect(slide.doodle).toMatch(/^\/doodles\/carousel\//)
    }
  })

  it.each(Object.keys(SLIDES_BY_GROUP))('grupo %s: cor do tenant nos slides 1 e 3, secundária nos slides 2 e 4', (group) => {
    const role = { student: 'student', trainer: 'trainer', management: 'director' }[group]
    const themes = make(role).slides.value.map((s) => s.theme)
    expect(themes).toEqual(['brand', 'secondary', 'brand', 'secondary'])
  })

  it('"Fique por dentro" usa o news-red só para director e manager (e admin/developer)', () => {
    const doodleOf = (role) => make(role).slides.value.find((s) => s.id === 'news').doodle
    for (const role of ['director', 'manager', 'admin', 'developer']) {
      expect(doodleOf(role), role).toBe('/doodles/carousel/news-red.svg')
    }
    expect(doodleOf('student')).toBe('/doodles/carousel/online-consulting.svg')
  })

  it('student não vê slides de instrutor nem de admin', () => {
    const ids = make('student').slides.value.map((s) => s.id)
    expect(ids).toEqual(['explore', 'certificates', 'specialists', 'news'])
  })

  it('o slide "Aprenda com especialistas" leva ao catálogo de cursos', () => {
    const slide = make('student').slides.value.find((s) => s.id === 'specialists')
    expect(slide).toBeTruthy()
    expect(slide.to).toEqual({ name: 'courses-catalog' })
    const { slides, openSlide, router } = make('director')
    openSlide(slides.value.find((s) => s.id === 'specialists'))
    expect(router.push).toHaveBeenCalledWith({ name: 'courses-catalog' })
  })

  it('trainer vê suas turmas e seus cursos', () => {
    const ids = make('trainer').slides.value.map((s) => s.id)
    expect(ids).toContain('trainer-students')
    expect(ids).toContain('manage-courses')
  })

  it('director e manager veem o mesmo conjunto de gestão', () => {
    expect(make('director').slides.value.map((s) => s.id)).toEqual(
      make('manager').slides.value.map((s) => s.id),
    )
  })

  it('admin e developer veem o mesmo conjunto de director e manager', () => {
    expect(make('admin').slides.value.map((s) => s.id)).toEqual(
      make('developer').slides.value.map((s) => s.id),
    )
    expect(make('admin').slides.value.map((s) => s.id)).toEqual(
      make('director').slides.value.map((s) => s.id),
    )
  })

  it('expõe o grupo atual', () => {
    expect(make('director').group.value).toBe('management')
  })
})

describe('useHomeCarousel — openSlide', () => {
  it('navega para o destino do slide', () => {
    const { slides, openSlide, router } = make('student')
    openSlide(slides.value.find((slide) => slide.id === 'certificates'))
    expect(router.push).toHaveBeenCalledWith({ name: 'my-certificates' })
  })

  it('slide sem destino ou indefinido não navega', () => {
    const { openSlide, router } = make('student')
    openSlide(undefined)
    openSlide({ id: 'x' })
    expect(router.push).not.toHaveBeenCalled()
  })
})
