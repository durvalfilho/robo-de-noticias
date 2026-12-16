// Notícias salvas para ler depois. Guarda uma cópia, porque a original sai da lista com o tempo.
export const MAXIMO = 200;

export function lerSalvas(texto) {
  try {
    const lista = JSON.parse(texto);
    return Array.isArray(lista) ? lista.filter((n) => /^https?:\/\//.test(n?.link) && typeof n.titulo === 'string' && typeof n.resumo === 'string') : [];
  } catch {
    return [];
  }
}

export const estaSalva = (salvas, noticia) => salvas.some((n) => n.link === noticia.link);

export function alternar(salvas, noticia) {
  return estaSalva(salvas, noticia) ? salvas.filter((n) => n.link !== noticia.link) : [noticia, ...salvas].slice(0, MAXIMO);
}
