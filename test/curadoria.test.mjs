import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aceitar, contemTermo, mesclar, saoParecidas } from '../src/curadoria.mjs';
import { agora, config, feed, noticia } from './apoio.mjs';

test('procura palavras inteiras, com ou sem acento', () => {
  assert.equal(contemTermo('Capivara vira mascote', 'api'), false);
  assert.equal(contemTermo('Aula de programacao', 'programação'), true);
});

test('filtra por assunto quando a fonte é geral', () => {
  assert.equal(aceitar(noticia('Novo celular dobrável'), feed({ somente: ['python'] })), false);
  assert.equal(aceitar(noticia('Python 4 a caminho'), feed({ somente: ['python'] })), true);
  assert.equal(aceitar(noticia('Pitch: meu app'), feed({ ignorar: ['pitch'] })), false);
});

test('nunca duplica o mesmo link e atualiza o texto', () => {
  const a = noticia('Antes'), r = mesclar([a], [{ ...a, titulo: 'Depois' }], config, agora);
  assert.deepEqual(r.map((n) => n.titulo), ['Depois']);
});

test('mantém a tradução já feita enquanto o título não muda', () => {
  const a = noticia('New release', { idioma: 'en', traducao: { titulo: 'Nova versão', resumo: '' } });
  const { traducao, ...recebida } = a;
  assert.deepEqual(mesclar([a], [recebida], config, agora)[0].traducao, traducao);
  assert.equal(mesclar([a], [{ ...recebida, titulo: 'Other' }], config, agora)[0].traducao, undefined);
});

test('o mesmo fato em dois sites entra uma vez só', () => {
  assert.ok(saoParecidas('GitHub libera agente para todos os planos', 'GitHub libera agente para todos os planos pagos'));
  assert.ok(!saoParecidas('Node.js 26.15.0', 'Node.js 24.24.0'));
  assert.equal(mesclar([], [noticia('GitHub libera agente para todos os planos'), noticia('GitHub libera agente para todos os planos hoje')], config, agora).length, 1);
});

test('descarta velhas, sem data e do futuro; mostra as recentes primeiro', () => {
  const r = mesclar([], [
    noticia('Velha', { publicadaEm: '2026-10-01T00:00:00Z' }), noticia('Sem data', { publicadaEm: null }), noticia('Futura', { publicadaEm: '2027-01-01T00:00:00Z' }),
    noticia('Ontem', { publicadaEm: '2026-12-14T10:00:00Z' }), noticia('Hoje'),
  ], config, agora);
  assert.deepEqual(r.map((n) => n.titulo), ['Hoje', 'Ontem']);
});

test('limita notícias em inglês, com prioridade para as em português', () => {
  const lista = [noticia('One', { idioma: 'en' }), noticia('Two', { idioma: 'en' }), noticia('Uma'), noticia('Duas')];
  const r = mesclar([], lista, { ...config, maximoEmOutrosIdiomas: 1 }, agora);
  assert.equal(r.filter((n) => n.idioma === 'en').length, 1);
  assert.equal(r.filter((n) => n.idioma === 'pt').length, 2);
});
