// Faz uma coleta e termina. Usado pelo GitHub Actions e para testar.
import { carregarEnv, sincronizar } from './robo.mjs';

carregarEnv();
try {
  const { novas, total, traduzidas } = await sincronizar();
  console.log(`${novas} notícias novas, ${total} no total, ${traduzidas} traduzidas com IA.`);
} catch (erro) {
  console.error(erro.message);
  process.exitCode = 1;
}
