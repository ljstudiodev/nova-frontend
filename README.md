# Nova Frontend

Esqueleto de **SaaS genérico**, feito para servir de ponto de partida a projetos futuros.

Em vez de começar do zero, um projeto novo parte daqui com autenticação, perfis de usuário, multi-tenant, identidade visual por cliente, i18n, modo escuro, biblioteca de componentes e estrutura de testes já montados.

O domínio que vem implementado é o de uma **plataforma de treinamento** (cursos, trilhas, provas, certificados). Ele funciona como exemplo de referência da arquitetura: mantenha o que for útil, remova ou substitua o resto.

> Este repositório contém **apenas o frontend**. Ele consome uma API REST separada (autenticação por token JWT), que precisa estar disponível para as telas funcionarem com dados.

---

## O que já vem pronto

| Base (reaproveitável em qualquer SaaS) | Domínio de exemplo (treinamento) |
|----------------------------------------|----------------------------------|
| Login, cadastro, redefinição de senha e verificação de e-mail | Cursos, módulos, aulas e trilhas |
| Renovação de token e monitoramento de atividade | Player de vídeo e progresso do aluno |
| Perfis (Admin, Developer, Director, Manager, Trainer, Student) | Provas e certificados |
| Gestão de tenants, clientes, usuários e grupos | Turmas e treinamentos |
| Marca por tenant (logo e cores) | Conquistas e lista de desejos |
| Carrinho e checkout | Catálogo público |
| Dashboard, busca, newsletters e central de ajuda | |
| Upload de arquivos para Azure Blob Storage | |
| i18n (`pt`, `en`, `es`) e modo escuro | |

---

## Stack

| Camada        | Tecnologia                                |
|---------------|-------------------------------------------|
| Framework     | Vue 3 (`<script setup>` + Composition API) |
| Estado global | Pinia                                     |
| Rotas         | Vue Router 4                              |
| Build         | Vite                                      |
| Estilos       | Tailwind CSS + shadcn/Reka UI             |
| HTTP          | Axios                                     |
| i18n          | vue-i18n                                  |
| Vídeo         | Video.js                                  |
| Testes        | Vitest + Vue Test Utils + jsdom           |

---

## Como rodar

**Pré-requisitos:** Node `^20.19.0` ou `>=22.12.0`.

```sh
npm install
```

Crie um arquivo `.env` na raiz, usando `env/dev/.env.acme` como modelo:

| Variável                | Para que serve                                   |
|-------------------------|--------------------------------------------------|
| `VITE_API_URL`          | URL base da API                                  |
| `VITE_APP_NAME`         | Nome da aplicação                                |
| `VITE_SESSION_INSTANCE` | Identifica o ambiente da sessão                  |
| `VITE_LOGO_PATH`        | Caminho do logo                                  |
| `VITE_PRIMARY_COLOR`    | Cor primária                                     |

```sh
npm run dev
```

A aplicação sobe em `http://localhost:9052`.

### Scripts

| Comando                 | O que faz                                  |
|-------------------------|--------------------------------------------|
| `npm run dev`           | Servidor de desenvolvimento                |
| `npm run build`         | Build de produção em `dist/`               |
| `npm run preview`       | Serve o build localmente                   |
| `npm run lint`          | ESLint com correção automática             |
| `npm run format`        | Prettier em `src/`                         |
| `npm test`              | Testes em modo watch                       |
| `npm run test:run`      | Testes, uma execução                       |
| `npm run test:coverage` | Testes com cobertura                       |

---

## Arquitetura

```
src/
├── views/          Páginas: só montam composables e componentes
├── components/     Componentes reutilizáveis
├── composables/    Regras de negócio
├── stores/         Estado global (Pinia)
├── services/       Chamadas HTTP
├── lib/            Utilitários puros, Axios e logger
├── config/         Configuração estática
├── router/         Rotas e guards
├── layouts/        Estrutura das páginas
├── i18n/           Traduções
└── assets/         CSS e imagens
```

O fluxo de dados segue sempre o mesmo caminho:

```
View → Composable → Store → Service → Axios → API
                  └──────→ Service
```

---

## Componentização

A interface é montada a partir de peças pequenas e reutilizáveis. A ideia é que uma tela nova seja, na maior parte, **composição** do que já existe.

### Três níveis

1. **Primitivos** (`components/ui/`): base shadcn/Reka UI, como botão, input, tooltip, accordion, sheet e switch. Não conhecem o negócio.
2. **Componentes da aplicação** (`components/<categoria>/`): padrões visuais do produto, como `DataTable`, `FormInput`, `ConfirmModal` e `EmptyState`.
3. **Views** (`views/`): páginas finas que juntam componentes e composables.

### Categorias

| Pasta           | Conteúdo                                              |
|-----------------|-------------------------------------------------------|
| `forms/`        | Campos, filtros, ordenação e upload de assinatura     |
| `modals/`       | Cadastro, edição e confirmação                        |
| `tables/`       | Tabela, paginação e ações de linha                    |
| `cards/`        | Cartões de curso, usuário, tenant, trilha e outros    |
| `feedback/`     | Alertas, toasts, carregamento, estado vazio e uploads |
| `layout/`       | Header, sidebar, footer e casca de autenticação       |
| `headers/`      | Cabeçalhos de página                                  |
| `common/`       | Dropdown, carrossel, capa de curso, tour guiado etc.  |
| `widgets/`      | Blocos grandes de home e painéis                      |
| `dashboard/`    | Gráficos, indicadores e rankings                      |
| `buttons/`, `badges/` | Botão e selo base                               |
| `admin/`, `courses/`, `exams/`, `cart/`, `achievements/` | Componentes específicos do domínio |
| `dev/`          | Ferramentas de desenvolvimento                        |

Várias pastas têm um `index.js` para importar de um só lugar:

```js
import { DataTable, Pagination } from '@/components/tables'
import { FormInput, FormSelect } from '@/components/forms'
```

### Regras

- **Props entram, eventos saem.** O componente exibe o que recebe e avisa o pai com `emit`.
- **Lógica fica em composables.** Regra de negócio, validação e orquestração vão para `useAlgumaCoisa()`.
- **Componente não chama service.** Os dados chegam por props ou composable.
- **View é fina.** Sem `axios` e sem regra de negócio.
- **Reutilize antes de criar.** Procure na categoria correspondente antes de escrever um componente novo.

Há pontos do código atual que ainda não seguem essas regras (alguns componentes e views importam services diretamente). Trate as regras como o padrão para código novo e para refatorações.

### Exemplo

```
UsersManageView.vue        junta as peças
 ├─ useUsersData()         busca, filtra e pagina
 ├─ <DataTable />          exibe
 └─ <UserModal />          cria e edita
```

### Padrões visuais

- Modais e formulários seguem o modelo de `components/modals/UserModal.vue`, com `ModalBody`.
- Hierarquia, espaço, cor, sombras e modo escuro estão em [docs/UI_GUIDELINES.md](docs/UI_GUIDELINES.md).

---

## Usando como base de um novo projeto

1. Copie o repositório e inicie um histórico Git próprio.
2. Ajuste `name` no `package.json` e crie o `.env`.
3. Troque a marca: nome do produto (`APP_TITLE` em `src/stores/tenant.store.js` e `index.html`), textos em `src/i18n/`, logos em `public/` e cores. Procure por `Nova` no código para achar o restante.
4. Aponte `VITE_API_URL` para a sua API e adapte os `services/` ao contrato dela.
5. Revise os perfis em `src/config/userRoles.js` e as funcionalidades em `src/config/features.js`.
6. Remova o domínio de exemplo que não for usar: views, rotas, componentes, composables, stores, services, traduções e os respectivos testes.
7. Revise os dados de ambiente em `Dockerfile` e `docker_build_*.sh` (URLs, portas e caminhos).
8. Rode `npm run test:run` e `npm run build` para confirmar que nada ficou solto.

---

## Nomenclatura e testes

| Tipo       | Convenção                 | Exemplo                |
|------------|---------------------------|------------------------|
| Composable | `use` + PascalCase        | `useVideoPlayer.js`    |
| Store      | camelCase + `.store.js`   | `course.store.js`      |
| Service    | camelCase + `.service.js` | `lesson.service.js`    |
| Componente | PascalCase                | `EntityCard.vue`       |
| View       | PascalCase + `View.vue`   | `DashboardView.vue`    |
| Teste      | mesmo nome + `.test.js`   | `useVideoPlayer.test.js` |

Todo arquivo novo em `composables/`, `stores/`, `services/` ou `lib/` deve ter teste, em uma pasta `__tests__/` ao lado.

As regras completas de arquitetura e testes estão em [CLAUDE.md](CLAUDE.md).

---

## Deploy

O `Dockerfile` gera o build com Node e serve os arquivos com Nginx (`nginx.conf`). As variáveis `VITE_*` são embutidas no bundle **em tempo de build**: passe-as como `--build-arg`.

```sh
docker build --build-arg VITE_API_URL=https://sua-api.exemplo.com/api -t nova_frontend .
```
