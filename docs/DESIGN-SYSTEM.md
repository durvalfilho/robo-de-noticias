# Design system

Objetivo: achar uma notícia útil em poucos segundos, no computador ou no celular.

## Referências

Estudamos estes projetos e aproveitamos as ideias. Nenhum código foi copiado.

| Projeto | O que inspirou |
|---|---|
| [Open Props](https://github.com/argyleink/open-props) | Tokens como variáveis CSS, sem ferramenta extra |
| [Primer Primitives](https://github.com/primer/primitives), do GitHub | Nomes pela função ("texto de apoio"), não pela cor |
| [Radix Colors](https://github.com/radix-ui/colors) | Cada cor nasce em par, para o tema claro e o escuro |
| [Miniflux](https://github.com/miniflux/v2) | Leitor de RSS sem distração, com foco no texto |

## Decisões

| Antes | Agora | Por quê |
|---|---|---|
| Cada notícia em uma caixa | Lista com linhas finas | Cabe mais notícia na tela |
| Lista única | Grupos por dia | Mostra logo o que é de hoje |
| Categoria em menu | Botões à vista | Um toque em vez de três |
| Tema só do sistema | Automático, claro ou escuro | Quem lê escolhe |
| Cores espalhadas no CSS | `site/tokens.css` | Muda em um lugar só |

## Tokens

- **Cores:** `fundo`, `superficie`, `superficie-forte`, `linha`, `contorno`, `texto`, `texto-apoio`, `destaque` e `sobre-destaque`.
- **Espaços:** de `--espaco-1` a `--espaco-6`.
- **Texto:** `p`, `m`, `g` e `xg`.

## Regras

1. Cor só entra pelo `tokens.css`. Um teste impede cor solta no `estilo.css`.
2. Toda cor tem versão clara e escura, com o contraste mínimo da WCAG AA. Outro teste confere.
3. O vermelho marca o que é ação, fonte ou escolha ativa. Não é enfeite.
4. Os controles principais têm pelo menos 44 pixels de altura, para o toque no celular.
