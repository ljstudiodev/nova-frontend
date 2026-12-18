import { describe, it, expect } from 'vitest'
import { aliasMediaFields } from '@/lib/apiAdapters'

describe('aliasMediaFields', () => {
  it('cria logo a partir de logo_path e icon a partir de icon_path', () => {
    const result = aliasMediaFields({
      id: 1,
      logo_path: 'https://acc.blob.core.windows.net/nova-public/entities/1/logo.png',
      icon_path: 'https://acc.blob.core.windows.net/nova-public/tenants/1/icon.png',
    })
    expect(result.logo).toBe('https://acc.blob.core.windows.net/nova-public/entities/1/logo.png')
    expect(result.icon).toBe('https://acc.blob.core.windows.net/nova-public/tenants/1/icon.png')
    expect(result.logo_path).toBe(result.logo)
    expect(result.icon_path).toBe(result.icon)
  })

  it('imagem fora do container público (null) vira logo null', () => {
    expect(aliasMediaFields({ logo_path: null }).logo).toBeNull()
  })

  it('mantém logo e icon que a API já mande', () => {
    const result = aliasMediaFields({ logo: 'direto.png', logo_path: 'outro.png', icon: 'i.png', icon_path: 'x.png' })
    expect(result.logo).toBe('direto.png')
    expect(result.icon).toBe('i.png')
  })

  it('não inventa campos quando não há *_path', () => {
    const result = aliasMediaFields({ id: 1, name: 'Sem imagem' })
    expect(result).toEqual({ id: 1, name: 'Sem imagem' })
    expect('logo' in result).toBe(false)
  })

  it('percorre listas, páginas e objetos aninhados', () => {
    const result = aliasMediaFields({
      data: [
        { id: 1, training: { entity: { id: 9, logo_path: 'a.png' } } },
        { id: 2, tenant: { logo_path: 'b.png', icon_path: 'c.png' } },
      ],
      meta: { current_page: 1 },
    })
    expect(result.data[0].training.entity.logo).toBe('a.png')
    expect(result.data[1].tenant.logo).toBe('b.png')
    expect(result.data[1].tenant.icon).toBe('c.png')
    expect(result.meta).toEqual({ current_page: 1 })
  })

  it('aceita lista na raiz', () => {
    expect(aliasMediaFields([{ logo_path: 'a.png' }])[0].logo).toBe('a.png')
  })

  it('não altera o objeto original', () => {
    const original = { logo_path: 'a.png', nested: { icon_path: 'b.png' } }
    aliasMediaFields(original)
    expect(original).toEqual({ logo_path: 'a.png', nested: { icon_path: 'b.png' } })
  })

  it('valores que não são JSON passam intactos', () => {
    const blob = new Blob(['x'])
    const form = new FormData()
    expect(aliasMediaFields(blob)).toBe(blob)
    expect(aliasMediaFields(form)).toBe(form)
    expect(aliasMediaFields('texto')).toBe('texto')
    expect(aliasMediaFields(null)).toBeNull()
    expect(aliasMediaFields(undefined)).toBeUndefined()
    expect(aliasMediaFields(42)).toBe(42)
  })

  it('campos de outras mídias seguem como estão', () => {
    const result = aliasMediaFields({ thumbnail_path: 't.png', media_path: 'm.png', video_path: 'v.mp4' })
    expect(result).toEqual({ thumbnail_path: 't.png', media_path: 'm.png', video_path: 'v.mp4' })
  })
})
