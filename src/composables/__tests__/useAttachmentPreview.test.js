import { describe, it, expect, vi } from 'vitest'
import { ref, nextTick } from 'vue'

vi.mock('@/services/azureBlob.service', () => ({
  default: { requestReadSasToken: vi.fn().mockRejectedValue(new Error('sem rede nos testes')) },
}))
import {
  useAttachmentPreview,
  getExtension,
  getAttachmentKind,
} from '@/composables/useAttachmentPreview'

describe('getExtension', () => {
  it('retorna a extensão em minúsculo', () => {
    expect(getExtension('Apostila.PDF')).toBe('pdf')
  })

  it('ignora query string (token SAS) e fragmento', () => {
    expect(getExtension('lessons/9/arquivo.pdf?sv=2024&sig=abc.def')).toBe('pdf')
    expect(getExtension('lessons/9/arquivo.png#page=2')).toBe('png')
  })

  it('usa só o último segmento do caminho', () => {
    expect(getExtension('lessons/v1.2/arquivo')).toBe('')
  })

  it('retorna vazio sem extensão, arquivo oculto ou valor nulo', () => {
    expect(getExtension('arquivo')).toBe('')
    expect(getExtension('.gitignore')).toBe('')
    expect(getExtension(null)).toBe('')
    expect(getExtension(undefined)).toBe('')
  })
})

describe('getAttachmentKind', () => {
  it('classifica pdf, imagens e demais', () => {
    expect(getAttachmentKind('pdf')).toBe('pdf')
    expect(getAttachmentKind('jpg')).toBe('image')
    expect(getAttachmentKind('webp')).toBe('image')
    expect(getAttachmentKind('zip')).toBe('other')
    expect(getAttachmentKind('')).toBe('other')
  })
})

describe('useAttachmentPreview — items', () => {
  it('lista vazia quando não há anexos (null, undefined ou [])', () => {
    expect(useAttachmentPreview(ref(null)).items.value).toEqual([])
    expect(useAttachmentPreview(ref(undefined)).items.value).toEqual([])
    expect(useAttachmentPreview([]).items.value).toEqual([])
  })

  it('normaliza name, url, extensão e tipo', () => {
    const { items } = useAttachmentPreview(
      ref([{ id: 1, name: 'Apostila.pdf', file_path: 'lessons/9/apostila.pdf' }]),
    )
    expect(items.value).toEqual([
      { key: 1, name: 'Apostila.pdf', url: 'lessons/9/apostila.pdf', extension: 'pdf', kind: 'pdf' },
    ])
  })

  it('deriva o nome do file_path quando name está vazio', () => {
    const { items } = useAttachmentPreview(
      ref([{ id: 2, name: '', file_path: 'lessons/9/foto.png?sig=1' }]),
    )
    expect(items.value[0].name).toBe('foto.png')
    expect(items.value[0].kind).toBe('image')
  })

  it('cai na extensão do file_path quando o name não tem extensão', () => {
    const { items } = useAttachmentPreview(
      ref([{ id: 3, name: 'Apostila', file_path: 'lessons/9/apostila.pdf' }]),
    )
    expect(items.value[0].extension).toBe('pdf')
  })

  it('gera key estável mesmo sem id (anexo ainda sem registro)', () => {
    const { items } = useAttachmentPreview(
      ref([{ id: null, name: 'a.zip', file_path: 'x/a.zip' }, { name: 'b.zip', file_path: 'x/b.zip' }]),
    )
    expect(items.value[0].key).not.toBe(items.value[1].key)
    expect(items.value[0].kind).toBe('other')
  })

  it('reage quando a lista de anexos muda', () => {
    const attachments = ref([])
    const { items } = useAttachmentPreview(attachments)
    expect(items.value).toHaveLength(0)
    attachments.value = [{ id: 1, name: 'a.pdf', file_path: 'a.pdf' }]
    expect(items.value).toHaveLength(1)
  })
})

describe('useAttachmentPreview — seleção', () => {
  const list = [
    { id: 1, name: 'a.pdf', file_path: 'a.pdf' },
    { id: 2, name: 'b.png', file_path: 'b.png' },
  ]

  it('seleciona o primeiro anexo por padrão', () => {
    const { selected } = useAttachmentPreview(ref(list))
    expect(selected.value.name).toBe('a.pdf')
  })

  it('select troca o anexo selecionado', () => {
    const { items, selected, select } = useAttachmentPreview(ref(list))
    select(items.value[1])
    expect(selected.value.name).toBe('b.png')
  })

  it('selected é null sem anexos', () => {
    expect(useAttachmentPreview(ref([])).selected.value).toBeNull()
  })

  it('volta pro primeiro quando o anexo selecionado deixa de existir', () => {
    const attachments = ref(list)
    const { items, selected, select } = useAttachmentPreview(attachments)
    select(items.value[1])
    attachments.value = [list[0]]
    expect(selected.value.name).toBe('a.pdf')
  })
})

// ─── URL de leitura (SAS) para o anexo selecionado ───────────────────────────

describe('useAttachmentPreview — anexos guardados pelo webhook (subject)', () => {
  const subject = '/blobServices/default/containers/nova/blobs/lessons/9/lesson_attachments/attachments_2026-10-07-10-00-001.pdf'
  const flush = async () => {
    await Promise.resolve()
    await nextTick()
    await Promise.resolve()
    await nextTick()
  }
  const reader = (impl) => ({ resolve: vi.fn(impl) })

  it('URL http(s) completa não precisa de SAS: selected.url é a própria URL', async () => {
    const blobReader = reader(async () => 'nao-deveria')
    const { selected, loading } = useAttachmentPreview(
      ref([{ id: 1, name: 'a.pdf', file_path: 'https://blob/a.pdf' }]),
      { blobReader },
    )
    await flush()
    expect(selected.value.url).toBe('https://blob/a.pdf')
    expect(loading.value).toBe(false)
    expect(blobReader.resolve).not.toHaveBeenCalled()
  })

  it('subject: pede o SAS de lesson_attachments/attachments e expõe a URL assinada', async () => {
    const blobReader = reader(async () => 'https://sas/a.pdf?sig=1')
    const { selected, loading, error } = useAttachmentPreview(
      ref([{ id: 12, name: 'a.pdf', file_path: subject }]),
      { blobReader },
    )
    expect(loading.value).toBe(true)
    expect(selected.value.url).toBe('')
    await flush()
    expect(blobReader.resolve).toHaveBeenCalledWith({
      stored: subject,
      origin: 'lesson_attachments',
      originId: 12,
      inputAlias: 'attachments',
    })
    expect(selected.value.url).toBe('https://sas/a.pdf?sig=1')
    expect(loading.value).toBe(false)
    expect(error.value).toBe(false)
  })

  it('erro ao pedir o SAS: error=true, url vazia e loading liberado', async () => {
    const blobReader = reader(async () => {
      throw new Error('403')
    })
    const { selected, loading, error } = useAttachmentPreview(
      ref([{ id: 12, name: 'a.pdf', file_path: subject }]),
      { blobReader },
    )
    await flush()
    expect(error.value).toBe(true)
    expect(selected.value.url).toBe('')
    expect(loading.value).toBe(false)
  })

  it('ao trocar o anexo selecionado, resolve o novo e não refaz o já resolvido', async () => {
    const blobReader = reader(async ({ originId }) => 'https://sas/' + originId + '?sig=1')
    const { selected, select, items } = useAttachmentPreview(
      ref([
        { id: 1, name: 'a.pdf', file_path: subject },
        { id: 2, name: 'b.pdf', file_path: subject.replace('attachments_', 'attachments_b') },
      ]),
      { blobReader },
    )
    await flush()
    expect(selected.value.url).toBe('https://sas/1?sig=1')

    select(items.value[1])
    await flush()
    expect(selected.value.url).toBe('https://sas/2?sig=1')

    select(items.value[0])
    await flush()
    expect(selected.value.url).toBe('https://sas/1?sig=1')
    expect(blobReader.resolve).toHaveBeenCalledTimes(2)
  })

  it('anexo sem id (ainda sem registro) é tratado sem quebrar', async () => {
    const blobReader = reader(async () => '')
    const { selected } = useAttachmentPreview(ref([{ name: 'x.zip', file_path: subject }]), { blobReader })
    await flush()
    expect(blobReader.resolve).toHaveBeenCalledWith(expect.objectContaining({ originId: undefined }))
    expect(selected.value.url).toBe('')
  })

  it('lista vazia: selected é null e nada é pedido', async () => {
    const blobReader = reader(async () => 'x')
    const { selected } = useAttachmentPreview(ref([]), { blobReader })
    await flush()
    expect(selected.value).toBeNull()
    expect(blobReader.resolve).not.toHaveBeenCalled()
  })
})
