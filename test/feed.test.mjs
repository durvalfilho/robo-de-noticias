import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buscarFeed, lerFeed, normalizarLink } from '../src/feed.mjs';
import { exemplo, feed } from './apoio.mjs';

test('lê RSS: limpa HTML, pega a imagem e ignora a legenda da foto', () => {
  assert.deepEqual(lerFeed(exemplo('rss.xml'), feed())[0], {
    titulo: 'Biblioteca nova & gratuita para Python', link: 'https://exemplo.test/python?id=7', resumo: 'Roda em qualquer sistema.',
    imagem: 'https://exemplo.test/foto.jpg', publicadaEm: '2026-12-14T10:00:00.000Z', fonte: 'Teste', categoria: 'Geral', idioma: 'pt',
  });
});

test('lê Atom: usa o link da página e descarta imagem sem https', () => {
  const [n] = lerFeed(exemplo('atom.xml'), feed());
  assert.equal(n.link, 'https://exemplo.test/editor');
  assert.equal(n.titulo, 'Nova versão do editor');
  assert.equal(n.resumo, 'Mais rápido.');
  assert.equal(n.imagem, null);
});

test('descarta link perigoso e tira rastreadores', () => {
  assert.ok(!lerFeed(exemplo('rss.xml'), feed()).some((n) => n.titulo === 'Link perigoso'));
  assert.equal(normalizarLink('https://a.test/x?utm_medium=rss&b=1#c'), 'https://a.test/x?b=1');
});

test('aproveita o que der de um XML quebrado', () => {
  assert.equal(lerFeed('<rss><channel><item><title>Boa & simples</title><link>https://a.test/1</link></item><item><title>Cortada', feed()).length, 1);
});

test('se nada mudou (304), não baixa de novo', async () => {
  let enviados;
  const buscar = async (_, { headers }) => { enviados = headers; return new Response(null, { status: 304 }); };
  const r = await buscarFeed(feed(), { buscar, visita: { etag: '"abc"' } });
  assert.equal(enviados['If-None-Match'], '"abc"');
  assert.deepEqual(r, { noticias: [], visita: { etag: '"abc"' } });
});

test('recusa resposta com erro ou que não é feed', async () => {
  await assert.rejects(buscarFeed(feed(), { buscar: async () => new Response('', { status: 503 }) }), /503/);
  await assert.rejects(buscarFeed(feed(), { buscar: async () => new Response('<html>bloqueado</html>') }), /não é um feed/);
});
