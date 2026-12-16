import { readFileSync } from 'node:fs';

export const exemplo = (nome) => readFileSync(new URL(`exemplos/${nome}`, import.meta.url), 'utf8');
export const feed = (extra = {}) => ({ nome: 'Teste', url: 'https://exemplo.test/rss', categoria: 'Geral', idioma: 'pt', ativo: true, ...extra });
export const agora = Date.parse('2026-12-15T12:00:00Z');
export const config = { tempoLimiteEmSegundos: 10, diasGuardados: 30, maximoDeNoticias: 100, maximoPorFonte: 50, maximoEmOutrosIdiomas: 40, traducao: { porRodada: 10, porDia: 30 } };
let id = 0;
export const noticia = (titulo, extra = {}) => ({ titulo, resumo: '', link: `https://exemplo.test/${++id}`, imagem: null, fonte: `F${id}`, categoria: 'Geral', idioma: 'pt', publicadaEm: '2026-12-15T10:00:00.000Z', ...extra });
export const silencio = () => {};
