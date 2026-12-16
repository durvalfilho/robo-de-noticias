import { test } from 'node:test';
import assert from 'node:assert/strict';
import { traduzir } from '../src/traducao.mjs';
import { noticia, silencio } from './apoio.mjs';

const limites = { porRodada: 10, porDia: 30 }, hoje = '2026-12-15';
const ia = { chave: 'chave-de-teste', modelo: 'm', hoje, avisar: silencio };
const responder = (conteudo) => async () => Response.json({ choices: [{ message: { content: conteudo } }] });
const proibido = async () => { throw new Error('não deveria chamar a IA'); };
const en = (extra) => noticia('New release', { idioma: 'en', ...extra });

test('sem chave, só em português ou já traduzida: zero pedidos à IA', async () => {
  assert.equal((await traduzir([en()], limites, null, { hoje, buscar: proibido })).traduzidas, 0);
  const prontas = [noticia('Em português'), en({ traducao: { titulo: 'x', resumo: '' } }), en({ tentativas: 2 })];
  assert.deepEqual((await traduzir(prontas, limites, null, { ...ia, buscar: proibido })).noticias, prontas);
});

test('traduz várias em um pedido só, com a chave fora da URL', async () => {
  const pedidos = [];
  const buscar = async (url, opcoes) => { pedidos.push({ url, opcoes }); return responder('```json\n[{"id":0,"titulo":"Um","resumo":"a"},{"id":1,"titulo":"Dois","resumo":"b"}]\n```')(); };
  const r = await traduzir([en(), noticia('Nada a fazer'), en()], limites, null, { ...ia, buscar });
  assert.equal(pedidos.length, 1);
  assert.ok(!pedidos[0].url.includes(ia.chave));
  assert.deepEqual(r.noticias.map((n) => n.traducao?.titulo), ['Um', undefined, 'Dois']);
  assert.deepEqual(r.uso, { dia: hoje, total: 2 });
});

test('respeita o limite diário e zera no dia seguinte', async () => {
  assert.equal((await traduzir([en()], limites, { dia: hoje, total: 30 }, { ...ia, buscar: proibido })).traduzidas, 0);
  const r = await traduzir([en()], limites, { dia: '2026-12-14', total: 30 }, { ...ia, buscar: responder('[{"id":0,"titulo":"Ok","resumo":""}]') });
  assert.equal(r.traduzidas, 1);
});

test('se a IA falhar, conta a tentativa e mantém o original', async () => {
  for (const buscar of [responder('não sei'), responder('[{"id":99,"titulo":"x"}]'), async () => new Response('', { status: 429 })]) {
    const r = await traduzir([en()], limites, null, { ...ia, buscar });
    assert.equal(r.noticias[0].traducao, undefined);
    assert.equal(r.noticias[0].tentativas, 1);
  }
});
