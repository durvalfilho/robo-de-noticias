import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const ler = (nome) => readFileSync(new URL(`../site/${nome}`, import.meta.url), 'utf8');
const tokens = Object.fromEntries([...ler('tokens.css').matchAll(/--cor-([\w-]+): light-dark\((#\w{6}), (#\w{6})\)/g)].map(([, nome, claro, escuro]) => [nome, { claro, escuro }]));

const luz = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((soma, v, i) => soma + v * [0.2126, 0.7152, 0.0722][i], 0);
const contraste = (a, b) => { const [x, y] = [luz(a), luz(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

// Mínimos da WCAG AA: 4,5 para texto e 3 para o contorno dos controles.
const PARES = [
  ['texto', 'fundo', 4.5], ['texto', 'superficie', 4.5], ['texto', 'superficie-forte', 4.5], ['texto-apoio', 'fundo', 4.5],
  ['destaque', 'fundo', 4.5], ['sobre-destaque', 'destaque', 4.5], ['contorno', 'fundo', 3],
];
for (const tema of ['claro', 'escuro']) {
  test(`contraste suficiente no tema ${tema}`, () => {
    for (const [frente, fundo, minimo] of PARES) {
      const valor = contraste(tokens[frente][tema], tokens[fundo][tema]);
      assert.ok(valor >= minimo, `${frente} sobre ${fundo}: ${valor.toFixed(2)}, precisa de ${minimo}`);
    }
  });
}

test('o estilo usa só cores dos tokens, e todo token usado existe', () => {
  const estilo = ler('estilo.css');
  assert.doesNotMatch(estilo, /#[\da-f]{3,8}\b(?=[;\s,)])/i);
  const definidos = new Set([...ler('tokens.css').matchAll(/(--[\w-]+):/g)].map((m) => m[1]));
  for (const [, nome] of estilo.matchAll(/var\((--[\w-]+)\)/g)) assert.ok(definidos.has(nome), `${nome} não existe`);
});
