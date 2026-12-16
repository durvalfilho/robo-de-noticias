import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rodada } from '../src/robo.mjs';
import { gerarRss } from '../src/rss.mjs';
import { lerFeed } from '../src/feed.mjs';
import { criarServidor } from '../src/servidor.mjs';
import { agora, config, exemplo, feed, noticia, silencio } from './apoio.mjs';

const boa = feed({ nome: 'Boa', url: 'https://boa.test/rss' }), caiu = feed({ nome: 'Caiu', url: 'https://caiu.test/rss' });
const buscar = async (url) => { if (url.includes('caiu')) throw new Error('sem conexão'); return new Response(exemplo('rss.xml'), { headers: { etag: '"1"' } }); };
const opcoes = { buscar, agora, avisar: silencio };

test('um site fora do ar não atrapalha os outros', async () => {
  const r = await rodada({ feeds: [boa, caiu, feed({ nome: 'Desligada', ativo: false })], config }, opcoes);
  assert.deepEqual(r.edicao.fontes.map((f) => [f.nome, f.ok]), [['Boa', true], ['Caiu', false]]);
  assert.deepEqual(r.resultado, { novas: 1, total: 1, traduzidas: 0 });
});

test('a segunda rodada não traz nada repetido', async () => {
  const feeds = [boa], primeira = await rodada({ feeds, config }, opcoes);
  const segunda = await rodada({ feeds, config, anterior: primeira.edicao, estado: primeira.estado }, opcoes);
  assert.deepEqual(segunda.resultado, { novas: 0, total: 1, traduzidas: 0 });
});

test('só usa a marca de visita se ainda tem as notícias daquela fonte', async () => {
  const vistos = [];
  const espiar = async (url, o) => { vistos.push(o.headers['If-None-Match']); return buscar(url); };
  const primeira = await rodada({ feeds: [boa], config }, opcoes);
  await rodada({ feeds: [boa], config, anterior: primeira.edicao, estado: primeira.estado }, { ...opcoes, buscar: espiar });
  await rodada({ feeds: [boa], config, anterior: null, estado: primeira.estado }, { ...opcoes, buscar: espiar });
  assert.deepEqual(vistos, ['"1"', undefined]);
});

test('guarda desde quando a fonte está fora e limpa quando ela volta', async () => {
  const feeds = [boa, caiu], umaHora = 3_600_000;
  const primeira = await rodada({ feeds, config }, opcoes);
  const desde = (r) => r.edicao.fontes.map((f) => f.foraDesde);
  assert.deepEqual(desde(primeira), [undefined, '2026-12-15T12:00:00.000Z']);
  const segunda = await rodada({ feeds, config, anterior: primeira.edicao }, { ...opcoes, agora: agora + umaHora });
  assert.deepEqual(desde(segunda), [undefined, '2026-12-15T12:00:00.000Z']);
  const voltou = async () => new Response(exemplo('rss.xml'));
  const terceira = await rodada({ feeds, config, anterior: segunda.edicao }, { ...opcoes, agora: agora + 2 * umaHora, buscar: voltou });
  assert.deepEqual(desde(terceira), [undefined, undefined]);
});

test('se todos caírem, avisa em vez de apagar o que havia', async () => {
  await assert.rejects(rodada({ feeds: [caiu], config }, opcoes), /foram mantidas/);
});

test('o RSS gerado pode ser lido de volta', () => {
  const n = noticia('A & B <c>', { resumo: 'x\u0007y' });
  const [lida] = lerFeed(gerarRss({ atualizadoEm: new Date(agora).toISOString(), noticias: [n] }, 'https://s.test/'), feed());
  assert.equal(lida.titulo, 'A & B');
  assert.equal(lida.link, n.link);
});

test('servidor: cliques juntos viram uma coleta, e outro site não consegue disparar', async () => {
  let coletas = 0;
  const { servidor } = criarServidor({ coletar: async () => { coletas++; await new Promise((r) => setTimeout(r, 50)); return { novas: 0, total: 0 }; } });
  await new Promise((r) => servidor.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${servidor.address().port}`;
  try {
    const pedir = (headers) => fetch(`${url}/api/sincronizar`, { method: 'POST', headers });
    assert.deepEqual((await Promise.all([pedir({ 'X-Robo': '1' }), pedir({ 'X-Robo': '1' })])).map((r) => r.status), [200, 200]);
    assert.equal(coletas, 1);
    assert.equal((await pedir({})).status, 403);
    assert.equal((await fetch(`${url}/.env`)).status, 404);
    assert.equal((await fetch(`${url}/..%2f.env`)).status, 404);
  } finally {
    servidor.close();
  }
});
