import { describe, it, expect, beforeEach } from 'vitest'
import { useTour } from '@/composables/useTour'
import { TOURS } from '@/config/tours'
import { scheduleTour, isTourPending } from '@/lib/tourProgress'

const make = (role = 'student', user = { id: 7 }) => useTour({ authStore: { role, user } })

beforeEach(() => localStorage.clear())

describe('useTour — estado inicial', () => {
  it('começa fechado, sem passo atual', () => {
    const { active, current, index } = make()
    expect(active.value).toBe(false)
    expect(current.value).toBeNull()
    expect(index.value).toBe(0)
  })

  it('student tem roteiro; role sem roteiro não tem', () => {
    expect(make('student').hasTour.value).toBe(true)
    expect(make('student').total.value).toBe(TOURS.student.length)
    expect(make('trainer').hasTour.value).toBe(false)
    expect(make('director').total.value).toBe(0)
  })

  it('role ausente cai no roteiro de student', () => {
    expect(make(null).steps.value).toEqual(TOURS.student)
  })
})

describe('useTour — start', () => {
  it('índice fora do roteiro não tem passo atual', () => {
    const { start, index, current } = make()
    start()
    index.value = 99
    expect(current.value).toBeNull()
  })

  it('abre no primeiro passo', () => {
    const { start, active, current, isFirst } = make()
    start()
    expect(active.value).toBe(true)
    expect(current.value).toEqual(TOURS.student[0])
    expect(isFirst.value).toBe(true)
  })

  it('abrir de novo volta ao primeiro passo', () => {
    const { start, next, index } = make()
    start()
    next()
    next()
    start()
    expect(index.value).toBe(0)
  })

  it('não abre se a role não tem roteiro', () => {
    const { start, active } = make('trainer')
    start()
    expect(active.value).toBe(false)
  })
})

describe('useTour — navegação', () => {
  it('next avança e prev volta', () => {
    const { start, next, prev, index } = make()
    start()
    next()
    expect(index.value).toBe(1)
    prev()
    expect(index.value).toBe(0)
  })

  it('prev no primeiro passo não faz nada', () => {
    const { start, prev, index } = make()
    start()
    prev()
    expect(index.value).toBe(0)
  })

  it('isLast no último passo', () => {
    const { start, next, isLast, total } = make()
    start()
    for (let i = 0; i < total.value - 1; i++) next()
    expect(isLast.value).toBe(true)
  })

  it('next no último passo conclui o tutorial', () => {
    const { start, next, active, total } = make()
    scheduleTour(7)
    start()
    for (let i = 0; i < total.value; i++) next()
    expect(active.value).toBe(false)
    expect(isTourPending(7)).toBe(false)
  })

  it('next e prev com o tutorial fechado não fazem nada', () => {
    const { next, prev, index } = make()
    next()
    prev()
    expect(index.value).toBe(0)
  })
})

describe('useTour — finish (pular)', () => {
  it('fecha e marca como visto', () => {
    const { start, finish, active } = make()
    scheduleTour(7)
    start()
    finish()
    expect(active.value).toBe(false)
    expect(isTourPending(7)).toBe(false)
  })
})

describe('useTour — startIfPending', () => {
  it('abre quando está agendado', () => {
    scheduleTour(7)
    const { startIfPending, active } = make()
    startIfPending()
    expect(active.value).toBe(true)
  })

  it('não abre sem agendamento', () => {
    const { startIfPending, active } = make()
    startIfPending()
    expect(active.value).toBe(false)
  })

  it('não abre depois de concluído', () => {
    scheduleTour(7)
    const first = make()
    first.start()
    first.finish()
    const second = make()
    second.startIfPending()
    expect(second.active.value).toBe(false)
  })

  it('não abre para role sem roteiro, mesmo agendado', () => {
    scheduleTour(7)
    const { startIfPending, active } = make('trainer')
    startIfPending()
    expect(active.value).toBe(false)
    expect(isTourPending(7)).toBe(true)
  })

  it('sem usuário não abre', () => {
    const { startIfPending, active } = make('student', null)
    startIfPending()
    expect(active.value).toBe(false)
  })
})
