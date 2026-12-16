import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAXIMO, alternar, estaSalva, lerSalvas } from '../site/salvas.js';
import { noticia } from './apoio.mjs';

test('salva e, no segundo clique, tira da lista', () => {
  const n = noticia('Uma'), salvas = alternar([], n);
  assert.ok(estaSalva(salvas, n));
  assert.deepEqual(alternar(salvas, n), []);
});

test('a última salva vem primeiro e a lista tem limite', () => {
  const cheia = Array.from({ length: MAXIMO }, (_, i) => noticia(`N${i}`));
  const r = alternar(cheia, noticia('Nova'));
  assert.equal(r.length, MAXIMO);
  assert.equal(r[0].titulo, 'Nova');
});

test('ignora dados estragados ou com link perigoso', () => {
  for (const texto of [null, '', '{', '{}', '[null]', '[{"link":"javascript:alert(1)","titulo":"x","resumo":""}]']) assert.deepEqual(lerSalvas(texto), []);
});
