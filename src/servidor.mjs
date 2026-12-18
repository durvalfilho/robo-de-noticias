// Tela local com coleta automática e botão "Atualizar agora".
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { RAIZ, lerJson } from './arquivos.mjs';
import { carregarEnv, sincronizar } from './robo.mjs';

const ARQUIVOS = {
  '/': ['site/index.html', 'text/html'], '/app.js': ['site/app.js', 'text/javascript'], '/salvas.js': ['site/salvas.js', 'text/javascript'], '/estilo.css': ['site/estilo.css', 'text/css'],
  '/tokens.css': ['site/tokens.css', 'text/css'], '/tema.js': ['site/tema.js', 'text/javascript'],
  '/icone.svg': ['site/icone.svg', 'image/svg+xml'], '/noticias.json': ['dados/noticias.json', 'application/json'], '/feed.xml': ['dados/feed.xml', 'application/rss+xml'],
};

export function criarServidor({ coletar = sincronizar } = {}) {
  let emAndamento = null;
  // Dois cliques seguidos, ou o clique e o relógio juntos, viram uma coleta só.
  const coletarUmaVez = () => (emAndamento ??= coletar().finally(() => { emAndamento = null; }));

  const servidor = createServer(async (req, res) => {
    const responder = (status, corpo, tipo = 'application/json') => {
      res.writeHead(status, { 'Content-Type': `${tipo}; charset=utf-8`, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
      res.end(corpo);
    };
    try {
      if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host ?? '')) return responder(403, '{"erro":"endereço não permitido"}');
      const caminho = new URL(req.url, 'http://localhost').pathname;
      if (caminho === '/api/sincronizar') {
        if (req.method === 'GET') return responder(200, '{"disponivel":true}');
        // O cabeçalho próprio impede que outro site aberto no navegador dispare a coleta.
        if (req.method !== 'POST' || req.headers['x-robo'] !== '1') return responder(403, '{"erro":"pedido não permitido"}');
        try {
          return responder(200, JSON.stringify(await coletarUmaVez()));
        } catch (erro) {
          return responder(502, JSON.stringify({ erro: erro.message }));
        }
      }
      const arquivo = req.method === 'GET' && ARQUIVOS[caminho];
      if (!arquivo) return responder(404, '{"erro":"não encontrado"}');
      responder(200, await readFile(new URL(arquivo[0], RAIZ)), arquivo[1]);
    } catch (erro) {
      responder(erro.code === 'ENOENT' ? 404 : 500, '{"erro":"arquivo indisponível"}');
    }
  });
  return { servidor, coletarUmaVez };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  carregarEnv();
  const porta = Number(process.env.PORT) || 3131;
  const intervalo = (await lerJson('config.json')).intervaloEmMinutos * 60_000;
  const { servidor, coletarUmaVez } = criarServidor();
  const rodar = () => coletarUmaVez()
    .then((r) => console.log(`${new Date().toLocaleTimeString('pt-BR')}  ${r.novas} novas, ${r.total} no total.`))
    .catch((erro) => console.error(erro.message));
  servidor.on('error', (erro) => {
    console.error(erro.code === 'EADDRINUSE' ? `A porta ${porta} já está em uso. Tente: PORT=3132 npm start` : erro.message);
    process.exit(1);
  });
  servidor.listen(porta, '127.0.0.1', async () => {
    console.log(`Abra http://localhost:${porta}  (Ctrl + C para parar)`);
    const ultima = Date.parse((await lerJson('dados/noticias.json', null))?.atualizadoEm ?? 0) || 0;
    if (Date.now() - ultima > intervalo) await rodar();
    setInterval(rodar, intervalo);
  });
}
