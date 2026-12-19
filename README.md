# Robô de notícias

Reúne notícias de programação de vários sites, em português, e atualiza sozinho de hora em hora.

## Como rodar

Precisa do [Node.js 22](https://nodejs.org) ou mais novo.

```bash
npm ci
npm start
```

Abra http://localhost:3131. Enquanto estiver aberto, ele coleta a cada hora. O botão **Atualizar agora** coleta na mesma hora.

| Comando | O que faz |
|---|---|
| `npm run coletar` | Faz uma coleta e mostra o resultado |
| `npm test` | Roda os testes |
| `npm run site` | Monta a versão para publicar em `publico/` |

## Escolher as fontes

Edite o `feeds.json`:

```json
{ "nome": "Diolinux", "url": "https://diolinux.com.br/feed", "categoria": "Linux", "idioma": "pt", "ativo": true }
```

- `ativo`: use `false` para desligar sem apagar.
- `somente`: aceita só notícias com uma dessas palavras. Útil para sites gerais.
- `ignorar`: descarta títulos com uma dessas palavras.

Intervalo, limites e dias guardados ficam no `config.json`.

## Ler depois

O botão **Salvar** guarda a notícia no próprio navegador, sem conta. **Salvas** mostra a lista, mesmo depois que a notícia sai da página.

## Notícias em inglês

1. **Pelo navegador:** em navegadores com tradutor embutido, como o Chrome no computador, o botão **Traduzir** faz tudo sem custo.
2. **Pelo Google Tradutor:** cada notícia tem o link "ler em português".
3. **Por IA, opcional:** com uma chave da OpenAI no `.env`, só notícias novas em inglês são traduzidas, uma vez cada, com limite por dia.

Sem chave, nenhum token é gasto.

## Como funciona

```
feeds.json → busca → filtro → junção sem repetir → tradução → tela e feed.xml
```

- **Economia:** pergunta a cada site se algo mudou e só baixa quando mudou.
- **Sem repetição:** o link identifica a notícia, e títulos muito parecidos de sites diferentes contam como um.
- **Falhas isoladas:** se um site cai, os outros seguem. Se todos caem, as notícias anteriores ficam. A tela avisa quando uma fonte passa mais de um dia sem responder.
- **Segurança:** nada que vem de um feed é tratado como HTML na tela.

## Aparência

Cores, tamanhos e espaços ficam em `site/tokens.css`. Os mesmos valores estão em `site/tokens.json`, no formato padrão do W3C, para ferramentas como o Figma. Um teste avisa se os dois ficarem diferentes. As decisões e as referências estão em [docs/DESIGN-SYSTEM.md](docs/DESIGN-SYSTEM.md).

## Publicar de graça

O GitHub Pages hospeda a tela, e o GitHub Actions coleta de hora em hora, sem criar commits. Em **Settings → Pages**, escolha **GitHub Actions** em "Source".

O GitHub pode atrasar a rodada em alguns minutos e, em repositórios públicos, pausa o agendamento após 60 dias sem atividade. Para voltar, reative na aba **Actions**.

## Limites conhecidos

- Títulos parecidos só são reconhecidos no mesmo idioma.
- Notícia sem data no feed é descartada.

As notícias pertencem aos sites de origem. Aqui ficam só o título, um trecho curto e o link.
