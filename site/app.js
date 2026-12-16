import { alternar, estaSalva, lerSalvas } from './salvas.js';

const $ = (id) => document.getElementById(id);
const POR_PAGINA = 30, A_CADA = 10 * 60_000, UM_DIA = 86_400_000;
const simples = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

let dados = { noticias: [], fontes: [] }, mostrar = POR_PAGINA, traducoes = {};
try { traducoes = JSON.parse(localStorage.getItem('traducoes')) ?? {}; } catch { /* navegação privada */ }

let salvas = [];
try { salvas = lerSalvas(localStorage.getItem('salvas')); } catch { /* navegação privada */ }

function quando(iso) {
  const minutos = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60_000));
  if (minutos < 1) return 'agora';
  if (minutos < 60) return `há ${minutos} min`;
  if (minutos < 1440) return `há ${Math.round(minutos / 60)} h`;
  return new Date(iso).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' });
}
const textoDe = (n) => n.traducao ?? traducoes[n.link] ?? n;

// Todo texto entra com textContent: nada que venha de um feed vira HTML.
function criar(tag, texto, atributos = {}) {
  const e = Object.assign(document.createElement(tag), atributos);
  if (texto !== undefined) e.textContent = texto;
  return e;
}
const externo = (texto, href) => criar('a', texto, { href, target: '_blank', rel: 'noopener noreferrer' });

function cartao(n) {
  const { titulo, resumo } = textoDe(n), traduzida = textoDe(n) !== n;
  const li = criar('li'), corpo = criar('div'), h2 = criar('h2'), info = criar('p', undefined, { className: 'dados' });
  if (n.idioma !== 'pt' && !traduzida) corpo.lang = 'en';
  h2.append(externo(titulo, n.link));
  const hora = criar('time', quando(n.publicadaEm), { dateTime: n.publicadaEm, title: new Date(n.publicadaEm).toLocaleString('pt-BR') });
  info.lang = 'pt-BR';
  info.append(criar('b', n.fonte), hora, criar('span', n.categoria));
  if (n.idioma !== 'pt') {
    info.append(criar('span', traduzida ? 'tradução automática' : 'em inglês'));
    info.append(externo('ler em português', `https://translate.google.com/translate?sl=${encodeURIComponent(n.idioma)}&tl=pt&u=${encodeURIComponent(n.link)}`));
  }
  const salvar = criar('button', estaSalva(salvas, n) ? 'Salva' : 'Salvar', { type: 'button' });
  salvar.setAttribute('aria-pressed', estaSalva(salvas, n));
  salvar.setAttribute('aria-label', `Salvar para ler depois: ${titulo}`);
  salvar.addEventListener('click', () => {
    salvas = alternar(salvas, n);
    try { localStorage.setItem('salvas', JSON.stringify(salvas)); } catch { /* sem espaço ou navegação privada */ }
    const vendoSalvas = $('ver-salvas').getAttribute('aria-pressed') === 'true';
    if (vendoSalvas) { desenhar(); $('ver-salvas').focus(); return; }
    salvar.textContent = estaSalva(salvas, n) ? 'Salva' : 'Salvar';
    salvar.setAttribute('aria-pressed', estaSalva(salvas, n));
    contarSalvas();
  });
  info.append(salvar);
  corpo.append(h2);
  if (resumo) corpo.append(criar('p', resumo));
  corpo.append(info);
  li.append(corpo);
  if (n.imagem) {
    const img = criar('img', undefined, { alt: '', loading: 'lazy', referrerPolicy: 'no-referrer' });
    img.addEventListener('error', () => img.remove());
    img.src = n.imagem;
    li.append(img);
  }
  return li;
}

function filtradas() {
  const termos = simples($('busca').value).split(/\s+/).filter(Boolean);
  const { value: fonte } = $('fonte'), { value: categoria } = $('categoria'), { value: idioma } = $('idioma');
  const origem = $('ver-salvas').getAttribute('aria-pressed') === 'true' ? salvas : dados.noticias;
  return origem.filter((n) => {
    if ((fonte && n.fonte !== fonte) || (categoria && n.categoria !== categoria)) return false;
    if (idioma && (idioma === 'pt') !== (n.idioma === 'pt')) return false;
    const t = textoDe(n), texto = simples(`${n.titulo} ${n.resumo} ${t.titulo} ${t.resumo} ${n.fonte}`);
    return termos.every((termo) => texto.includes(termo));
  });
}

const contarSalvas = () => { $('ver-salvas').textContent = `Salvas (${salvas.length})`; };

function desenhar() {
  const lista = filtradas();
  contarSalvas();
  $('lista').replaceChildren(...lista.slice(0, mostrar).map(cartao));
  $('mais').hidden = lista.length <= mostrar;
  $('vazio').hidden = lista.length > 0;
  const vendoSalvas = $('ver-salvas').getAttribute('aria-pressed') === 'true';
  $('vazio').textContent = vendoSalvas && !salvas.length ? 'Você ainda não salvou nenhuma notícia.' : dados.noticias.length ? 'Nenhuma notícia com esses filtros. Tente outra palavra ou fonte.' : 'Ainda não há notícias. A primeira coleta pode levar alguns segundos.';
  $('traduzir').hidden = !('Translator' in self) || !lista.some((n) => n.idioma !== 'pt' && textoDe(n) === n);
}

function preencher(id, valores) {
  const campo = $(id), atual = campo.value;
  campo.replaceChildren(campo.options[0], ...[...new Set(valores)].sort((a, b) => a.localeCompare(b, 'pt-BR')).map((v) => new Option(v, v)));
  campo.value = [...campo.options].some((o) => o.value === atual) ? atual : '';
}

async function carregar() {
  try {
    const resposta = await fetch('noticias.json', { cache: 'no-cache' });
    if (resposta.status === 404) { $('situacao').textContent = 'Fazendo a primeira coleta…'; setTimeout(carregar, 4000); return desenhar(); }
    if (!resposta.ok) throw new Error(`resposta ${resposta.status}`);
    dados = await resposta.json();
    preencher('fonte', dados.noticias.map((n) => n.fonte));
    preencher('categoria', dados.noticias.map((n) => n.categoria));
    const fora = dados.fontes.filter((f) => f.foraDesde && Date.now() - Date.parse(f.foraDesde) > UM_DIA).map((f) => f.nome);
    $('situacao').textContent = `${plural(dados.noticias.length, 'notícia', 'notícias')}. Atualizado ${quando(dados.atualizadoEm)}.${fora.length ? ` Sem resposta há mais de um dia: ${fora.join(', ')}.` : ''}`;
    desenhar();
  } catch {
    $('situacao').textContent = 'Não consegui carregar as notícias. Verifique a conexão e recarregue a página.';
  }
}

$('atualizar').addEventListener('click', async ({ currentTarget: botao }) => {
  botao.disabled = true;
  botao.textContent = 'Atualizando…';
  try {
    const resposta = await fetch('api/sincronizar', { method: 'POST', headers: { 'X-Robo': '1' } });
    const r = await resposta.json();
    if (!resposta.ok) throw new Error(r.erro);
    await carregar();
    $('situacao').textContent = r.novas ? `${plural(r.novas, 'notícia nova', 'notícias novas')}.` : 'Tudo em dia: nenhuma notícia nova.';
  } catch (erro) {
    $('situacao').textContent = `Não deu para atualizar. ${erro.message}`;
  }
  botao.disabled = false;
  botao.textContent = 'Atualizar agora';
});

// Tradutor do próprio navegador: roda no computador de quem lê e não gasta token.
$('traduzir').addEventListener('click', async ({ currentTarget: botao }) => {
  botao.disabled = true;
  botao.textContent = 'Preparando o tradutor…';
  try {
    const tradutor = await Translator.create({ sourceLanguage: 'en', targetLanguage: 'pt' });
    const pendentes = filtradas().filter((n) => n.idioma === 'en' && textoDe(n) === n);
    for (const [i, n] of pendentes.entries()) {
      botao.textContent = `Traduzindo ${i + 1} de ${pendentes.length}…`;
      traducoes[n.link] = { titulo: await tradutor.translate(n.titulo), resumo: n.resumo ? await tradutor.translate(n.resumo) : '' };
    }
    const atuais = new Set(dados.noticias.map((n) => n.link));
    traducoes = Object.fromEntries(Object.entries(traducoes).filter(([link]) => atuais.has(link)));
    try { localStorage.setItem('traducoes', JSON.stringify(traducoes)); } catch { /* sem espaço ou navegação privada */ }
  } catch {
    $('situacao').textContent = 'O tradutor deste navegador não está disponível. Use o link "ler em português" em cada notícia.';
  }
  botao.disabled = false;
  botao.textContent = 'Traduzir as em inglês';
  desenhar();
});

for (const id of ['busca', 'fonte', 'categoria', 'idioma']) $(id).addEventListener('input', () => { mostrar = POR_PAGINA; desenhar(); });
$('ver-salvas').addEventListener('click', ({ currentTarget: botao }) => {
  botao.setAttribute('aria-pressed', botao.getAttribute('aria-pressed') !== 'true');
  mostrar = POR_PAGINA;
  desenhar();
});
$('mais').addEventListener('click', () => {
  const primeira = mostrar;
  mostrar += POR_PAGINA;
  desenhar();
  $('lista').children[primeira]?.querySelector('a')?.focus();
});
// O botão de coleta só existe na versão local; no site publicado quem coleta é o GitHub.
if (['localhost', '127.0.0.1'].includes(location.hostname)) {
  fetch('api/sincronizar').then((r) => { $('atualizar').hidden = !r.ok; }).catch(() => {});
}
carregar();
setInterval(carregar, A_CADA);
