import type { FullConfig } from '@playwright/test';
import { setTimeout as esperar } from 'node:timers/promises';

const ESPERA_MAXIMA = 60_000;
const INTERVALO = 2_000;
const LIMITE_POR_CHAMADA = 10_000;

async function responde(url: string): Promise<boolean> {
  try {
    const resposta = await fetch(url, { signal: AbortSignal.timeout(LIMITE_POR_CHAMADA) });
    return resposta.status === 201;
  } catch {
    return false;
  }
}

/** Roda uma vez, antes de tudo: separa "a API está fora do ar" de "o teste falhou". */
export default async function esperarApi(config: FullConfig): Promise<void> {
  const baseURL = config.projects[0]?.use.baseURL;
  const limite = Date.now() + ESPERA_MAXIMA;

  while (Date.now() < limite) {
    if (await responde(`${baseURL}/ping`)) return;
    await esperar(INTERVALO);
  }

  throw new Error(
    [
      `A API não respondeu em ${ESPERA_MAXIMA / 1000} segundos: ${baseURL}`,
      'Isso é problema de ambiente, não do teste. Para rodar localmente:',
      '  npm run local:up',
      '  npm run test:local',
    ].join('\n'),
  );
}
