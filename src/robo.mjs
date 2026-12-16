// Uma rodada completa: buscar, filtrar, juntar com o que já existe e traduzir o que for novo.
import { buscarFeed } from './feed.mjs';
import { aceitar, mesclar } from './curadoria.mjs';
import { traduzir } from './traducao.mjs';
import { gravar, lerJson } from './arquivos.mjs';
import { gerarRss } from './rss.mjs';

export async function rodada({ feeds, config, anterior, estado }, { buscar = fetch, agora = Date.now(), chave, modelo, avisar = console.warn } = {}) {
  const ativos = feeds.filter((f) => f.ativo);
  if (!ativos.length) throw new Error('Nenhuma fonte ativa em feeds.json.');
  const nomes = new Set(ativos.map((f) => f.nome));
  const salvas = (anterior?.noticias ?? []).filter((n) => nomes.has(n.fonte));
  const comNoticias = new Set(salvas.map((n) => n.fonte));

  const respostas = await Promise.allSettled(ativos.map((f) => buscarFeed(f, {
    buscar, segundos: config.tempoLimiteEmSegundos,
    // Sem notícia salva dessa fonte, precisa baixar tudo de novo.
    visita: comNoticias.has(f.nome) ? estado?.visitas?.[f.url] : undefined,
  })));

  const visitas = {}, fontes = [], recebidas = [];
  respostas.forEach((r, i) => {
    const feed = ativos[i], ok = r.status === 'fulfilled';
    // Guarda desde quando a fonte não responde, para a tela separar uma falha rápida de um site parado.
    const antes = anterior?.fontes?.find((f) => f.nome === feed.nome);
    const foraDesde = ok ? undefined : antes?.foraDesde ?? new Date(agora).toISOString();
    fontes.push({ nome: feed.nome, categoria: feed.categoria, ok, ...(foraDesde && { foraDesde }) });
    if (ok) {
      visitas[feed.url] = r.value.visita;
      recebidas.push(...r.value.noticias.filter((n) => aceitar(n, feed)));
    } else {
      visitas[feed.url] = estado?.visitas?.[feed.url];
      avisar(`Fonte fora do ar: ${feed.nome} (${r.reason.message})`);
    }
  });
  // Melhor manter a edição anterior do que fingir que atualizou.
  if (fontes.every((f) => !f.ok)) throw new Error('Nenhuma fonte respondeu. As notícias anteriores foram mantidas.');

  const jaTinha = new Set(salvas.map((n) => n.link));
  const juntas = mesclar(salvas, recebidas, config, agora);
  const { noticias, uso, traduzidas } = await traduzir(juntas, config.traducao, estado?.traducao, { chave, modelo, buscar, avisar, hoje: new Date(agora).toISOString().slice(0, 10) });
  return {
    edicao: { atualizadoEm: new Date(agora).toISOString(), fontes, noticias },
    estado: { visitas, traducao: uso },
    resultado: { novas: noticias.filter((n) => !jaTinha.has(n.link)).length, total: noticias.length, traduzidas },
  };
}

export async function sincronizar({ buscar, avisar } = {}) {
  const [feeds, config, anterior, estado] = await Promise.all([
    lerJson('feeds.json'), lerJson('config.json'), lerJson('dados/noticias.json', null), lerJson('dados/estado.json', null),
  ]);
  const { OPENAI_API_KEY: chave, OPENAI_MODEL: modelo, SITE_URL } = process.env;
  const r = await rodada({ feeds, config, anterior, estado }, { chave, modelo, ...(buscar && { buscar }), ...(avisar && { avisar }) });
  await gravar('dados/noticias.json', JSON.stringify(r.edicao));
  await gravar('dados/feed.xml', gerarRss(r.edicao, SITE_URL || 'http://localhost:3131/'));
  await gravar('dados/estado.json', JSON.stringify(r.estado));
  return r.resultado;
}

export function carregarEnv() {
  try { process.loadEnvFile(); } catch { /* o arquivo .env é opcional */ }
}
