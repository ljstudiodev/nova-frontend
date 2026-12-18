import { describe, it, expect } from 'vitest'
import { getFieldErrors } from '@/lib/apiFieldErrors'

const err = (data) => ({ response: { data } })

describe('getFieldErrors', () => {
  it('lê o formato padrão { errors: { campo: [msgs] } }', () => {
    expect(getFieldErrors(err({ errors: { name: ['Nome já usado', 'outra'] } }))).toEqual({ name: 'Nome já usado' })
  })

  it('lê o formato do backend { data: { error: { campo: [msgs] } } }', () => {
    expect(
      getFieldErrors(err({ data: { error: { name: ['Taken'], created_by: ['Taken too'] } } })),
    ).toEqual({ name: 'Taken', created_by: 'Taken too' })
  })

  it('aceita mensagem como texto simples', () => {
    expect(getFieldErrors(err({ errors: { name: 'Obrigatório' } }))).toEqual({ name: 'Obrigatório' })
  })

  it('o formato padrão tem prioridade sobre o do backend', () => {
    expect(getFieldErrors(err({ errors: { a: ['1'] }, data: { error: { b: ['2'] } } }))).toEqual({ a: '1' })
  })

  it('ignora campos sem mensagem', () => {
    expect(getFieldErrors(err({ errors: { a: [], b: [''], c: ['ok'] } }))).toEqual({ c: 'ok' })
  })

  it('erro sem corpo, de rede ou fora do formato devolve vazio', () => {
    expect(getFieldErrors(undefined)).toEqual({})
    expect(getFieldErrors(new Error('rede'))).toEqual({})
    expect(getFieldErrors(err({ message: 'x' }))).toEqual({})
    expect(getFieldErrors(err({ errors: ['lista'] }))).toEqual({})
    expect(getFieldErrors(err({ errors: 'texto' }))).toEqual({})
  })
})
