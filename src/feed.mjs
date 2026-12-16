// Baixa um feed RSS 2.0 ou Atom e devolve as notícias em um formato único.
import sax from 'sax';

const ENTIDADES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', hellip: '…', ndash: '–', mdash: '—', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”' };
const LIMITE_DE_BYTES = 8_000_000;

function trocarEntidades(texto) {
  return texto.replace(/&(#x?[\da-f]+|\w+);/gi, (tudo, e) => {
    if (e[0] !== '#') return ENTIDADES[e.toLowerCase()] ?? tudo;
    const codigo = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
    return codigo > 0 && codigo <= 0x10ffff ? String.fromCodePoint(codigo) : ' ';
  });
}

export function limparTexto(html) {
  const semTags = String(html ?? '').replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ');
  return trocarEntidades(semTags).replace(/\s+/g, ' ').replace(/ ([.,;:!?])/g, '$1').trim();
}

// O link identifica a notícia. Tira rastreadores e âncora para o mesmo texto não entrar duas vezes.
export function normalizarLink(valor, base) {
  try {
    const url = new URL(trocarEntidades(String(valor).trim()), base);
    if (!['http:', 'https:'].includes(url.protocol)) return null;
    url.hash = '';
    for (const p of [...url.searchParams.keys()]) if (/^(utm_|fbclid$|gclid$)/i.test(p)) url.searchParams.delete(p);
    return url.href;
  } catch {
    return null;
  }
}

function dataIso(valor) {
  const data = new Date(valor);
  return valor && !Number.isNaN(data.getTime()) ? data.toISOString() : null;
}

function cortar(texto, limite) {
  if (texto.length <= limite) return texto;
  const corte = texto.slice(0, limite), espaco = corte.lastIndexOf(' ');
  return `${corte.slice(0, espaco > 0 ? espaco : limite)}…`;
}

export function lerFeed(xml, feed) {
  const parser = sax.parser(false, { lowercase: true });
  const noticias = [], pilha = [];
  let item = null;

  parser.onopentag = ({ name, attributes: a }) => {
    pilha.push(name);
    if (name === 'item' || name === 'entry') { item = { nivel: pilha.length }; return; }
    if (!item) return;
    // No Atom, o endereço vem no atributo href.
    if (name === 'link' && a.href && (a.rel ?? 'alternate') === 'alternate') item.link ??= a.href;
    const ehImagem = name === 'media:thumbnail'
      || (name === 'media:content' && (a.medium === 'image' || a.type?.startsWith('image/') || /\.(jpe?g|png|webp|avif)(\?|$)/i.test(a.url ?? '')))
      || (name === 'enclosure' && a.type?.startsWith('image/'));
    if (ehImagem) item.imagem ??= a.url;
  };
  const texto = (valor) => {
    // Só filhos diretos da notícia: evita confundir o título com a legenda de uma foto.
    if (!item || pilha.length !== item.nivel + 1) return;
    const campo = pilha.at(-1);
    if (campo === 'link' && !valor.trim()) return;
    item[campo] = (item[campo] ?? '') + valor;
  };
  parser.ontext = texto;
  parser.oncdata = texto;
  parser.onclosetag = (nome) => {
    pilha.pop();
    if (!item || (nome !== 'item' && nome !== 'entry')) return;
    const corpo = item.description ?? item.summary ?? item['content:encoded'] ?? item.content ?? '';
    const titulo = cortar(limparTexto(item.title), 200);
    const link = normalizarLink(item.link ?? item.guid, feed.url);
    const naPagina = /<img[^>]+src=["']([^"']+)/i.exec(item['content:encoded'] ?? corpo)?.[1];
    const imagem = normalizarLink(item.imagem ?? naPagina ?? '', link ?? feed.url);
    if (titulo && link) {
      noticias.push({
        titulo, link,
        resumo: cortar(limparTexto(corpo), 240),
        imagem: (item.imagem ?? naPagina) && imagem?.startsWith('https:') ? imagem : null,
        publicadaEm: dataIso(item.pubdate ?? item.published ?? item.updated ?? item['dc:date']),
        fonte: feed.nome, categoria: feed.categoria, idioma: feed.idioma,
      });
    }
    item = null;
  };
  // XML com erro é comum em feeds: aproveita o que der para ler.
  parser.onerror = () => parser.resume();
  parser.write(xml).close();
  return noticias;
}

// Pergunta ao site se algo mudou desde a última visita. Se não mudou, ele responde 304 e nada é baixado.
export async function buscarFeed(feed, { buscar = fetch, segundos = 10, visita = {} } = {}) {
  const headers = { 'User-Agent': 'robo-de-noticias/2.0', Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml' };
  if (visita.etag) headers['If-None-Match'] = visita.etag;
  if (visita.modificado) headers['If-Modified-Since'] = visita.modificado;
  const resposta = await buscar(feed.url, { headers, signal: AbortSignal.timeout(segundos * 1000) });
  if (resposta.status === 304) return { noticias: [], visita };
  if (!resposta.ok) throw new Error(`resposta ${resposta.status}`);
  const xml = await resposta.text();
  if (xml.length > LIMITE_DE_BYTES) throw new Error('feed grande demais');
  if (!/<(rss|feed|rdf:RDF)[\s>]/i.test(xml.slice(0, 5000))) throw new Error('a resposta não é um feed');
  return {
    noticias: lerFeed(xml, feed),
    visita: { etag: resposta.headers.get('etag') ?? undefined, modificado: resposta.headers.get('last-modified') ?? undefined },
  };
}
