# UI_GUIDELINES.md — Boas práticas de interface do Nova Frontend

Padrões visuais que usamos nas telas mais recentes (cartão de curso, catálogo com filtros, capas 16:9, modais, modo escuro), organizados segundo o livro *Refactoring UI* (Adam Wathan e Steve Schoger). Cada regra traz o capítulo de origem e, quando existe, **onde ela já aparece no código**.

Complementa o [CLAUDE.md](../CLAUDE.md): lá ficam arquitetura, testes e o padrão de modais; aqui ficam as decisões **visuais**. Em caso de conflito sobre modais e capas, vale o CLAUDE.md.

> Regra de ouro do livro: **decida por sistemas, não por pixels.** Antes de escolher um valor, procure se ele já existe na escala (espaço, fonte, cor, sombra, raio). Se não existe, o normal é usar o vizinho, não criar um novo.

---

## 1. Hierarquia (a base de tudo)

Nem todo elemento é igual: o que importa aparece, o resto recua. Uma tela com tudo em destaque parece ruidosa, mesmo com boa cor e boa fonte.

1. **Não dependa só do tamanho da fonte.** Combine tamanho, **peso** e **cor**. Texto principal mais encorpado deixa usar uma fonte moderada; texto de apoio em cinza mais suave em vez de fonte minúscula. *(Cap. "Size isn't everything")*
2. **Três tons de texto, dois pesos.**
   - Principal: `text-zinc-900` / `dark:text-zinc-50`.
   - Secundário: `text-zinc-500` / `dark:text-zinc-400`.
   - Terciário: `text-zinc-400` / `dark:text-zinc-500`.
   - Pesos: normal (400/500) e forte (`font-semibold`/`font-bold`). Não use peso abaixo de 400 em texto de interface. Para suavizar, use cor ou tamanho, não peso leve.
   - *Exemplo:* o título do curso é `font-semibold` em zinc-900; categoria, entidade e número de aulas descem de tom em [CatalogCourseCard.vue](../src/components/cards/CatalogCourseCard.vue).
3. **Destaque rebaixando o resto.** Se um item não se destaca, em vez de reforçá-lo, deixe os concorrentes mais discretos (ex.: itens inativos de um menu em cinza mais suave). *(Cap. "Emphasize by de-emphasizing")*
4. **Rótulos são o último recurso.** Muitos dados dispensam rótulo pelo formato (e-mail, telefone, preço) ou pelo contexto. Prefira juntar rótulo e valor ("12 aulas", "3 vagas restantes") a "Aulas: 12". Quando o rótulo for necessário, trate-o como apoio: menor e mais suave que o dado. *(Cap. "Labels are a last resort")*
5. **Hierarquia visual ≠ hierarquia do documento.** Use `h1`/`h2` pela semântica e estilize pelo peso real da informação. Título de seção costuma ser pequeno; se o conteúdo fala por si, o título pode até ficar só para leitor de tela (`sr-only`). *(Cap. "Separate visual hierarchy from document hierarchy")*
6. **Equilibre peso e contraste.** Ícones sólidos "pesam" ao lado de texto: deixe-os em cor mais suave. Bordas de 1px muito claras podem ganhar espessura em vez de escurecer. *(Cap. "Balance weight and contrast")*
7. **Ações também têm hierarquia.** Uma ação primária (sólida, alto contraste), as secundárias (contorno ou fundo suave) e as terciárias (estilo de link). Ação destrutiva que não é a principal da tela **não** precisa ser vermelha e grande: use o estilo secundário/terciário e deixe o vermelho forte para o diálogo de confirmação. *(Cap. "Semantics are secondary")*

---

## 2. Espaço e layout

1. **Comece com espaço demais e tire.** Quase sempre "um pouco demais" num elemento isolado vira "na medida" na tela completa. Densidade é uma decisão consciente (ex.: tabela de administração), não o padrão. *(Cap. "Start with too much white space")*
2. **Use a escala de espaçamento do Tailwind** (`1, 2, 3, 4, 6, 8, 12, 16…`). Não invente `mt-[18px]`. Valores vizinhos da escala diferem o bastante para decidir sem hesitar. *(Cap. "Establish a spacing and sizing system")*
3. **Espaço ao redor do grupo > espaço dentro dele.** Sem borda ou fundo separando, é a distância que agrupa: rótulo próximo do seu campo, título de seção mais perto do que vem depois do que do que vem antes. Evite espaçamento ambíguo. *(Cap. "Avoid ambiguous spacing")*
4. **Não preencha a tela inteira.** Se o conteúdo precisa de 600px, use 600px. Formulário estreito numa tela larga: divida em colunas (campos de um lado, texto de apoio do outro) em vez de esticar. *(Cap. "You don't have to fill the whole screen")*
5. **Grid não é religião.** Barra lateral de largura **fixa** (ex.: a de filtros), conteúdo flexível ao lado. Para cartões e diálogos, use `max-w-*` e só deixe encolher quando a tela for menor que ele. Não use porcentagem a menos que queira escala. *(Cap. "Grids are overrated")*
6. **Relativo não escala.** Tamanhos em telas pequenas não encolhem na mesma proporção: títulos grandes diminuem mais que o texto corrente, e botões grandes ganham mais folga que os pequenos. Ajuste cada propriedade com variantes responsivas (`text-2xl md:text-4xl`), não com `em` herdado. *(Cap. "Relative sizing doesn't scale")*
7. **Projete o mobile primeiro**, num canvas de ~400px, e depois adapte o que ficou apertado no desktop.

---

## 3. Tipografia

1. **Escala fixa de tamanhos.** Use as classes do Tailwind (`text-xs`, `sm`, `base`, `lg`, `xl`, `2xl`…). Evite valores soltos como `text-[11px]`; se um tamanho fora da escala for realmente necessário, comente o motivo. *(Cap. "Establish a type scale")*
2. **Fonte neutra e com vários pesos.** Fonte sem serifa e neutra para a interface; priorize famílias com muitos pesos (têm mais cuidado de desenho). Não use fontes condensadas ou de manchete para o texto da interface. *(Cap. "Use good fonts")*
3. **Linha entre 45 e 75 caracteres** em parágrafos (`max-w-prose` ou `max-w-2xl`). Parágrafo mais estreito que a área de conteúdo é normal e fica mais polido. *(Cap. "Keep your line length in check")*
4. **Alinhe pela linha de base**, não pelo centro, quando tamanhos diferentes dividem a mesma linha (`items-baseline` no flex). *(Cap. "Baseline, not center")*
5. **Entrelinha proporcional.** Texto pequeno e linhas longas pedem entrelinha maior; títulos grandes pedem entrelinha curta (`leading-tight`, `leading-snug`; o título do cartão usa `leading-snug`). *(Cap. "Line-height is proportional")*
6. **Nem todo link precisa de cor.** Em telas cheias de links, basta peso ou tom mais escuro; links secundários podem ganhar sublinhado só no hover. *(Cap. "Not every link needs a color")*
7. **Alinhamento.** Texto à esquerda; centralizado só para títulos e blocos curtos (até 2–3 linhas, como o estado vazio). **Números em tabelas à direita.** *(Cap. "Align with readability in mind")*
8. **Letter-spacing com critério.** Não mexa no padrão da fonte, exceto: títulos grandes podem apertar um pouco (`tracking-tight`) e **texto em caixa alta deve abrir** (`uppercase tracking-wider`, como nos títulos de seção do CLAUDE.md). *(Cap. "Use letter-spacing effectively")*

---

## 4. Cor

1. **Paleta definida de antemão, com vários tons.** Cinzas (8–10 tons), cor primária (5–10 tons) e cores de acento/estado (vermelho, amarelo, verde…). Não calcule tons na hora (`lighten`/`darken`/opacidade para clarear). Use só os tons da paleta. *(Caps. "You need more colors than you think" e "Define your shades up front")*
2. **Cinzas com temperatura.** Nosso cinza é o `zinc` do Tailwind (levemente frio). Use sempre ele; não misture `gray`, `slate` e `neutral` na mesma tela. *(Cap. "Greys don't have to be grey")*
3. **Degraus intermediários no escuro.** Entre `zinc-900/800/700/600` os saltos são grandes; por isso o projeto define `650`, `750` e `850` em [tailwind.config.js](../tailwind.config.js). Use-os para separar fundo, cartão e campo (ver seção 6).
4. **Texto em fundo colorido: não use cinza nem branco com opacidade.** Para reduzir contraste, escolha uma cor da mesma matiz do fundo; cinza e `text-white/60` ficam sem vida e deixam a imagem aparecer por trás do texto. *(Cap. "Don't use grey text on colored backgrounds")*
5. **Acessibilidade sem feiura.** Contraste mínimo de 4,5:1 para texto normal e 3:1 para texto grande (WCAG). Se o fundo colorido precisaria ficar muito escuro, **inverta**: texto escuro colorido sobre fundo claro da mesma cor (como em alertas e selos). *(Cap. "Accessible doesn't have to mean ugly")*
6. **Nunca use só cor para comunicar.** Estado positivo/negativo, erro, "matriculado", obrigatório: acompanhe de ícone, texto ou forma. O selo "Matriculado" do cartão tem ícone de check além do verde. *(Cap. "Don't rely on color alone")*
7. **Cores semânticas com moderação.** Verde para sucesso/gratuito/matriculado, vermelho para destruição/erro, amarelo para aviso. Sempre os mesmos tons nos dois temas (`emerald-700` no claro, `emerald-400` no escuro).

---

## 5. Profundidade: sombras e elevação

1. **A luz vem de cima.** Elementos elevados ficam mais claros no topo e projetam sombra para baixo; elementos rebaixados (campos, "poços") o contrário. Não exagere: sem realismo fotográfico. *(Cap. "Emulate a light source")*
2. **Sombra transmite elevação.** Pequena = botão/cartão em repouso; média = menu/dropdown; grande = modal. Escolha pelo **lugar do elemento no eixo Z**, não pela aparência da sombra. Use um conjunto pequeno de sombras (as utilidades `shadow-sm`, `shadow`, `shadow-md`, `shadow-lg`, `shadow-xl`). *(Cap. "Use shadows to convey elevation")*
3. **Sombra em duas partes.** Uma ampla e suave + outra curta e mais escura. Quanto mais alto o elemento, mais sutil a segunda. O cartão de curso é assim: repouso com duas sombras pequenas, hover com sombra maior e leve subida (`translateY(-2px)`). *(Cap. "Shadows can have two parts")*
4. **Sombra reage à interação.** Hover sobe (sombra maior), clique afunda (sombra menor ou nenhuma).
5. **Profundidade sem sombra.** Mais claro = mais perto, mais escuro = mais fundo; no escuro, é assim que o cartão (`zinc-750`) "sobe" da página (`zinc-800`). *(Cap. "Even flat designs can have depth")*
6. **Sobreposição** (cartão cruzando dois fundos, controles sobre imagem) cria camadas, desde que não atrapalhe leitura. **Exceção do projeto:** em capas de curso nada pode ficar por cima da imagem (seção 7).

---

## 6. Modo claro e escuro

O projeto usa `darkMode: ['class']` com variantes `dark:`. Toda tela nova nasce com os dois temas.

| Camada | Claro | Escuro |
|---|---|---|
| Fundo da página | `bg-zinc-50` | `dark:bg-zinc-800` (**não** usar `zinc-900`) |
| Cartão sobre a página | `bg-white` | `zinc-750` (`#2f2f34`); hover mais claro (`#38383d`) |
| Campo / controle sobre cartão | `bg-white` | `dark:bg-zinc-700` |
| Fundo de corpo de modal | `bg-zinc-100` | `dark:bg-zinc-850` (campos `dark:bg-zinc-700` por cima) |
| Texto principal / secundário / terciário | `zinc-900 / 500 / 400` | `zinc-50 / 400 / 500` |
| Bordas | `zinc-200` | `zinc-600/700` |

Regras:

1. **Escuro não é "inverter".** Reveja contraste, sombras (mais escuras e fortes no escuro) e superfícies; o degrau claro→escuro entre página, cartão e campo precisa continuar visível.
2. **Todo `bg-white`, `text-zinc-900` e `border-zinc-200` precisa de contrapartida `dark:`.** É a causa mais comum de bug visual (ver/1671, resolvidas no componente compartilhado `CourseCollection`).
3. **Corrija no componente compartilhado**, não em cada tela. Telas irmãs herdam o conserto.
4. **Imagens do usuário no escuro:** logo escuro sobre fundo escuro some. Use moldura clara (`bg-white` / `dark:bg-zinc-600`) ao redor do logo.
5. Confira os dois temas, em desktop e mobile, antes de pedir revisão.

---

## 7. Imagens e conteúdo enviado pelo usuário

1. **Controle forma e tamanho.** Capas sempre em **16:9** (`aspect-video` no pai) com `object-cover`; logos com `object-contain`, centralizados e sem cortar nem distorcer. Nunca altura fixa solta nem proporção da imagem original. *(Cap. "Beware user-uploaded content")*
2. **Capa sem nada por cima.** Com imagem, não há selo, logo, iniciais nem ícone sobre ela. O visual de reserva (logo/iniciais da entidade sobre a cor) só aparece sem capa ou com capa quebrada. Use [CourseCover.vue](../src/components/common/CourseCover.vue).
3. **Evite que a imagem se misture ao fundo.** Quando a imagem pode ter fundo parecido com o da tela, use uma sombra interna sutil ou borda interna semitransparente, não uma borda sólida. O cartão tem um anel interno (`course-card__ring`).
4. **Texto sobre imagem precisa de contraste consistente:** sobreposição escura, redução de contraste da imagem ou sombra de texto bem difusa. Nunca confie na foto. O cabeçalho das páginas tem gradiente por cima do banner. *(Cap. "Text needs consistent contrast")*
5. **Cada ícone tem um tamanho pretendido.** Não amplie ícones de 24px para 96px (ficam grosseiros): coloque o ícone pequeno dentro de uma forma com fundo colorido. Não reduza logos grandes para favicon. *(Cap. "Everything has an intended size")*
6. **Placeholder honesto.** Não projete com imagem de mentira esperando trocar depois. O estado "sem imagem" faz parte do desenho.

---

## 8. Acabamento

1. **Menos bordas.** Antes de colocar borda, tente: sombra suave, dois fundos de tons diferentes ou mais espaço. Se já há contraste de fundo, tire a borda. O rodapé do cartão não tem linha divisória: o espaço maior já separa. *(Cap. "Use fewer borders")*
2. **Estados vazios são prioridade.** Mensagem clara, ilustração ou ícone discreto e, quando fizer sentido, chamada para ação. Esconda filtros e abas que não servem a uma lista vazia. Use [EmptyState.vue](../src/components/feedback/EmptyState.vue). *(Cap. "Don't overlook empty states")*
3. **Turbine os padrões.** Troque marcadores por ícones, checkbox e radio com a cor da marca, links com peso. *(Cap. "Supercharge the defaults")*
4. **Bordas de acento** (topo de cartão, lado de alerta, item de menu ativo) dão cor sem exigir ilustração. *(Cap. "Add color with accent borders")*
5. **Fundos decorados com moderação:** troca de tom, gradiente leve (duas matizes a no máximo ~30° uma da outra) ou padrão de baixo contraste, sem competir com o conteúdo. *(Cap. "Decorate your backgrounds")*
6. **Não fique preso ao componente "padrão".** Um radio pode ser cartão selecionável, um dropdown pode ter seções e ícones, uma célula de tabela pode juntar duas informações com hierarquia. *(Cap. "Think outside the box")*
7. **Raio de borda consistente.** Um só estilo na interface: cartões `rounded-lg`, campos `rounded-md`, badges `rounded`. Não misture quinas retas e arredondadas. *(Cap. "Choose a personality")*
8. **Linguagem faz parte da personalidade.** Textos curtos, diretos e no mesmo tom (e traduzidos em pt/en/es).

---

## 9. Processo: como desenhar uma tela nova

1. **Comece por uma funcionalidade, não pelo layout geral.** O menu e a casca vêm depois de existirem telas reais. *(Cap. "Start with a feature, not a layout")*
2. **Detalhe vem depois.** Primeiro estrutura e hierarquia em tons de cinza; cor, ícone e sombra entram quando o resto funciona. *(Cap. "Detail comes later")*
3. **Ciclos curtos.** Desenhe a versão simples, construa de verdade, itere no que roda. Estados reais (2000 itens, erro, vazio, carregando) só aparecem na tela funcionando. *(Cap. "Don't design too much")*
4. **Seja pessimista.** Não desenhe o que ainda não será construído. A menor versão útil sempre pode ser entregue. *(Mesmo capítulo)*
5. **Limite as escolhas.** Escolha o valor vizinho da escala e compare o anterior e o seguinte em vez de ajustar pixel a pixel. *(Cap. "Limit your choices")*

---

## 10. Checklist antes de abrir o MR de uma tela

**Hierarquia**
- [ ] Há um elemento principal claro; o resto recua (cor/peso, não só tamanho).
- [ ] Texto usa no máximo três tons e dois pesos.
- [ ] Rótulos só onde o formato ou o contexto não bastam; rótulos mais suaves que o dado.
- [ ] Uma ação primária por tela; destrutiva não domina o visual.

**Espaço e texto**
- [ ] Só valores da escala (sem `[18px]`); espaço entre grupos maior que dentro do grupo.
- [ ] Parágrafos com no máximo ~75 caracteres por linha; números de tabela à direita.
- [ ] Conteúdo com `max-w-*` em vez de esticar na tela inteira.

**Cor e tema**
- [ ] Só tons do `zinc` e da paleta; estados nunca dependem só de cor.
- [ ] Contraste 4,5:1 (texto normal) / 3:1 (texto grande).
- [ ] Fundo escuro `zinc-800`, cartão `zinc-750`, campos `zinc-700`; nenhum `bg-white` sem `dark:`.
- [ ] Claro e escuro conferidos em desktop e mobile.

**Profundidade e imagens**
- [ ] Sombra pelo nível de elevação; menos bordas.
- [ ] Capas em 16:9 sem nada por cima; logos `object-contain`; estado sem imagem ou com imagem quebrada.

**Estados e acabamento**
- [ ] Carregando, vazio, erro e "sem resultado" desenhados.
- [ ] Foco por teclado visível (`focus-visible`), `aria-label` em botões só com ícone.
- [ ] Textos em pt, en e es; nada fixo em português.

---

## Referências no código

| Prática | Onde ver |
|---|---|
| Hierarquia, sombra em duas partes, hover que sobe, anel interno, dark em degraus | [CatalogCourseCard.vue](../src/components/cards/CatalogCourseCard.vue) |
| Capa 16:9 sem nada por cima, estado de reserva | [CourseCover.vue](../src/components/common/CourseCover.vue) |
| Degraus intermediários do zinc (`650`, `750`, `850`) | [tailwind.config.js](../tailwind.config.js) |
| Página de coleção com fundo, cartões e paginação no escuro | [CourseCollection.vue](../src/components/widgets/CourseCollection.vue) |
| Barra lateral fixa + conteúdo flexível; opções visíveis | `src/components/forms/FilterSidebar.vue`, `FilterOptionList.vue` |
| Corpo de modal e campos flutuantes/flat | [ModalBody.vue](../src/components/modals/ModalBody.vue) |
| Estado vazio | [EmptyState.vue](../src/components/feedback/EmptyState.vue) |

> *Refactoring UI*, Adam Wathan e Steve Schoger. Este documento resume e adapta as ideias do livro ao nosso stack (Tailwind + Vue); não substitui a leitura dele.
