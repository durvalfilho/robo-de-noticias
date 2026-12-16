// Lê e grava os arquivos do projeto.
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';

export const RAIZ = new URL('../', import.meta.url);

export async function lerJson(caminho, padrao) {
  try {
    return JSON.parse(await readFile(new URL(caminho, RAIZ), 'utf8'));
  } catch (erro) {
    if (padrao !== undefined && (erro.code === 'ENOENT' || erro instanceof SyntaxError)) return padrao;
    throw new Error(`Não consegui ler ${caminho}: ${erro.message}`);
  }
}

// Grava em um arquivo temporário e renomeia: quem lê nunca vê o conteúdo pela metade.
export async function gravar(caminho, conteudo) {
  const destino = new URL(caminho, RAIZ), temporario = new URL(`${caminho}.tmp`, RAIZ);
  await mkdir(new URL('./', destino), { recursive: true });
  await writeFile(temporario, conteudo);
  await rename(temporario, destino);
}
