# Imagens de marca — `public/images`

Cada marca (tenant) tem uma pasta com **dois arquivos**, e só eles:

| Arquivo | Uso |
|---|---|
| `logo.svg` (ou `.png`) | Logo principal, **feito para fundo escuro** (texto claro) |
| `icon.svg` (ou `.png`) | Símbolo/versão compacta da marca (favicon, marca d'água, avatar) |

```
public/images/
  nova/    logo.png   icon.svg
  acme/   logo.svg
  app/        imagens do app, que não são logo de marca (loading.gif, video-watermark.png)
              e o logo do Nova para fundo claro (logo-light.png)
```

Regras:
- Minúsculas, kebab-case, sem espaços nem acentos.
- SVG sempre que houver vetor. PNG só como alternativa, com fundo transparente e pelo menos 2x o tamanho de uso.
- **Não há versões alternativas** (para fundo claro, vertical etc.) por enquanto.
- **Exceção, telas do próprio app:** login, cadastro e recuperação de senha não mudam por tenant. Elas usam um par fixo:
  `app/logo-light.png` (texto preto, tema claro) e `nova/logo.png` (texto branco, tema escuro), sem base.
  O mesmo par é usado nas preferências pelo **tenant padrão** (Nova) e por tenants sem logo enviado.
- Os logos do tenant são feitos para fundo escuro, então o menu lateral, o rodapé e o tema escuro os mostram direto.
  Em **fundo claro** (as preferências no tema claro) o **logo enviado por um tenant** ganha uma sombra escura para baixo e para a direita com a classe
  `logo-on-light`. Ver `src/assets/main.css`.
- A logo e o ícone que o admin envia pelo modal de Organizações ficam no Azure (`tenants/<id>/logo_*`, `icon_*`)
  e nas colunas `logo` e `icon` da tabela `tenants`. O padrão acima vale para os arquivos do repositório, e o
  logo enviado também deve ser feito para fundo escuro.

Pendências do padrão:
- `acme/icon.svg` não existe (não há símbolo quadrado da marca). Hoje a pasta só tem `logo.svg`.
- `nova/icon.svg` é a versão compacta do logo (só a palavra "Nova"), não um símbolo quadrado.
