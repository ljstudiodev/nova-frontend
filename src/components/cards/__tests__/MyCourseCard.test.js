import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import MyCourseCard from '@/components/cards/MyCourseCard.vue'

const makeCourse = (overrides = {}) => ({
  id: 1,
  name: 'Vue Avançado',
  trainingName: null,
  entityLogo: null,
  entityName: null,
  progress: 0,
  completedLessons: 0,
  lessons_count: 0,
  ...overrides,
})

const mountCard = (course = makeCourse(), slots = {}) =>
  mount(MyCourseCard, { props: { course }, slots })

describe('MyCourseCard — renderização', () => {
  it('renderiza o nome do curso', () => {
    expect(mountCard(makeCourse({ name: 'Curso Exemplo' })).text()).toContain('Curso Exemplo')
  })

  it('mostra a trilha quando trainingName existe e esconde quando não existe', () => {
    expect(mountCard(makeCourse({ trainingName: 'Trilha Dev' })).find('.training-tag').text()).toBe('Trilha Dev')
    expect(mountCard().find('.training-tag').exists()).toBe(false)
  })

  it('mostra "feitas / total aulas" só quando o curso tem aulas', () => {
    const w = mountCard(makeCourse({ completedLessons: 3, lessons_count: 10 }))
    expect(w.find('.lessons-info').text().replace(/\s/g, '')).toBe('3/10aulas')
    expect(mountCard(makeCourse({ lessons_count: 0 })).find('.lessons-info').exists()).toBe(false)
  })

  it('sem logo, mostra as iniciais do curso', () => {
    expect(mountCard(makeCourse({ name: 'Vue Avançado' })).find('.logo-initials').text()).toBe('VA')
  })

  it('com logo da entidade, mostra a imagem com o nome da entidade no alt', () => {
    const w = mountCard(makeCourse({ entityLogo: 'https://x/logo.png', entityName: 'Acme' }))
    const img = w.get('img.logo-img')
    expect(img.attributes('src')).toBe('https://x/logo.png')
    expect(img.attributes('alt')).toBe('Acme')
    expect(w.find('.logo-initials').exists()).toBe(false)
  })

  it('o alt cai no nome do curso quando não há nome da entidade', () => {
    const w = mountCard(makeCourse({ entityLogo: 'https://x/logo.png', name: 'Curso Z' }))
    expect(w.get('img.logo-img').attributes('alt')).toBe('Curso Z')
  })

  it('se a imagem da logo falhar, troca pelo ícone de fallback', async () => {
    const w = mountCard(makeCourse({ entityLogo: 'https://x/quebrada.png' }))
    await w.get('img.logo-img').trigger('error')
    expect(w.find('img.logo-img').exists()).toBe(false)
    expect(w.find('.logo-initials').exists()).toBe(false)
  })

  it('renderiza os slots badge e actions', () => {
    const w = mountCard(makeCourse(), {
      badge: '<span data-testid="badge">Concluído</span>',
      actions: '<button data-testid="act">Abrir</button>',
    })
    expect(w.find('.badge-slot [data-testid="badge"]').exists()).toBe(true)
    expect(w.find('.card-actions [data-testid="act"]').exists()).toBe(true)
  })

  it('sem slot badge não renderiza o container do badge', () => {
    expect(mountCard().find('.badge-slot').exists()).toBe(false)
  })
})

describe('MyCourseCard — progresso', () => {
  it('a barra de progresso reflete a porcentagem do curso', () => {
    const w = mountCard(makeCourse({ progress: 40 }))
    expect(w.get('.header-progress-fill').attributes('style')).toContain('width: 40%')
  })

  it('só mostra o marcador arrastável quando há progresso', () => {
    expect(mountCard(makeCourse({ progress: 0 })).find('.header-progress-thumb').exists()).toBe(false)
    expect(mountCard(makeCourse({ progress: 10 })).find('.header-progress-thumb').exists()).toBe(true)
  })
})

describe('MyCourseCard — clique e arraste', () => {
  let rafCallbacks

  beforeEach(() => {
    rafCallbacks = []
    vi.stubGlobal('requestAnimationFrame', (cb) => {
      rafCallbacks.push(cb)
      return rafCallbacks.length
    })
    vi.stubGlobal('cancelAnimationFrame', vi.fn())
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  const mouse = (type, clientX) => document.dispatchEvent(new MouseEvent(type, { clientX }))

  it('clicar no card emite view-details', async () => {
    const w = mountCard()
    await w.trigger('click')
    expect(w.emitted('view-details')).toHaveLength(1)
  })

  it('clicar no marcador não propaga para o card', async () => {
    const w = mountCard(makeCourse({ progress: 50 }))
    await w.get('.header-progress-thumb').trigger('click')
    expect(w.emitted('view-details')).toBeUndefined()
  })

  it('arrastar o marcador marca o estado ativo e move a barra', async () => {
    const w = mountCard(makeCourse({ progress: 50 }))
    const thumb = w.get('.header-progress-thumb')

    await thumb.trigger('mousedown', { clientX: 100 })
    expect(thumb.classes()).toContain('thumb--active')

    mouse('mousemove', 140)
    await w.vm.$nextTick()
    expect(w.get('.header-progress-fill').attributes('style')).toContain('transition: none')
    mouse('mouseup', 140)
  })

  it('depois de arrastar, o clique seguinte no card é ignorado uma vez', async () => {
    const w = mountCard(makeCourse({ progress: 50 }))
    await w.get('.header-progress-thumb').trigger('mousedown', { clientX: 100 })
    mouse('mousemove', 160)
    mouse('mouseup', 160)

    await w.trigger('click')
    expect(w.emitted('view-details')).toBeUndefined()

    await w.trigger('click')
    expect(w.emitted('view-details')).toHaveLength(1)
  })

  it('um movimento pequeno (até 2px) não conta como arraste', async () => {
    const w = mountCard(makeCourse({ progress: 50 }))
    await w.get('.header-progress-thumb').trigger('mousedown', { clientX: 100 })
    mouse('mousemove', 101)
    mouse('mouseup', 101)

    await w.trigger('click')
    expect(w.emitted('view-details')).toHaveLength(1)
  })

  it('ao soltar, a barra volta para a posição natural pela animação (mola)', async () => {
    const w = mountCard(makeCourse({ progress: 50 }))
    await w.get('.header-progress-thumb').trigger('mousedown', { clientX: 100 })
    mouse('mousemove', 130)
    mouse('mouseup', 130)

    // roda os quadros da animação até assentar
    for (let i = 0; i < 400 && rafCallbacks.length; i += 1) rafCallbacks.shift()()
    await w.vm.$nextTick()

    expect(w.get('.header-progress-fill').attributes('style')).toContain('width: 50%')
    expect(w.get('.header-progress-thumb').classes()).not.toContain('thumb--active')
  })

  it('ao desmontar durante a animação, cancela o quadro pendente', async () => {
    const w = mountCard(makeCourse({ progress: 50 }))
    await w.get('.header-progress-thumb').trigger('mousedown', { clientX: 100 })
    mouse('mousemove', 130)
    mouse('mouseup', 130)

    w.unmount()
    expect(cancelAnimationFrame).toHaveBeenCalled()
  })

  it('começar um novo arraste cancela a animação em andamento', async () => {
    const w = mountCard(makeCourse({ progress: 50 }))
    const thumb = w.get('.header-progress-thumb')
    await thumb.trigger('mousedown', { clientX: 100 })
    mouse('mousemove', 130)
    mouse('mouseup', 130) // dispara a mola (RAF pendente)

    await thumb.trigger('mousedown', { clientX: 100 })
    expect(cancelAnimationFrame).toHaveBeenCalled()
    mouse('mouseup', 100)
  })
})

describe('MyCourseCard — capa do curso', () => {
  it('com thumbnail_path mostra só a capa: sem logo, iniciais nem play por cima', () => {
    const w = mountCard(makeCourse({ thumbnail_path: 'https://pub/capa.png' }))
    expect(w.get('[data-testid="course-cover-img"]').attributes('src')).toBe('https://pub/capa.png')
    expect(w.find('.logo-ring').exists()).toBe(false)
    expect(w.find('.play-icon').exists()).toBe(false)
  })

  it('sem thumbnail_path mantém o logo em destaque', () => {
    const w = mountCard()
    expect(w.find('[data-testid="course-cover-img"]').exists()).toBe(false)
    expect(w.find('.logo-ring').exists()).toBe(true)
  })
})
