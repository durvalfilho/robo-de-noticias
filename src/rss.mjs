// Gera um RSS próprio com tudo o que foi reunido, para assinar em qualquer leitor.
const esc = (s) => String(s)
  .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f￾￿]/g, '')
  .replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function gerarRss({ atualizadoEm, noticias }, endereco) {
  const itens = noticias.slice(0, 50).map((n) => {
    const { titulo, resumo } = n.traducao ?? n;
    return `<item><title>${esc(titulo)}</title><link>${esc(n.link)}</link><guid isPermaLink="true">${esc(n.link)}</guid>` +
      `<pubDate>${new Date(n.publicadaEm).toUTCString()}</pubDate><category>${esc(n.categoria)}</category><description>${esc(`${resumo} (${n.fonte})`)}</description></item>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>Notícias de programação</title><link>${esc(endereco)}</link>` +
    `<description>Notícias de programação reunidas de vários sites.</description><language>pt-BR</language><lastBuildDate>${new Date(atualizadoEm).toUTCString()}</lastBuildDate>\n${itens.join('\n')}\n</channel></rss>\n`;
}
