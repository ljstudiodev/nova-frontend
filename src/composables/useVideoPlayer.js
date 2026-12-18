import { ref, nextTick } from 'vue'
import videojs from 'video.js'
import 'video.js/dist/video-js.css'
import { useBlobReadUrl } from '@/composables/useBlobReadUrl'

/**
 * Gerencia o ciclo de vida do player de vídeo (Video.js / Vimeo),
 * o estado do overlay "próxima aula" e a persistência de posição no localStorage.
 *
 * @param {object} options
 * @param {import('vue').Ref}          options.videoElement  - ref do elemento <video>
 * @param {import('vue').Ref}          options.lesson        - ref da aula atual
 * @param {import('vue').ComputedRef}  options.nextLesson    - computed da próxima aula
 * @param {Function}                   options.onVideoEnd    - chamado quando o vídeo termina
 * @param {Function}                   options.onPlayerReady - chamado com getTimeFn quando o player está pronto
 * @param {Function}                   [options.resolveVideoUrl] - (lesson) => Promise<string>; por padrão pede o SAS
 *   de leitura do vídeo (o banco guarda o `subject` do webhook, não uma URL carregável)
 */
export function useVideoPlayer({
  videoElement,
  lesson,
  nextLesson,
  onVideoEnd,
  onPlayerReady,
  resolveVideoUrl = (current) =>
    useBlobReadUrl().resolve({
      stored: current?.video_path,
      origin: 'lessons',
      originId: current?.id,
      inputAlias: 'video',
    }),
}) {
  const videoError = ref(false)
  const vjsContainer = ref(null)
  const showNextLesson = ref(false)
  const nextLessonProgress = ref(0)
  const hasNaturallyCrossedThreshold = ref(false)

  let vimeoPlayer = null
  let videoJsPlayer = null
  let watermarkEl = null

  // ── localStorage helpers ────────────────────────────────────────────────────

  const getSavedTime = () => {
    try {
      const saved = localStorage.getItem(`lesson_${lesson.value?.id}_time`)
      if (!saved) return 0
      const time = parseFloat(saved)
      return isNaN(time) ? 0 : time
    } catch {
      return 0
    }
  }

  const saveCurrentTime = (time) => {
    try {
      localStorage.setItem(`lesson_${lesson.value?.id}_time`, time.toString())
    } catch {}
  }

  const clearSavedTime = () => {
    try {
      localStorage.removeItem(`lesson_${lesson.value?.id}_time`)
    } catch {}
  }

  // ── inicialização do player ─────────────────────────────────────────────────

  const initPlayer = async () => {
    await nextTick()

    videoError.value = false
    let videoSrc = ''
    try {
      videoSrc = (await resolveVideoUrl(lesson.value)) || ''
    } catch {
      // The video could not be authorised/located: show a message, not a broken player.
      videoError.value = true
      return
    }

    if (videoElement.value) {
      if (videoJsPlayer) {
        try { videoJsPlayer.dispose() } catch {}
        videoJsPlayer = null
      }

      setTimeout(() => {
        if (!videoElement.value) return

        try {
          videoJsPlayer = videojs(videoElement.value, {
            controls: true,
            autoplay: false,
            preload: 'auto',
            fluid: true,
            responsive: true,
            aspectRatio: '16:9',
            playbackRates: [0.5, 0.75, 1, 1.25, 1.5, 2],
            controlBar: {
              children: [
                'playToggle',
                'currentTimeDisplay',
                'timeDivider',
                'durationDisplay',
                'progressControl',
                'volumePanel',
                'playbackRateMenuButton',
                'fullscreenToggle',
              ],
            },
            sources: videoSrc ? [{ src: videoSrc, type: 'video/mp4' }] : [],
          })

          videoJsPlayer.ready(function () {
            vjsContainer.value = this.el()

            // Marca d'água fixa (canto)
            const watermark = document.createElement('img')
            watermark.src = '/images/nova/icon.svg'
            watermark.className = 'vjs-watermark'
            watermark.alt = 'Nova'
            this.el().appendChild(watermark)
            watermarkEl = watermark

            // Marca d'água central
            const watermarkCenter = document.createElement('img')
            watermarkCenter.src = '/images/app/video-watermark.png'
            watermarkCenter.className = 'vjs-watermark-center'
            watermarkCenter.alt = 'Nova'
            this.el().appendChild(watermarkCenter)

            // Restaura posição salva
            const savedTime = getSavedTime()
            if (savedTime > 0) this.currentTime(savedTime)

            // Notifica o chamador que o player está pronto (para iniciar o intervalo de progresso)
            const player = this
            onPlayerReady?.(() => player.currentTime())

            // Overlay "próxima aula" nos últimos 30s
            let lastPlayerTime = 0
            this.on('timeupdate', function () {
              const current = player.currentTime()
              const dur = player.duration()
              const threshold = dur - 30

              if (dur > 0 && threshold > 0 && nextLesson.value) {
                if (lastPlayerTime < threshold && current >= threshold) {
                  hasNaturallyCrossedThreshold.value = true
                }
                if (hasNaturallyCrossedThreshold.value && current >= threshold) {
                  showNextLesson.value = true
                  nextLessonProgress.value = Math.min(100, ((current - threshold) / 30) * 100)
                }
              }
              lastPlayerTime = current
            })

            this.on('seeking', function () {
              showNextLesson.value = false
              nextLessonProgress.value = 0
              hasNaturallyCrossedThreshold.value = false
            })

            this.on('ended', () => onVideoEnd?.())
          })
        } catch {
          // player init failed — video simply won't play
        }
      }, 100)
    }
  }

  // ── estado da marca d'água ──────────────────────────────────────────────────

  const setWatermarkVisibility = (visible) => {
    if (watermarkEl) {
      watermarkEl.style.opacity = visible ? '0' : ''
      watermarkEl.style.transition = 'opacity 0.3s ease'
    }
  }

  // ── reset ao trocar de aula ─────────────────────────────────────────────────

  const resetState = () => {
    showNextLesson.value = false
    nextLessonProgress.value = 0
    hasNaturallyCrossedThreshold.value = false
    watermarkEl = null
    vjsContainer.value = null
  }

  // ── limpeza ao desmontar ────────────────────────────────────────────────────

  const cleanup = () => {
    if (vimeoPlayer) { vimeoPlayer.destroy(); vimeoPlayer = null }
    if (videoJsPlayer) { videoJsPlayer.dispose(); videoJsPlayer = null }
  }

  return {
    videoError,
    vjsContainer,
    showNextLesson,
    nextLessonProgress,
    initPlayer,
    getSavedTime,
    saveCurrentTime,
    clearSavedTime,
    setWatermarkVisibility,
    resetState,
    cleanup,
  }
}
