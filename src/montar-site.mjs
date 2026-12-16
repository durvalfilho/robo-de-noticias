// Junta a tela e os dados em publico/, pronta para o GitHub Pages.
import { cp, rm } from 'node:fs/promises';
import { RAIZ } from './arquivos.mjs';

const destino = new URL('publico/', RAIZ);
await rm(destino, { recursive: true, force: true });
await cp(new URL('site/', RAIZ), destino, { recursive: true });
for (const arquivo of ['noticias.json', 'feed.xml']) await cp(new URL(`dados/${arquivo}`, RAIZ), new URL(arquivo, destino));
console.log('Site montado em publico/.');
