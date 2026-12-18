import { describe, it, expect } from 'vitest'
import {
  SIGNATURE_MAX_BYTES,
  canHaveSignature,
  validateSignatureFile,
  readFileAsDataUri,
} from '@/lib/signatureImage'

const fileOf = (type, size = 10) => new File([new Uint8Array(size)], 'assinatura', { type })

describe('canHaveSignature', () => {
  it('libera Trainer, Manager, Director, Admin e Developer, sem diferenciar maiúsculas', () => {
    for (const role of ['trainer', 'Manager', 'DIRECTOR', 'admin', 'Developer']) {
      expect(canHaveSignature(role)).toBe(true)
    }
  })

  it('Student, papel desconhecido e ausente ficam de fora', () => {
    expect(canHaveSignature('student')).toBe(false)
    expect(canHaveSignature('')).toBe(false)
    expect(canHaveSignature(null)).toBe(false)
    expect(canHaveSignature(undefined)).toBe(false)
  })
})

describe('validateSignatureFile', () => {
  it('aceita PNG e JPG dentro do limite', () => {
    expect(validateSignatureFile(fileOf('image/png'))).toBeNull()
    expect(validateSignatureFile(fileOf('image/jpeg', SIGNATURE_MAX_BYTES))).toBeNull()
  })

  it('recusa outros formatos e ausência de arquivo', () => {
    expect(validateSignatureFile(fileOf('image/gif'))).toBe('signature.error_type')
    expect(validateSignatureFile(fileOf('application/pdf'))).toBe('signature.error_type')
    expect(validateSignatureFile(null)).toBe('signature.error_type')
  })

  it('recusa arquivo acima de 200 KB', () => {
    expect(validateSignatureFile(fileOf('image/png', SIGNATURE_MAX_BYTES + 1))).toBe('signature.error_size')
  })
})

describe('readFileAsDataUri', () => {
  it('devolve o arquivo como data URI base64', async () => {
    const result = await readFileAsDataUri(new File(['abc'], 'a.png', { type: 'image/png' }))
    expect(result).toBe('data:image/png;base64,YWJj')
  })

  it('rejeita quando a leitura falha', async () => {
    const original = globalThis.FileReader
    globalThis.FileReader = class {
      readAsDataURL() {
        this.error = new Error('boom')
        this.onerror()
      }
    }
    await expect(readFileAsDataUri(new File(['a'], 'a.png'))).rejects.toThrow('boom')

    globalThis.FileReader = class {
      readAsDataURL() {
        this.error = null
        this.onerror()
      }
    }
    await expect(readFileAsDataUri(new File(['a'], 'a.png'))).rejects.toThrow('read_failed')
    globalThis.FileReader = original
  })
})
