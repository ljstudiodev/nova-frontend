import { describe, it, expect } from 'vitest'
import { formatBytes, formatSpeed, formatEta, createSpeedTracker, describeUpload } from '@/lib/uploadMetrics'

describe('formatBytes', () => {
  it('retorna vazio para 0/undefined', () => {
    expect(formatBytes(0)).toBe('')
    expect(formatBytes(undefined)).toBe('')
  })
  it('formata B, KB, MB e GB com vírgula decimal', () => {
    expect(formatBytes(512)).toBe('512 B')
    expect(formatBytes(1536)).toBe('1,5 KB')
    expect(formatBytes(3.2 * 1024 * 1024)).toBe('3,2 MB')
    expect(formatBytes(2 * 1024 ** 3)).toBe('2,0 GB')
  })
})

describe('formatSpeed', () => {
  it('formata bytes/s e devolve vazio sem velocidade', () => {
    expect(formatSpeed(1024 * 1024)).toBe('1,0 MB/s')
    expect(formatSpeed(0)).toBe('')
  })
})

describe('formatEta', () => {
  it('vazio para valores inválidos', () => {
    expect(formatEta(null)).toBe('')
    expect(formatEta(undefined)).toBe('')
    expect(formatEta(Infinity)).toBe('')
  })
  it('segundos, minutos e horas', () => {
    expect(formatEta(0)).toBe('1 s')
    expect(formatEta(45)).toBe('45 s')
    expect(formatEta(61)).toBe('2 min')
    expect(formatEta(3600)).toBe('1 h')
    expect(formatEta(3700)).toBe('1 h 2 min')
  })
})

describe('createSpeedTracker', () => {
  const makeClock = () => {
    let t = 0
    return { now: () => t, advance: (ms) => (t += ms) }
  }

  it('sem avanço ainda: velocidade 0 e sem estimativa', () => {
    const clock = makeClock()
    const tracker = createSpeedTracker(1000, { now: clock.now })
    expect(tracker.update(0)).toEqual({ speed: 0, etaSeconds: null })
  })

  it('calcula velocidade e tempo restante', () => {
    const clock = makeClock()
    const tracker = createSpeedTracker(1000, { now: clock.now })
    clock.advance(1000)
    const { speed, etaSeconds } = tracker.update(50) // 500 B em 1 s
    expect(speed).toBe(500)
    expect(etaSeconds).toBe(1)
  })

  it('suaviza a velocidade com média móvel', () => {
    const clock = makeClock()
    const tracker = createSpeedTracker(1000, { now: clock.now, alpha: 0.5 })
    clock.advance(1000)
    tracker.update(40) // 400 B/s
    clock.advance(1000)
    const { speed } = tracker.update(60) // instantânea 200 B/s → 0,5*200 + 0,5*400
    expect(speed).toBe(300)
  })

  it('ignora leituras sem avanço de bytes ou de tempo', () => {
    const clock = makeClock()
    const tracker = createSpeedTracker(1000, { now: clock.now })
    clock.advance(1000)
    tracker.update(50)
    const same = tracker.update(50) // mesmo tempo, mesmos bytes
    expect(same.speed).toBe(500)
  })
})

describe('describeUpload', () => {
  it('descreve cada status', () => {
    expect(describeUpload({ status: 'queued' })).toBe('Na fila')
    expect(describeUpload({ status: 'processing' })).toBe('Processando…')
    expect(describeUpload({ status: 'done' })).toBe('Concluído')
    expect(describeUpload({ status: 'cancelled' })).toBe('Cancelado')
    expect(describeUpload({ status: 'outro' })).toBe('')
  })
  it('uploading mostra progresso, velocidade e tempo restante quando conhecidos', () => {
    expect(describeUpload({ status: 'uploading', progress: 45, speed: 1024 * 1024, etaSeconds: 120 })).toBe(
      '45% · 1,0 MB/s · 2 min restantes',
    )
    expect(describeUpload({ status: 'uploading', progress: 3, speed: 0, etaSeconds: null })).toBe('3%')
  })
  it('error usa a mensagem do item, ou uma padrão', () => {
    expect(describeUpload({ status: 'error', error: 'Falhou' })).toBe('Falhou')
    expect(describeUpload({ status: 'error', error: null })).toBe('Falha no envio')
  })
})
