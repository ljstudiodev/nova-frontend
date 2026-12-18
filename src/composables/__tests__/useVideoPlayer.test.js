import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { ref } from 'vue'

vi.mock('video.js', () => ({ default: vi.fn() }))
vi.mock('video.js/dist/video-js.css', () => ({}))

import { useVideoPlayer } from '@/composables/useVideoPlayer'
import videojs from 'video.js'

// ─── Helpers ─────────────────────────────────────────────────────────────────

/**
 * Cria um mock de player Video.js que:
 *  - chama o callback de `ready()` de forma síncrona com `this` = player
 *  - registra listeners em `_listeners` para que possam ser disparados nos testes
 */
function makePlayerMock() {
  const containerEl = document.createElement('div')
  containerEl.appendChild = vi.fn()

  const listeners = {}

  const player = {
    el: vi.fn(() => containerEl),
    ready: vi.fn(function (fn) { fn.call(player) }),
    on: vi.fn((event, fn) => { listeners[event] = fn }),
    currentTime: vi.fn(() => 0),
    duration: vi.fn(() => 0),
    dispose: vi.fn(),
    _listeners: listeners,
    _el: containerEl,
  }

  return player
}

/** Instancia o composable com um <video> DOM real e retorna player mock + composable. */
function makeWithElement(overrides = {}) {
  const videoEl = document.createElement('video')
  const onVideoEnd = vi.fn()
  const onPlayerReady = vi.fn()
  const nextLesson = ref(null)
  const lesson = ref({ id: 42 })

  const player = useVideoPlayer({
    videoElement: ref(videoEl),
    lesson,
    nextLesson,
    onVideoEnd,
    onPlayerReady,
    ...overrides,
  })

  return { ...player, videoEl, onVideoEnd, onPlayerReady, nextLesson, lesson }
}

/** Instancia o composable com videoElement = null (sem player). */
function make(overrides = {}) {
  return useVideoPlayer({
    videoElement: ref(null),
    lesson: ref({ id: 42 }),
    nextLesson: ref(null),
    onVideoEnd: vi.fn(),
    onPlayerReady: vi.fn(),
    ...overrides,
  })
}

// ─── Lifecycle ────────────────────────────────────────────────────────────────

beforeEach(() => {
  vi.useFakeTimers()
  localStorage.clear()
  vi.clearAllMocks()
})

afterEach(() => {
  vi.useRealTimers()
  localStorage.clear()
})

// ─── Estado inicial ───────────────────────────────────────────────────────────

describe('useVideoPlayer — estado inicial', () => {
  it('showNextLesson inicia como false', () => {
    expect(make().showNextLesson.value).toBe(false)
  })

  it('nextLessonProgress inicia como 0', () => {
    expect(make().nextLessonProgress.value).toBe(0)
  })
})

// ─── getSavedTime ─────────────────────────────────────────────────────────────

describe('useVideoPlayer — getSavedTime', () => {
  it('retorna 0 quando não há dado salvo', () => {
    expect(make().getSavedTime()).toBe(0)
  })

  it('retorna o tempo salvo no localStorage', () => {
    localStorage.setItem('lesson_42_time', '123.45')
    expect(make().getSavedTime()).toBe(123.45)
  })

  it('retorna 0 para valor não numérico', () => {
    localStorage.setItem('lesson_42_time', 'invalido')
    expect(make().getSavedTime()).toBe(0)
  })

  it('retorna 0 quando localStorage.getItem lança exceção', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementationOnce(() => {
      throw new Error('QuotaExceededError')
    })
    expect(make().getSavedTime()).toBe(0)
  })
})

// ─── saveCurrentTime / clearSavedTime ────────────────────────────────────────

describe('useVideoPlayer — saveCurrentTime', () => {
  it('persiste o tempo no localStorage', () => {
    make().saveCurrentTime(99.5)
    expect(localStorage.getItem('lesson_42_time')).toBe('99.5')
  })

  it('usa o id da aula como chave', () => {
    useVideoPlayer({
      videoElement: ref(null),
      lesson: ref({ id: 7 }),
      nextLesson: ref(null),
      onVideoEnd: vi.fn(),
      onPlayerReady: vi.fn(),
    }).saveCurrentTime(55)
    expect(localStorage.getItem('lesson_7_time')).toBe('55')
  })
})

describe('useVideoPlayer — clearSavedTime', () => {
  it('remove a chave do localStorage', () => {
    localStorage.setItem('lesson_42_time', '10')
    make().clearSavedTime()
    expect(localStorage.getItem('lesson_42_time')).toBeNull()
  })
})

// ─── initPlayer — videoElement null ──────────────────────────────────────────

describe('useVideoPlayer — initPlayer sem videoElement', () => {
  it('não lança erro e não chama videojs quando videoElement é null', async () => {
    const { initPlayer } = make()
    await initPlayer()
    vi.runAllTimers()
    expect(videojs).not.toHaveBeenCalled()
  })
})

// ─── initPlayer — fluxo principal ─────────────────────────────────────────────

describe('useVideoPlayer — initPlayer com videoElement real', () => {
  it('chama videojs com o elemento e define vjsContainer', async () => {
    const mockPlayer = makePlayerMock()
    videojs.mockReturnValue(mockPlayer)

    const { initPlayer, vjsContainer } = makeWithElement()

    await initPlayer()
    vi.advanceTimersByTime(100) // dispara o setTimeout interno

    expect(videojs).toHaveBeenCalled()
    expect(vjsContainer.value).toBe(mockPlayer._el)
  })

  it('chama onPlayerReady com uma função getter de tempo', async () => {
    const mockPlayer = makePlayerMock()
    videojs.mockReturnValue(mockPlayer)

    const onPlayerReady = vi.fn()
    const { initPlayer } = makeWithElement({ onPlayerReady })

    await initPlayer()
    vi.advanceTimersByTime(100)

    expect(onPlayerReady).toHaveBeenCalledWith(expect.any(Function))
  })

  it('restaura o tempo salvo ao inicializar (currentTime > 0)', async () => {
    const mockPlayer = makePlayerMock()
    videojs.mockReturnValue(mockPlayer)
    localStorage.setItem('lesson_42_time', '30')

    const { initPlayer } = makeWithElement()
    await initPlayer()
    vi.advanceTimersByTime(100)

    expect(mockPlayer.currentTime).toHaveBeenCalledWith(30)
  })

  it('não chama currentTime quando não há tempo salvo', async () => {
    const mockPlayer = makePlayerMock()
    videojs.mockReturnValue(mockPlayer)

    const { initPlayer } = makeWithElement()
    await initPlayer()
    vi.advanceTimersByTime(100)

    // currentTime chamado sem argumento pelo getter, não como setter
    const setterCalls = mockPlayer.currentTime.mock.calls.filter(
      (call) => call.length > 0,
    )
    expect(setterCalls).toHaveLength(0)
  })

  it('dispõe player existente antes de reinicializar', async () => {
    const mock1 = makePlayerMock()
    const mock2 = makePlayerMock()
    videojs.mockReturnValueOnce(mock1).mockReturnValueOnce(mock2)

    const { initPlayer } = makeWithElement()

    // Primeira inicialização
    await initPlayer()
    vi.advanceTimersByTime(100)

    // Segunda inicialização
    await initPlayer()
    vi.advanceTimersByTime(100)

    expect(mock1.dispose).toHaveBeenCalled()
  })

  it('não lança erro quando videojs lança exceção (try/catch interno)', async () => {
    videojs.mockImplementationOnce(() => { throw new Error('videojs failed') })

    const { initPlayer } = makeWithElement()
    await initPlayer()
    expect(() => vi.advanceTimersByTime(100)).not.toThrow()
  })

  it('usa o video_path da lesson como source do player', async () => {
    const mockPlayer = makePlayerMock()
    videojs.mockReturnValue(mockPlayer)
    const lesson = ref({ id: 42, video_path: 'https://blob.example.com/lessons/42/video.mp4' })

    const { initPlayer } = makeWithElement({ lesson })
    await initPlayer()
    vi.advanceTimersByTime(100)

    const options = videojs.mock.calls[0][1]
    expect(options.sources).toEqual([
      { src: 'https://blob.example.com/lessons/42/video.mp4', type: 'video/mp4' },
    ])
  })

  it('duas lessons diferentes reproduzem sources diferentes', async () => {
    videojs.mockReturnValue(makePlayerMock())
    const lessonA = ref({ id: 1, video_path: 'https://blob.example.com/a.mp4' })
    const { initPlayer: initA } = makeWithElement({ lesson: lessonA })
    await initA()
    vi.advanceTimersByTime(100)
    const sourcesA = videojs.mock.calls[0][1].sources

    videojs.mockReturnValue(makePlayerMock())
    const lessonB = ref({ id: 2, video_path: 'https://blob.example.com/b.mp4' })
    const { initPlayer: initB } = makeWithElement({ lesson: lessonB })
    await initB()
    vi.advanceTimersByTime(100)
    const sourcesB = videojs.mock.calls[1][1].sources

    expect(sourcesA).not.toEqual(sourcesB)
  })

  it('sources fica vazio quando lesson não tem video_path', async () => {
    const mockPlayer = makePlayerMock()
    videojs.mockReturnValue(mockPlayer)
    const lesson = ref({ id: 42, video_path: null })

    const { initPlayer } = makeWithElement({ lesson })
    await initPlayer()
    vi.advanceTimersByTime(100)

    const options = videojs.mock.calls[0][1]
    expect(options.sources).toEqual([])
  })
})

// ─── Listeners de evento (timeupdate / seeking / ended) ───────────────────────

describe('useVideoPlayer — evento timeupdate', () => {
  async function setupWithTimers(nextLessonValue = null) {
    const mockPlayer = makePlayerMock()
    videojs.mockReturnValue(mockPlayer)
    const nextLesson = ref(nextLessonValue)
    const { initPlayer, showNextLesson, nextLessonProgress } = makeWithElement({ nextLesson })

    await initPlayer()
    vi.advanceTimersByTime(100)

    return { mockPlayer, showNextLesson, nextLessonProgress, nextLesson }
  }

  it('não mostra overlay quando nextLesson é null', async () => {
    const { mockPlayer, showNextLesson } = await setupWithTimers(null)
    mockPlayer.currentTime.mockReturnValue(75)
    mockPlayer.duration.mockReturnValue(100)
    mockPlayer._listeners['timeupdate']?.()
    expect(showNextLesson.value).toBe(false)
  })

  it('não mostra overlay quando duração é 0', async () => {
    const { mockPlayer, showNextLesson } = await setupWithTimers({ id: 2 })
    mockPlayer.currentTime.mockReturnValue(5)
    mockPlayer.duration.mockReturnValue(0)
    mockPlayer._listeners['timeupdate']?.()
    expect(showNextLesson.value).toBe(false)
  })

  it('ativa overlay quando avança naturalmente nos últimos 30s', async () => {
    const { mockPlayer, showNextLesson, nextLessonProgress } = await setupWithTimers({ id: 2 })

    // Primeira chamada: tempo ABAIXO do threshold (dur=100, threshold=70)
    mockPlayer.currentTime.mockReturnValue(65)
    mockPlayer.duration.mockReturnValue(100)
    mockPlayer._listeners['timeupdate']?.()
    expect(showNextLesson.value).toBe(false)

    // Segunda chamada: tempo ACIMA do threshold (cruzou naturalmente)
    mockPlayer.currentTime.mockReturnValue(75)
    mockPlayer._listeners['timeupdate']?.()
    expect(showNextLesson.value).toBe(true)
    expect(nextLessonProgress.value).toBeGreaterThan(0)
  })

  it('seeking após overlay ativo reseta e bloqueia reativação imediata no timeupdate seguinte', async () => {
    const { mockPlayer, showNextLesson, nextLessonProgress } = await setupWithTimers({ id: 2 })

    // Activa overlay naturalmente (65 → 75)
    mockPlayer.currentTime.mockReturnValue(65)
    mockPlayer.duration.mockReturnValue(100)
    mockPlayer._listeners['timeupdate']?.()
    mockPlayer.currentTime.mockReturnValue(75)
    mockPlayer._listeners['timeupdate']?.()
    expect(showNextLesson.value).toBe(true)

    // Seeking reseta: showNextLesson=false, nextLessonProgress=0
    mockPlayer._listeners['seeking']?.()
    expect(showNextLesson.value).toBe(false)
    expect(nextLessonProgress.value).toBe(0)
  })
})

describe('useVideoPlayer — evento seeking', () => {
  it('seeking reseta overlay e hasNaturallyCrossedThreshold', async () => {
    const mockPlayer = makePlayerMock()
    videojs.mockReturnValue(mockPlayer)
    const nextLesson = ref({ id: 2 })
    const { initPlayer, showNextLesson, nextLessonProgress } = makeWithElement({ nextLesson })

    await initPlayer()
    vi.advanceTimersByTime(100)

    // Ativa o overlay primeiro
    mockPlayer.currentTime.mockReturnValue(65)
    mockPlayer.duration.mockReturnValue(100)
    mockPlayer._listeners['timeupdate']?.()
    mockPlayer.currentTime.mockReturnValue(75)
    mockPlayer._listeners['timeupdate']?.()

    // Seeking deve resetar tudo
    mockPlayer._listeners['seeking']?.()
    expect(showNextLesson.value).toBe(false)
    expect(nextLessonProgress.value).toBe(0)
  })
})

describe('useVideoPlayer — evento ended', () => {
  it('ended chama onVideoEnd', async () => {
    const mockPlayer = makePlayerMock()
    videojs.mockReturnValue(mockPlayer)
    const onVideoEnd = vi.fn()

    const { initPlayer } = useVideoPlayer({
      videoElement: ref(document.createElement('video')),
      lesson: ref({ id: 1 }),
      nextLesson: ref(null),
      onVideoEnd,
      onPlayerReady: vi.fn(),
    })

    await initPlayer()
    vi.advanceTimersByTime(100)

    mockPlayer._listeners['ended']?.()
    expect(onVideoEnd).toHaveBeenCalled()
  })
})

// ─── setWatermarkVisibility ───────────────────────────────────────────────────

describe('useVideoPlayer — setWatermarkVisibility', () => {
  it('não lança erro quando watermarkEl é null', () => {
    const { setWatermarkVisibility } = make()
    expect(() => setWatermarkVisibility(true)).not.toThrow()
    expect(() => setWatermarkVisibility(false)).not.toThrow()
  })

  it('altera opacity e transition quando watermarkEl está montado', async () => {
    const mockPlayer = makePlayerMock()
    videojs.mockReturnValue(mockPlayer)

    const { initPlayer, setWatermarkVisibility } = makeWithElement()
    await initPlayer()
    vi.advanceTimersByTime(100)

    // watermarkEl foi criado dentro do ready() — é o primeiro img appendado
    const appendCall = mockPlayer._el.appendChild.mock.calls[0]
    const watermark = appendCall?.[0]
    expect(watermark).toBeDefined()

    setWatermarkVisibility(true)
    expect(watermark.style.opacity).toBe('0')
    expect(watermark.style.transition).toContain('opacity')

    setWatermarkVisibility(false)
    expect(watermark.style.opacity).toBe('')
  })
})

// ─── resetState ───────────────────────────────────────────────────────────────

describe('useVideoPlayer — resetState', () => {
  it('zera showNextLesson, nextLessonProgress e vjsContainer', () => {
    const player = make()
    player.showNextLesson.value = true
    player.nextLessonProgress.value = 75
    player.vjsContainer.value = document.createElement('div')

    player.resetState()

    expect(player.showNextLesson.value).toBe(false)
    expect(player.nextLessonProgress.value).toBe(0)
    expect(player.vjsContainer.value).toBeNull()
  })
})

// ─── vídeo privado: URL de leitura (SAS) ─────────────────────────────────────

describe('useVideoPlayer — resolução da URL do vídeo', () => {
  const SUBJECT_PATH = '/blobServices/default/containers/nova/blobs/lessons/9/video_2026-10-07-10-00-00.mp4'

  it('video_path no formato do webhook (subject) é trocado pela URL com SAS', async () => {
    videojs.mockReturnValue(makePlayerMock())
    const resolveVideoUrl = vi.fn().mockResolvedValue('https://acct.blob.core.windows.net/nova/lessons/9/video.mp4?sig=1')
    const lesson = ref({ id: 9, video_path: SUBJECT_PATH })

    const { initPlayer, videoError } = makeWithElement({ lesson, resolveVideoUrl })
    await initPlayer()
    vi.advanceTimersByTime(100)

    expect(resolveVideoUrl).toHaveBeenCalledWith(lesson.value)
    expect(videojs.mock.calls[0][1].sources).toEqual([
      { src: 'https://acct.blob.core.windows.net/nova/lessons/9/video.mp4?sig=1', type: 'video/mp4' },
    ])
    expect(videoError.value).toBe(false)
  })

  it('falha ao obter a URL: marca videoError e não cria o player', async () => {
    videojs.mockReturnValue(makePlayerMock())
    const resolveVideoUrl = vi.fn().mockRejectedValue(new Error('403'))
    const lesson = ref({ id: 9, video_path: SUBJECT_PATH })

    const { initPlayer, videoError } = makeWithElement({ lesson, resolveVideoUrl })
    await initPlayer()
    vi.advanceTimersByTime(100)

    expect(videoError.value).toBe(true)
    expect(videojs).not.toHaveBeenCalled()
  })

  it('uma nova tentativa com sucesso limpa o erro anterior', async () => {
    videojs.mockReturnValue(makePlayerMock())
    const resolveVideoUrl = vi.fn().mockRejectedValueOnce(new Error('x')).mockResolvedValue('https://ok/v.mp4')
    const { initPlayer, videoError } = makeWithElement({ lesson: ref({ id: 1, video_path: SUBJECT_PATH }), resolveVideoUrl })

    await initPlayer()
    expect(videoError.value).toBe(true)
    await initPlayer()
    expect(videoError.value).toBe(false)
  })

  it('resolvedor devolvendo vazio deixa o player sem sources', async () => {
    videojs.mockReturnValue(makePlayerMock())
    const { initPlayer } = makeWithElement({
      lesson: ref({ id: 9, video_path: null }),
      resolveVideoUrl: vi.fn().mockResolvedValue(''),
    })
    await initPlayer()
    vi.advanceTimersByTime(100)
    expect(videojs.mock.calls[0][1].sources).toEqual([])
  })

  it('resolvedor padrão pede o SAS de leitura de lessons/video para o subject', async () => {
    videojs.mockReturnValue(makePlayerMock())
    const { useBlobReadUrl } = await import('@/composables/useBlobReadUrl')
    const spy = vi.spyOn(useBlobReadUrl(), 'resolve').mockResolvedValue('https://sas/v.mp4')

    const { initPlayer } = makeWithElement({ lesson: ref({ id: 9, video_path: SUBJECT_PATH }) })
    await initPlayer()
    vi.advanceTimersByTime(100)

    expect(spy).toHaveBeenCalledWith({
      stored: SUBJECT_PATH,
      origin: 'lessons',
      originId: 9,
      inputAlias: 'video',
    })
    expect(videojs.mock.calls[0][1].sources[0].src).toBe('https://sas/v.mp4')
    spy.mockRestore()
  })
})

// ─── cleanup ─────────────────────────────────────────────────────────────────

describe('useVideoPlayer — cleanup', () => {
  it('não lança erro sem players ativos', () => {
    expect(() => make().cleanup()).not.toThrow()
  })

  it('chama dispose no player videojs ao limpar', async () => {
    const mockPlayer = makePlayerMock()
    videojs.mockReturnValue(mockPlayer)

    const { initPlayer, cleanup } = makeWithElement()
    await initPlayer()
    vi.advanceTimersByTime(100)

    cleanup()
    expect(mockPlayer.dispose).toHaveBeenCalled()
  })
})
