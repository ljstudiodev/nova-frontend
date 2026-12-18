import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { createApp, defineComponent, h, nextTick, onMounted } from 'vue'
import { createRouter, createMemoryHistory, RouterView } from 'vue-router'

vi.mock('@/lib/logger', () => ({ default: { error: vi.fn() } }))
import { installErrorHandling, SERVER_ERROR_ROUTE_NAME } from '@/lib/errorHandling'

/**
 * Integração com o Vue e o vue-router de verdade: garante que os valores de
 * `info` que o Vue entrega ao errorHandler são os que `isFatalComponentError`
 * espera (os testes unitários usam strings escritas à mão).
 */

const ErrorPage = defineComponent({ render: () => h('p', { id: 'error-page' }, 'erro') })
const Ok = defineComponent({ render: () => h('p', { id: 'ok' }, 'ok') })

const failingInSetup = defineComponent({
  setup() {
    throw new Error('setup quebrou')
  },
  render: () => h('div'),
})

const failingInRender = defineComponent({
  // eslint-disable-next-line vue/require-render-return -- lança de propósito
  render() {
    throw new Error('render quebrou')
  },
})

const failingInMounted = defineComponent({
  setup() {
    onMounted(() => {
      throw new Error('mounted quebrou')
    })
  },
  render: () => h('div'),
})

const failingInClickHandler = defineComponent({
  render: () =>
    h('button', {
      id: 'btn',
      onClick: () => {
        throw new Error('clique quebrou')
      },
    }),
})

let host = null
let app = null

async function boot(routes, initialPath) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'home', component: Ok },
      { path: '/error', name: SERVER_ERROR_ROUTE_NAME, component: ErrorPage },
      ...routes,
    ],
  })

  host = document.createElement('div')
  document.body.appendChild(host)
  app = createApp({ render: () => h(RouterView) })
  app.use(router)
  installErrorHandling({ app, router, log: { error: vi.fn() } })

  router.push(initialPath)
  await router.isReady()
  app.mount(host)
  // Dá tempo do render, do errorHandler e do router.replace resolverem.
  await nextTick()
  await new Promise((resolve) => setTimeout(resolve, 20))
  return router
}

beforeEach(() => vi.spyOn(console, 'warn').mockImplementation(() => {}))

afterEach(() => {
  app?.unmount()
  host?.remove()
  app = null
  host = null
  vi.restoreAllMocks()
})

describe('installErrorHandling — com Vue e vue-router reais', () => {
  it.each([
    ['setup', failingInSetup],
    ['render', failingInRender],
    ['mounted', failingInMounted],
  ])('erro em %s: a rota vira a tela de erro, com o "from" da página que quebrou', async (_phase, component) => {
    const router = await boot([{ path: '/broken', name: 'broken', component }], '/broken?tab=2')

    expect(router.currentRoute.value.name).toBe(SERVER_ERROR_ROUTE_NAME)
    expect(router.currentRoute.value.query.from).toBe('/broken?tab=2')
    expect(host.querySelector('#error-page')).not.toBeNull()
  })

  it('erro num handler de clique: continua na mesma página', async () => {
    const router = await boot([{ path: '/page', name: 'page', component: failingInClickHandler }], '/page')

    host.querySelector('#btn').click()
    await new Promise((resolve) => setTimeout(resolve, 20))

    expect(router.currentRoute.value.name).toBe('page')
    expect(host.querySelector('#btn')).not.toBeNull()
  })

  it('falha ao baixar o componente da rota (chunk): vai pra tela de erro com a rota de destino', async () => {
    const router = await boot(
      [
        {
          path: '/lazy',
          name: 'lazy',
          component: () => Promise.reject(new TypeError('Failed to fetch dynamically imported module')),
        },
      ],
      '/',
    )

    await router.push('/lazy').catch(() => {})
    await new Promise((resolve) => setTimeout(resolve, 20))

    expect(router.currentRoute.value.name).toBe(SERVER_ERROR_ROUTE_NAME)
    expect(router.currentRoute.value.query.from).toBe('/lazy')
  })

  it('página sem erro: não é redirecionada', async () => {
    const router = await boot([], '/')
    expect(router.currentRoute.value.name).toBe('home')
    expect(host.querySelector('#ok')).not.toBeNull()
  })
})
