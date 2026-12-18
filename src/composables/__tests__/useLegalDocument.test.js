import { describe, it, expect } from 'vitest'
import { ref } from 'vue'
import { useLegalDocument } from '@/composables/useLegalDocument'
import { legalContent, LEGAL_DOCS } from '@/content/legal'

const SECTION = { heading: '1. Aceitação', paragraphs: ['Texto'] }

const content = {
  pt: {
    terms: { updatedAt: '2026-10-01', sections: [SECTION] },
    privacy: { updatedAt: null, sections: [] },
  },
  en: {
    terms: { updatedAt: null, sections: [] },
    privacy: { updatedAt: '2026-10-02', sections: [{ heading: 'A', paragraphs: ['B'] }] },
  },
}

function make({ legalDoc = 'terms', locale = 'pt', src = content } = {}) {
  return useLegalDocument({
    route: { meta: { legalDoc } },
    locale: ref(locale),
    content: src,
  })
}

describe('useLegalDocument — documento da rota', () => {
  it('lê o documento de route.meta.legalDoc e expõe o outro', () => {
    const d = make({ legalDoc: 'terms' })
    expect(d.docKey.value).toBe('terms')
    expect(d.otherDocKey.value).toBe('privacy')
    expect(make({ legalDoc: 'privacy' }).otherDocKey.value).toBe('terms')
  })

  it('meta ausente ou inválida: sem documento e sem conteúdo', () => {
    for (const legalDoc of [null, 'cookies']) {
      const d = make({ legalDoc })
      expect(d.docKey.value).toBeNull()
      expect(d.otherDocKey.value).toBeNull()
      expect(d.sections.value).toEqual([])
      expect(d.updatedAt.value).toBeNull()
      expect(d.hasContent.value).toBe(false)
    }
  })

  it('rota sem meta', () => {
    const d = useLegalDocument({ route: {}, locale: ref('pt'), content })
    expect(d.docKey.value).toBeNull()
  })
})

describe('useLegalDocument — conteúdo e idioma', () => {
  it('usa o texto do idioma atual quando existe', () => {
    const d = make({ legalDoc: 'privacy', locale: 'en' })
    expect(d.hasContent.value).toBe(true)
    expect(d.sections.value).toEqual([{ heading: 'A', paragraphs: ['B'] }])
    expect(d.updatedAt.value).toBe('2026-10-02')
  })

  it('idioma sem texto cai no pt', () => {
    const d = make({ legalDoc: 'terms', locale: 'en' })
    expect(d.sections.value).toEqual([SECTION])
    expect(d.updatedAt.value).toBe('2026-10-01')
  })

  it('idioma desconhecido cai no pt', () => {
    expect(make({ legalDoc: 'terms', locale: 'fr' }).hasContent.value).toBe(true)
  })

  it('sem texto em nenhum idioma: hasContent=false e lista vazia', () => {
    const d = make({ legalDoc: 'privacy', locale: 'pt' })
    expect(d.hasContent.value).toBe(false)
    expect(d.sections.value).toEqual([])
  })

  it('reage à troca de idioma', () => {
    const locale = ref('pt')
    const d = useLegalDocument({ route: { meta: { legalDoc: 'privacy' } }, locale, content })
    expect(d.hasContent.value).toBe(false)
    locale.value = 'en'
    expect(d.hasContent.value).toBe(true)
  })

  it('documento ausente no conteúdo do idioma e do fallback', () => {
    const d = make({ legalDoc: 'terms', locale: 'pt', src: { pt: {} } })
    expect(d.sections.value).toEqual([])
    expect(d.hasContent.value).toBe(false)
  })
})

describe('legalContent — formato do arquivo de conteúdo', () => {
  it('tem todos os documentos para pt, en e es', () => {
    for (const loc of ['pt', 'en', 'es']) {
      for (const key of LEGAL_DOCS) {
        expect(Array.isArray(legalContent[loc][key].sections)).toBe(true)
      }
    }
  })

  it('seções preenchidas têm heading e parágrafos em texto', () => {
    for (const loc of Object.keys(legalContent)) {
      for (const key of LEGAL_DOCS) {
        for (const s of legalContent[loc][key].sections) {
          expect(typeof s.heading).toBe('string')
          expect(s.paragraphs.every((p) => typeof p === 'string')).toBe(true)
        }
      }
    }
  })
})
