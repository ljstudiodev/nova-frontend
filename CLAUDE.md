# CLAUDE.md — Nova Frontend

Guia de arquitetura, regras e padrões para o Claude Code neste projeto.
Leia este arquivo **antes de qualquer modificação de código**.

---

## Stack

| Camada       | Tecnologia                                      |
|--------------|-------------------------------------------------|
| Framework    | Vue 3 `<script setup>` + Composition API        |
| Estado global| Pinia                                           |
| Roteamento   | Vue Router 4                                    |
| Build        | Vite                                            |
| Testes       | Vitest + `@vue/test-utils` + jsdom              |
| Cobertura    | V8 (`vitest run --coverage`)                    |
| Estilos      | Tailwind CSS + componentes shadcn/Radix (`src/components/ui/`) |
| HTTP         | Axios (instância configurada em `src/lib/axios.js`) |
| i18n         | vue-i18n (locale `pt`)                          |
| Vídeo        | Video.js                                        |

Alias de caminho: `@` → `src/`

---

## Arquitetura — Responsabilidades de cada camada

```
src/
├── views/          ← Páginas (thin shell). SEM lógica de negócio.
├── components/     ← Componentes reutilizáveis. Emitem eventos, não chamam serviços.
├── composables/    ← TODA lógica de negócio. useFoo() retorna estado + ações.
├── stores/         ← Estado global (Pinia). Apenas estado compartilhado entre rotas.
├── services/       ← SOMENTE chamadas HTTP. Sem estado, sem lógica de domínio.
├── lib/            ← Utilitários puros (utils.js, axios.js, logger.js).
├── config/         ← Configuração estática (tenants, constantes).
├── router/         ← Definição de rotas e guards.
├── i18n/           ← Traduções.
└── plugins/        ← Plugins Vue.
```

### Regras absolutas (nunca viole)

1. **Views são thin shells.**
   - Instanciam composables, passam props, escutam eventos.
   - **Proibido:** `fetch`, `axios`, lógica condicional de negócio, manipulação de store diretamente.

2. **Composables contêm a lógica.**
   - Toda regra de negócio, validação, formatação e orquestração vivem aqui.
   - Usam `ref`/`computed`/`watch`. Podem usar stores e services.
   - Exportam funções e refs — nunca estado mutable diretamente.

3. **Stores são para estado global.**
   - Apenas dados que precisam ser compartilhados entre múltiplas rotas/componentes.
   - **Proibido:** lógica de UI, formatação de dados para exibição.
   - Toda action que chama a API usa o service correspondente.

4. **Services são puramente HTTP.**
   - Exportam funções `async` que recebem parâmetros e retornam `response.data`.
   - **Proibido:** `ref`, `reactive`, estado interno, lógica de negócio.
   - Usam a instância Axios de `@/lib/axios`.

5. **Componentes não chamam services diretamente.**
   - Se precisam de dados, recebem via props ou usam um composable.

---

## Boas práticas visuais (Refactoring UI)

Hierarquia, espaço, tipografia, cor, sombras, modo escuro e imagens seguem [docs/UI_GUIDELINES.md](docs/UI_GUIDELINES.md). Leia antes de criar ou redesenhar qualquer tela.

---

## Padrão visual de modais e formulários

Todo modal de cadastro/edição segue o mesmo padrão. Ao criar um modal novo, copie a estrutura de `UserModal.vue`.

- **Casca:** card em coluna (`flex flex-col max-h-[90vh]`) com header fixo (cor primária + grão sutil, sem grade de linhas), corpo rolável e footer fixo.
- **Corpo:** use `<ModalBody>` (`src/components/modals/ModalBody.vue`). Ele pinta a superfície `zinc-100` (`zinc-850` no escuro) e fornece, via `provideFormFieldStyle`, o visual dos campos para tudo que estiver dentro.
- **Campos:** `FormInput`, `FormSelect`, `FormMultiSelect`, `FormTextarea` e `ColorPalettePicker` dentro do `ModalBody` ficam automaticamente **flutuantes** (rótulo dentro do campo, sobe ao focar/preencher) e **flat** (branco, sem borda, sombra leve). Só informe `label`, `icon` e `placeholder`; não escreva `<label>` fora do campo.
- **Ícones:** `:icon="formIcons.xxx"` (`src/config/formIcons.js`). Para um ícone novo, adicione o path 24x24 outline lá.
- **Medidas (modo flat):** campo com 52px de altura, `rounded-md`, rótulo a ~9px do topo, conteúdo logo abaixo. Badges do multiselect com `rounded` e padding enxuto; o X só aparece no hover.
- **Fora de campo:** blocos que não são campos (upload, listas, tabelas) viram cartões brancos sem borda (`bg-white rounded-md shadow-sm`); títulos de seção usam `text-xs font-semibold uppercase tracking-wider text-zinc-400`.
- **Fechar:** o modal só fecha pelo X ou pelos botões; nunca ao clicar fora (sem `@click.self` no backdrop).
- **Diálogos brancos (wizards):** sem `ModalBody`, use `provideFormFieldStyle({ floating: true, flat: false })` — o rótulo sobe até a borda do campo.
- **Fora de modais:** os componentes mantêm o visual clássico (rótulo em cima, com borda) até receberem `floating`/`flat` explicitamente.

---

## Capa do curso

- **Exibir:** todo card/tela que mostra um curso usa `src/components/common/CourseCover.vue` (preenche o pai `relative` com altura; imagem `object-cover`, `<img>` direto — a capa está no container público, sem `BlobImg`/SAS). Sem imagem ou com imagem quebrada, o slot mostra o visual de antes (logo/iniciais da entidade). **Com capa, o slot não é renderizado: nada fica por cima da imagem** (sem selo de logo, iniciais ou ícones). A moldura é sempre **16:9** (`aspect-video` no pai, nunca altura fixa nem quadrado); miniaturas pequenas também são 16:9 (ex.: `w-24 aspect-video`). O curso precisa trazer `thumbnail_path` (ou `thumbnailPath`).
- **Enviar:** `useCourseImage` (estado, validação JPEG/PNG/SVG até 2 MB, SAS `origin=courses` + `input_alias=thumbnail`, remoção via `remove_thumbnail`) + `CourseImageField` (campo). As telas passam o composable para `useCourseWizard`/`useCourseEditor`.

---

## Padrão de nomenclatura

| Tipo         | Convenção                  | Exemplo                        |
|--------------|----------------------------|--------------------------------|
| Composable   | `use` + PascalCase         | `useVideoPlayer.js`            |
| Store        | camelCase + `.store.js`    | `course.store.js`              |
| Service      | camelCase + `.service.js`  | `lesson.service.js`            |
| Componente   | PascalCase + `.vue`        | `EntityCard.vue`               |
| View         | PascalCase + `View.vue`    | `CourseDetailView.vue`         |
| Teste        | mesmo nome + `.test.js`    | `useVideoPlayer.test.js`       |

---

## Testes — regra de ouro

> **Todo arquivo novo em `composables/`, `stores/`, `services/` ou `lib/` DEVE ter um arquivo de teste criado junto.**

### Onde ficam os testes

```
src/composables/__tests__/useFoo.test.js
src/stores/__tests__/foo.store.test.js
src/services/__tests__/foo.service.test.js
src/lib/__tests__/utils.test.js
src/components/<categoria>/__tests__/FooComponent.test.js
src/config/__tests__/tenants.test.js
```

### Meta de cobertura

| Camada       | Mínimo aceitável |
|--------------|-----------------|
| Composables  | ≥ 90%           |
| Stores       | ≥ 85%           |
| Services     | ≥ 80%           |
| Lib/Config   | ≥ 90%           |
| Componentes  | ≥ 70%           |
| Views        | Excluídas (E2E) |

Rodar cobertura: `npm run test:coverage`

---

## Padrões de teste por camada

### Composables

```js
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'
import { useFoo } from '@/composables/useFoo'

// Mockar dependências externas no topo do arquivo
vi.mock('@/stores/foo.store', () => ({ useFooStore: vi.fn(() => ({ ... })) }))
vi.mock('@/services/foo.service', () => ({ fooService: { getAll: vi.fn() } }))

function make(overrides = {}) {
  return useFoo({
    lesson: ref({ id: 1 }),
    ...overrides,
  })
}

describe('useFoo — estado inicial', () => {
  it('foo inicia como false', () => {
    expect(make().foo.value).toBe(false)
  })
})

describe('useFoo — ação bar', () => {
  it('bar atualiza o estado corretamente', async () => {
    const { bar, foo } = make()
    await bar()
    expect(foo.value).toBe(true)
  })
})
```

**Regras para composables:**
- Usar `vi.useFakeTimers()` em `beforeEach` quando há `setTimeout`/`setInterval`.
- Lifecycle hooks (`onMounted`/`onUnmounted`) requerem `withSetup`:
  ```js
  function withSetup(composable) {
    let result
    const app = createApp({ setup() { result = composable(); return () => {} } })
    app.mount(document.createElement('div'))
    return result
  }
  ```
- Testar sempre os branches de erro (try/catch, condicionais null).

### Stores (Pinia)

```js
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useFooStore } from '@/stores/foo.store'
import { fooService } from '@/services/foo.service'

vi.mock('@/services/foo.service')

beforeEach(() => {
  setActivePinia(createPinia())
  vi.clearAllMocks()
})

describe('useFooStore — fetchFoo', () => {
  it('popula a lista em caso de sucesso', async () => {
    fooService.getAll.mockResolvedValue([{ id: 1 }])
    const store = useFooStore()
    await store.fetchFoo()
    expect(store.fooList).toHaveLength(1)
  })

  it('propaga o erro em caso de falha', async () => {
    fooService.getAll.mockRejectedValue(new Error('fail'))
    const store = useFooStore()
    await expect(store.fetchFoo()).rejects.toThrow('fail')
  })
})
```

### Services

```js
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { fooService } from '@/services/foo.service'
import api from '@/lib/axios'

vi.mock('@/lib/axios')

beforeEach(() => vi.clearAllMocks())

it('getAll chama GET /foo e retorna data', async () => {
  api.get.mockResolvedValue({ data: [{ id: 1 }] })
  const result = await fooService.getAll()
  expect(api.get).toHaveBeenCalledWith('/foo')
  expect(result).toEqual([{ id: 1 }])
})
```

### Componentes Vue

```js
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import FooComponent from '@/components/foo/FooComponent.vue'

// Montar com plugins necessários
function mountFoo(props = {}) {
  return mount(FooComponent, {
    props,
    global: {
      plugins: [createI18n({ legacy: false, locale: 'pt', messages: { pt: {} } })],
      stubs: { Teleport: true },  // quando o componente usa <Teleport>
    },
  })
}

it('emite "close" ao clicar no botão', async () => {
  const wrapper = mountFoo({ visible: true })
  await wrapper.find('[data-testid="close-btn"]').trigger('click')
  expect(wrapper.emitted('close')).toBeTruthy()
})
```

---

## Mocks comuns (padrões recorrentes)

### Video.js

```js
vi.mock('video.js', () => ({ default: vi.fn() }))
vi.mock('video.js/dist/video-js.css', () => ({}))

function makePlayerMock() {
  const containerEl = document.createElement('div')
  containerEl.appendChild = vi.fn()
  const listeners = {}
  const player = {
    el: vi.fn(() => containerEl),
    ready: vi.fn(function (fn) { fn.call(player) }), // síncrono!
    on: vi.fn((event, fn) => { listeners[event] = fn }),
    currentTime: vi.fn(() => 0),
    duration: vi.fn(() => 0),
    dispose: vi.fn(),
    _listeners: listeners,
    _el: containerEl,
  }
  return player
}
// Disparar setTimeout(100) interno do initPlayer:
await initPlayer()
vi.advanceTimersByTime(100)
```

### Axios / API

```js
vi.mock('@/lib/axios', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}))
```

### Pinia store (quando usado em composable)

```js
vi.mock('@/stores/auth.store', () => ({
  useAuthStore: vi.fn(() => ({
    user: { id: 1, name: 'Test' },
    isAuthenticated: true,
  })),
}))
```

### localStorage

```js
// Simular exceção no getItem:
vi.spyOn(Storage.prototype, 'getItem').mockImplementationOnce(() => {
  throw new Error('QuotaExceededError')
})
```

### vue-i18n (quando componente usa `useI18n`)

```js
import { createI18n } from 'vue-i18n'

const i18n = createI18n({
  legacy: false,
  locale: 'pt',
  messages: {
    pt: {
      'common.save': 'Salvar',
      // adicionar apenas as chaves usadas no componente testado
    },
  },
})
// passar em global.plugins: [i18n]
```

---

## O que NÃO testar (e por quê)

| Arquivo/Pasta              | Motivo da exclusão                                    |
|----------------------------|-------------------------------------------------------|
| `src/views/**`             | Lógica em composables; candidatos a E2E               |
| `src/router/**`            | Guards testados por E2E / integração                  |
| `src/layouts/**`           | Apenas `<RouterView>`, sem lógica                     |
| `src/components/ui/**`     | Wrappers shadcn/Radix, testados pela lib              |
| `src/lib/axios.js`         | Interceptors requerem mock profundo; coberto indiretamente |
| `src/lib/logger.js`        | Wrapper trivial de `console`                          |
| `src/plugins/**`           | Plugin abandonado                                     |
| Componentes marcados no `vite.config.js` → `coverage.exclude` | Ver lista completa no config |

---

## Executar testes

```bash
# Todos os testes (watch mode)
npm test

# Uma única execução
npm run test:run

# Com cobertura
npm run test:coverage

# Arquivo específico
npx vitest run src/composables/__tests__/useFoo.test.js

# Cobertura de arquivo específico
npx vitest run --coverage --coverage.include="src/composables/useFoo.js" src/composables/__tests__/useFoo.test.js
```

---

## Criando um novo arquivo — checklist obrigatório

### Novo Composable (`src/composables/useFoo.js`)

- [ ] Responsabilidade única: uma lógica de negócio coesa
- [ ] Retorna objeto com `refs` nomeados e funções puras
- [ ] Não importa outros composables de forma circular
- [ ] **Criar `src/composables/__tests__/useFoo.test.js`**
- [ ] Testar: estado inicial, caminho feliz, erros/exceções, edge cases

### Nova Store (`src/stores/foo.store.js`)

- [ ] Usa `defineStore` com `setup()` syntax (não options API)
- [ ] State: `ref()`/`reactive()`, Getters: `computed()`, Actions: funções async
- [ ] Actions chamam services — nunca Axios diretamente
- [ ] **Criar `src/stores/__tests__/foo.store.test.js`**
- [ ] Testar: computed/getters, cada action (sucesso + erro)

### Novo Service (`src/services/foo.service.js`)

- [ ] Exporta objeto com métodos async (não classe com constructor)
- [ ] Usa `import api from '@/lib/axios'` — nunca axios diretamente
- [ ] Cada método retorna `response.data` (não o objeto response completo)
- [ ] Sem lógica de negócio, sem estado
- [ ] **Criar `src/services/__tests__/foo.service.test.js`**
- [ ] Testar: cada endpoint (sucesso + erro de rede)

### Novo Componente (`src/components/categoria/FooComponent.vue`)

- [ ] Sem lógica de negócio (apenas apresentação + emit)
- [ ] Props tipadas com `defineProps<{...}>()`
- [ ] Eventos declarados com `defineEmits`
- [ ] **Criar `src/components/categoria/__tests__/FooComponent.test.js`** (se tem lógica)
- [ ] Testar: rendering condicional, emits, interações de usuário

---

## Estrutura de arquivo de teste (template)

```js
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
// imports do composable/store/service sendo testado

// ── Mocks de módulos (sempre antes dos imports que dependem deles) ──
vi.mock('@/services/foo.service', () => ({ ... }))

// ── Helper factory ──────────────────────────────────────────────────
function make(overrides = {}) {
  return useXxx({ ...defaults, ...overrides })
}

// ── Lifecycle ───────────────────────────────────────────────────────
beforeEach(() => {
  vi.clearAllMocks()
  // vi.useFakeTimers() — quando necessário
})

afterEach(() => {
  // vi.useRealTimers() — quando useFakeTimers foi ativado
})

// ── Estado inicial ──────────────────────────────────────────────────
describe('useXxx — estado inicial', () => {
  it('foo inicia como false', () => { ... })
})

// ── Ação principal ──────────────────────────────────────────────────
describe('useXxx — ação bar', () => {
  it('sucesso: atualiza estado', async () => { ... })
  it('erro: trata exceção sem lançar', async () => { ... })
})
```

---

## Arquitetura de dados (fluxo típico)

```
View
 └─ instancia composable
     ├─ lê/escreve store (estado global)
     ├─ chama service (HTTP)
     └─ retorna { refs, actions } para a view

Store
 └─ ação chama service
     └─ service chama api (axios)
```

**Nunca:** `View → axios diretamente` ou `Store → outro Store diretamente` (use composable como intermediário).

---

## Configuração de cobertura (vite.config.js)

A lista de exclusões está em `vite.config.js → test.coverage.exclude`.
Ao adicionar um arquivo que **não deve ser coberto** (ex: componente estático, wrapper de lib),
adicione-o nessa lista com um comentário explicando o motivo.

---

## Dicas de debugging de testes

- **`vi.useFakeTimers()`** — necessário quando o código usa `setTimeout`/`setInterval`. Lembre de chamar `vi.useRealTimers()` no `afterEach`.
- **`vi.advanceTimersByTime(ms)`** — dispara timers pendentes sem esperar tempo real.
- **`await nextTick()`** — aguarda o ciclo de atualização do Vue após mutar um ref.
- **`await Promise.resolve()`** — aguarda watchers e microtasks.
- **Composables com lifecycle** — precisam de `withSetup()` ou `mountComponent()` para que `onMounted`/`onUnmounted` sejam chamados.
- **`vi.clearAllMocks()` no `beforeEach`** — sempre. Evita vazamento de estado entre testes.
- **Ordem dos `vi.mock()`** — devem vir **antes** dos `import` que os consomem (Vitest hoista automaticamente, mas declare no topo).
