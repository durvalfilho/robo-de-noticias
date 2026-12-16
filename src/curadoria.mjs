// Decide o que entra e junta com o que já estava salvo, sem repetir.
const DIA = 86_400_000;
const palavras = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];

// Compara palavras inteiras: "api" não pode casar com "capivara".
export function contemTermo(texto, termo) {
  return ` ${palavras(texto).join(' ')} `.includes(` ${palavras(termo).join(' ')} `);
}

export function aceitar(noticia, feed) {
  const texto = `${noticia.titulo} ${noticia.resumo}`;
  if (feed.ignorar?.some((t) => contemTermo(noticia.titulo, t))) return false;
  return !feed.somente?.length || feed.somente.some((t) => contemTermo(texto, t));
}

export function saoParecidas(a, b, limite = 0.6) {
  const filtrar = (t) => new Set(palavras(t).filter((p) => p.length > 2));
  const x = filtrar(a), y = filtrar(b);
  const comuns = [...x].filter((p) => y.has(p)).length, total = x.size + y.size - comuns;
  return comuns >= 3 && comuns / total >= limite;
}

export function mesclar(salvas, recebidas, config, agora = Date.now()) {
  const porLink = new Map(salvas.map((n) => [n.link, n]));
  const recente = (n) => {
    const idade = agora - Date.parse(n.publicadaEm ?? '');
    return idade <= config.diasGuardados * DIA && idade >= -DIA / 24; // sem data vira NaN e fica de fora
  };

  for (const nova of recebidas.filter(recente)) {
    const antiga = porLink.get(nova.link);
    if (antiga) {
      // Mantém a tradução já paga, a menos que o título tenha mudado.
      const { traducao, tentativas } = antiga.titulo === nova.titulo ? antiga : {};
      porLink.set(nova.link, { ...nova, publicadaEm: antiga.publicadaEm, ...(traducao && { traducao }), ...(tentativas && { tentativas }) });
      continue;
    }
    const repetida = [...porLink.values()].some((n) => n.fonte !== nova.fonte
      && Math.abs(Date.parse(n.publicadaEm) - Date.parse(nova.publicadaEm)) < 3 * DIA && saoParecidas(n.titulo, nova.titulo));
    if (!repetida) porLink.set(nova.link, nova);
  }

  const porFonte = new Map();
  let outrosIdiomas = 0;
  return [...porLink.values()]
    .filter(recente)
    .sort((a, b) => Date.parse(b.publicadaEm) - Date.parse(a.publicadaEm))
    .filter((n) => {
      const usadas = porFonte.get(n.fonte) ?? 0;
      if (usadas >= config.maximoPorFonte || (n.idioma !== 'pt' && outrosIdiomas >= config.maximoEmOutrosIdiomas)) return false;
      porFonte.set(n.fonte, usadas + 1);
      if (n.idioma !== 'pt') outrosIdiomas++;
      return true;
    })
    .slice(0, config.maximoDeNoticias);
}
