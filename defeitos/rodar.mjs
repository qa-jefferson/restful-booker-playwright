/**
 * Testa os testes: roda a suíte contra a API local com uma mudança por vez.
 *
 * Um servidor fica entre a suíte e a API. A primeira execução não muda nada e precisa passar. Nas
 * outras, pelo menos um teste precisa falhar. Usa só a API local, para não sujar o site público.
 */
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { text } from 'node:stream/consumers';
import { MUDANCAS } from './mudancas.mjs';

const API = 'http://localhost:3001';
const ADMIN = `Basic ${Buffer.from('admin:password123').toString('base64')}`;
const PLAYWRIGHT = 'node_modules/@playwright/test/cli.js';

async function enviar({ metodo, caminho, headers, corpo }) {
  const resposta = await fetch(API + caminho, {
    method: metodo,
    headers,
    body: corpo || undefined,
  });
  return {
    status: resposta.status,
    tipo: resposta.headers.get('content-type') ?? 'text/plain',
    corpo: await resposta.text(),
  };
}

function enviarComoAdmin(pedido) {
  const { accept, 'content-type': tipo = 'application/json' } = pedido.headers;
  return enviar({ ...pedido, headers: { accept, 'content-type': tipo, authorization: ADMIN } });
}

async function atender(req, mudanca) {
  const headers = Object.fromEntries(
    ['accept', 'content-type', 'cookie', 'authorization']
      .filter((nome) => req.headers[nome])
      .map((nome) => [nome, req.headers[nome]]),
  );
  const pedido = { metodo: req.method, caminho: req.url, headers, corpo: await text(req) };

  const noLugarDaApi = await mudanca.pedido?.(pedido, enviarComoAdmin);
  if (noLugarDaApi) return noLugarDaApi;

  const resposta = await enviar(pedido);
  return mudanca.resposta ? mudanca.resposta(pedido, resposta, enviarComoAdmin) : resposta;
}

/** Roda a suíte e devolve quantos testes tiveram um resultado diferente do esperado. */
async function rodarSuite(baseURL) {
  const suite = spawn(
    process.execPath,
    [PLAYWRIGHT, 'test', '--retries=0', '--trace=off', '--reporter=json'],
    { env: { ...process.env, BASE_URL: baseURL }, stdio: ['ignore', 'pipe', 'inherit'] },
  );
  const { stats, errors } = JSON.parse(await text(suite.stdout));
  if (errors.length > 0) throw new Error(errors[0].message);
  return stats.unexpected;
}

async function testesQueFalharam(mudanca) {
  const servidor = createServer(async (req, res) => {
    try {
      const { status, tipo, corpo } = await atender(req, mudanca);
      res.writeHead(status, { 'content-type': tipo }).end(corpo);
    } catch (erro) {
      res.writeHead(502).end(String(erro));
    }
  });
  await once(servidor.listen(0, '127.0.0.1'), 'listening');
  try {
    return await rodarSuite(`http://127.0.0.1:${servidor.address().port}`);
  } finally {
    servidor.closeAllConnections();
    servidor.close();
  }
}

const apiNoAr = await fetch(`${API}/ping`).then(
  ({ status }) => status === 201,
  () => false,
);
if (!apiNoAr) {
  console.error(`A API local não respondeu em ${API}. Rode antes: npm run local:up`);
  process.exit(1);
}

const falhasSemMudanca = await testesQueFalharam({});
if (falhasSemMudanca > 0) {
  console.error(
    `Sem mudança nenhuma, ${falhasSemMudanca} testes falharam. Rode: npm run test:local`,
  );
  process.exit(1);
}
console.log('Sem mudança: todos os testes passaram\n');

let despercebidas = 0;
for (const mudanca of MUDANCAS) {
  const falhas = await testesQueFalharam(mudanca);
  if (falhas === 0) despercebidas++;
  const resultado = falhas === 0 ? 'NINGUÉM PERCEBEU' : `${falhas} acusaram`;
  console.log(`${mudanca.nome.padEnd(36)} ${resultado}`);
}

console.log(`\n${MUDANCAS.length - despercebidas} de ${MUDANCAS.length} mudanças percebidas`);
process.exitCode = despercebidas > 0 ? 1 : 0;
