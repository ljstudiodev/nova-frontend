import {
  createFrameExtractor,
  fetchImageFile,
  formatTime,
  frameTimes,
  FRAME_COUNT,
} from '@/lib/videoFrames'

describe('videoFrames — formatTime', () => {
  it.each([
    [0, '0:00'],
    [5, '0:05'],
    [65, '1:05'],
    [600, '10:00'],
    [3661, '1:01:01'],
    [-3, '0:00'],
    [NaN, '0:00'],
    [59.9, '0:59'],
  ])('%s s → %s', (input, expected) => {
    expect(formatTime(input)).toBe(expected)
  })
})

describe('videoFrames — frameTimes', () => {
  it('espalha os instantes pelo vídeo, sem o primeiro nem o último segundo', () => {
    const times = frameTimes(80, 8)
    expect(times).toHaveLength(8)
    expect(times[0]).toBe(5)
    expect(times[7]).toBe(75)
    expect(times.every((t) => t > 0 && t < 80)).toBe(true)
  })

  it('usa FRAME_COUNT por padrão', () => {
    expect(frameTimes(100)).toHaveLength(FRAME_COUNT)
  })

  it.each([[0], [-1], [NaN], [Infinity]])('duração inválida (%s) não gera instantes', (d) => {
    expect(frameTimes(d)).toEqual([])
  })

  it('quantidade menor que 1 não gera instantes', () => {
    expect(frameTimes(60, 0)).toEqual([])
  })
})

describe('videoFrames — fetchImageFile', () => {
  const stubFetch = (response) => vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response))
  afterEach(() => vi.unstubAllGlobals())

  it('devolve um File com a extensão do tipo da imagem', async () => {
    stubFetch({ ok: true, blob: async () => new Blob(['x'], { type: 'image/png' }) })
    const file = await fetchImageFile('https://cdn/capa', 'capa-do-curso')
    expect(file).toBeInstanceOf(File)
    expect(file.name).toBe('capa-do-curso.png')
    expect(file.type).toBe('image/png')
  })

  it('svg vira .svg', async () => {
    stubFetch({ ok: true, blob: async () => new Blob(['<svg/>'], { type: 'image/svg+xml' }) })
    expect((await fetchImageFile('u', 'capa')).name).toBe('capa.svg')
  })

  it('resposta com erro HTTP falha', async () => {
    stubFetch({ ok: false, status: 403 })
    await expect(fetchImageFile('u')).rejects.toThrow('http-403')
  })

  it('o que não é imagem falha', async () => {
    stubFetch({ ok: true, blob: async () => new Blob(['x'], { type: 'text/html' }) })
    await expect(fetchImageFile('u')).rejects.toThrow('not-an-image')
  })

  it('bloqueio de CORS (fetch rejeita) propaga o erro', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    await expect(fetchImageFile('u')).rejects.toThrow('Failed to fetch')
  })
})

// ── createFrameExtractor com <video> e <canvas> falsos ────────────────────────
function makeFakeVideo({ duration = 80, failMetadata = false } = {}) {
  const listeners = {}
  const video = {
    duration,
    videoWidth: 1920,
    videoHeight: 1080,
    muted: false,
    playsInline: false,
    preload: '',
    crossOrigin: '',
    _time: 0,
    addEventListener: (name, fn) => ((listeners[name] ??= []).push(fn)),
    removeEventListener: (name, fn) => {
      listeners[name] = (listeners[name] ?? []).filter((l) => l !== fn)
    },
    emit: (name) => [...(listeners[name] ?? [])].forEach((fn) => fn()),
    removeAttribute: vi.fn(),
    load: vi.fn(),
    set src(value) {
      this._src = value
      queueMicrotask(() => video.emit(failMetadata ? 'error' : 'loadedmetadata'))
    },
    get src() {
      return this._src
    },
    set currentTime(value) {
      this._time = value
      queueMicrotask(() => video.emit('seeked'))
    },
    get currentTime() {
      return this._time
    },
  }
  return video
}

function makeFakeCanvas({ blob = new Blob(['jpg'], { type: 'image/jpeg' }) } = {}) {
  const ctx = { drawImage: vi.fn() }
  return {
    width: 0,
    height: 0,
    getContext: () => ctx,
    toDataURL: vi.fn(() => 'data:image/jpeg;base64,AAA'),
    toBlob: vi.fn((cb) => cb(blob)),
    _ctx: ctx,
  }
}

describe('videoFrames — createFrameExtractor', () => {
  let video
  let canvases

  const stubDom = (videoOptions, canvasOptions) => {
    video = makeFakeVideo(videoOptions)
    canvases = []
    vi.spyOn(document, 'createElement').mockImplementation((tag) => {
      if (tag === 'video') return video
      if (tag === 'canvas') {
        const canvas = makeFakeCanvas(canvasOptions)
        canvases.push(canvas)
        return canvas
      }
      return Object.getPrototypeOf(document).createElement.call(document, tag)
    })
  }

  afterEach(() => vi.restoreAllMocks())

  it('configura o vídeo para leitura de pixels (CORS anônimo, sem som) e informa a duração', async () => {
    stubDom()
    const extractor = await createFrameExtractor('https://blob/video.mp4?sas')
    expect(video.crossOrigin).toBe('anonymous')
    expect(video.muted).toBe(true)
    expect(video.src).toBe('https://blob/video.mp4?sas')
    expect(extractor.duration).toBe(80)
  })

  it('gera a amostra de frames com o instante de cada um', async () => {
    stubDom()
    const extractor = await createFrameExtractor('u')
    const frames = await extractor.frames(4)
    expect(frames).toHaveLength(4)
    expect(frames.map((f) => f.time)).toEqual([10, 30, 50, 70])
    expect(frames[0].dataUrl).toMatch(/^data:image\/jpeg/)
  })

  it('o frame de prévia é pequeno (320 px) e mantém a proporção 16:9', async () => {
    stubDom()
    const extractor = await createFrameExtractor('u')
    await extractor.frames(1)
    expect(canvases[0].width).toBe(320)
    expect(canvases[0].height).toBe(180)
  })

  it('captura o frame escolhido em alta resolução (1280 px) como JPEG', async () => {
    stubDom()
    const extractor = await createFrameExtractor('u')
    const file = await extractor.captureFile(42)
    expect(video.currentTime).toBe(42)
    expect(canvases.at(-1).width).toBe(1280)
    expect(file).toBeInstanceOf(File)
    expect(file.type).toBe('image/jpeg')
    expect(file.name).toBe('frame-da-aula.jpg')
  })

  it('vídeo menor que 1280 px não é ampliado', async () => {
    stubDom()
    video.videoWidth = 640
    video.videoHeight = 360
    const extractor = await createFrameExtractor('u')
    await extractor.captureFile(5)
    expect(canvases.at(-1).width).toBe(640)
  })

  it('canvas bloqueado (CORS) falha ao gerar a prévia', async () => {
    stubDom()
    const extractor = await createFrameExtractor('u')
    const original = document.createElement
    document.createElement.mockImplementation((tag) => {
      if (tag === 'canvas') {
        const canvas = makeFakeCanvas()
        canvas.toDataURL = () => {
          throw new DOMException('tainted', 'SecurityError')
        }
        return canvas
      }
      return original.call(document, tag)
    })
    await expect(extractor.frames(2)).rejects.toThrow()
  })

  it('toBlob sem resultado falha na captura', async () => {
    stubDom({}, { blob: null })
    const extractor = await createFrameExtractor('u')
    await expect(extractor.captureFile(5)).rejects.toThrow('empty-blob')
  })

  it('erro ao carregar o vídeo rejeita', async () => {
    stubDom({ failMetadata: true })
    await expect(createFrameExtractor('u')).rejects.toThrow('media-error')
  })

  it('duração inválida rejeita', async () => {
    stubDom({ duration: NaN })
    await expect(createFrameExtractor('u')).rejects.toThrow('invalid-duration')
  })

  it('dispose solta o vídeo', async () => {
    stubDom()
    const extractor = await createFrameExtractor('u')
    extractor.dispose()
    expect(video.removeAttribute).toHaveBeenCalledWith('src')
    expect(video.load).toHaveBeenCalled()
  })
})
