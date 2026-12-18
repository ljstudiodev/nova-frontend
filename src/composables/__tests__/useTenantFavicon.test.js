import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { reactive, effectScope } from 'vue'
import { flushPromises } from '@vue/test-utils'

const tenantStore = reactive({ tenantIcon: null, tenantId: 1 })
vi.mock('@/stores/tenant.store', () => ({ useTenantStore: () => tenantStore }))
vi.mock('@/services/azureBlob.service', () => ({
  default: { requestReadSasToken: vi.fn() },
}))

import azureBlobService from '@/services/azureBlob.service'
import { useTenantFavicon } from '@/composables/useTenantFavicon'

const SUBJECT = '/blobServices/default/containers/nova/blobs/tenants/1/icon_2026-01-01-10-00-00.png'
const flush = () => flushPromises()
const favicon = () => document.querySelector('link[rel="icon"]')

let scope
const run = () => {
  scope = effectScope()
  scope.run(() => useTenantFavicon())
}

beforeEach(() => {
  vi.clearAllMocks()
  favicon()?.remove()
  tenantStore.tenantIcon = null
  tenantStore.tenantId = 1
  localStorage.setItem('auth_token', 'token')
  azureBlobService.requestReadSasToken.mockResolvedValue({
    responseUrl: 'https://acc.blob.core.windows.net/nova/tenants/1/icon.png?sig=x',
    expiresAt: '2999-01-01T00:00:00Z',
  })
})
afterEach(() => {
  scope?.stop()
  localStorage.removeItem('auth_token')
})

describe('useTenantFavicon', () => {
  it('ícone gravado pelo webhook: aplica a URL de leitura como favicon (criando o <link>)', async () => {
    tenantStore.tenantIcon = SUBJECT
    run()
    await flush()

    expect(azureBlobService.requestReadSasToken).toHaveBeenCalledWith({
      origin: 'tenants',
      origin_id: 1,
      input_alias: 'icon',
    })
    expect(favicon().href).toContain('tenants/1/icon.png?sig=x')
  })

  it('reaproveita o <link rel="icon"> que já existe', async () => {
    const existing = document.createElement('link')
    existing.rel = 'icon'
    existing.href = 'https://old.example.com/old.png'
    document.head.appendChild(existing)

    tenantStore.tenantIcon = SUBJECT
    run()
    await flush()

    expect(document.querySelectorAll('link[rel="icon"]')).toHaveLength(1)
    expect(existing.href).toContain('tenants/1/icon.png?sig=x')
  })

  it('ícone que já é URL: não mexe (quem aplica é o tenant.store)', async () => {
    tenantStore.tenantIcon = 'https://cdn.example.com/icon.png'
    run()
    await flush()

    expect(azureBlobService.requestReadSasToken).not.toHaveBeenCalled()
    expect(favicon()).toBeNull()
  })

  it('sem ícone: não faz nada', async () => {
    run()
    await flush()
    expect(azureBlobService.requestReadSasToken).not.toHaveBeenCalled()
    expect(favicon()).toBeNull()
  })

  it('aplica o favicon quando o tenant carrega depois', async () => {
    run()
    tenantStore.tenantIcon = SUBJECT
    await flush()
    await flush()
    expect(favicon().href).toContain('tenants/1/icon.png?sig=x')
  })

  it('sem usuário logado: não pede a URL e não troca o favicon', async () => {
    localStorage.removeItem('auth_token')
    tenantStore.tenantIcon = SUBJECT
    run()
    await flush()
    expect(azureBlobService.requestReadSasToken).not.toHaveBeenCalled()
    expect(favicon()).toBeNull()
  })
})
