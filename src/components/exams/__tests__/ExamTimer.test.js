import { mount } from '@vue/test-utils'
import ExamTimer from '@/components/exams/ExamTimer.vue'

vi.useFakeTimers()

const mountTimer = (initialTime = 3600) =>
  mount(ExamTimer, { props: { initialTime } })

afterEach(() => vi.clearAllTimers())

describe('ExamTimer', () => {
  // ─── formattedTime ────────────────────────────────────────────────────────

  it('formata 3600s como 01:00:00', () => {
    const wrapper = mountTimer(3600)
    expect(wrapper.text()).toContain('01:00:00')
  })

  it('formata 90s como 00:01:30', () => {
    const wrapper = mountTimer(90)
    expect(wrapper.text()).toContain('00:01:30')
  })

  it('formata 0s como 00:00:00', () => {
    const wrapper = mountTimer(0)
    expect(wrapper.text()).toContain('00:00:00')
  })

  it('formata 7261s como 02:01:01', () => {
    const wrapper = mountTimer(7261)
    expect(wrapper.text()).toContain('02:01:01')
  })

  // ─── countdown ────────────────────────────────────────────────────────────

  it('decrementa 1s a cada tick', async () => {
    const wrapper = mountTimer(10)
    vi.advanceTimersByTime(3000)
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toContain('00:00:07')
  })

  // ─── time-up ──────────────────────────────────────────────────────────────

  it('emite "time-up" quando chega a 0', async () => {
    const wrapper = mountTimer(2)
    vi.advanceTimersByTime(3000)
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('time-up')).toBeTruthy()
  })

  it('não emite "time-up" antes de chegar a 0', async () => {
    const wrapper = mountTimer(10)
    vi.advanceTimersByTime(5000)
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('time-up')).toBeFalsy()
  })

  // ─── classe de urgência ──────────────────────────────────────────────────

  it('aplica classe bg-red-100 quando tempo <= 300s', () => {
    const wrapper = mountTimer(300)
    expect(wrapper.html()).toContain('bg-red-100')
  })

  it('não aplica bg-red-100 quando tempo > 300s', () => {
    const wrapper = mountTimer(301)
    expect(wrapper.html()).not.toContain('bg-red-100')
  })

  // ─── watch initialTime ────────────────────────────────────────────────────

  it('reseta o tempo quando initialTime muda', async () => {
    const wrapper = mountTimer(100)
    await wrapper.setProps({ initialTime: 500 })
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toContain('00:08:20')
  })
})
