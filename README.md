# Restful Booker: testes de API em TypeScript

[![Testes de API](https://github.com/qa-jefferson/restful-booker-playwright/actions/workflows/testes.yml/badge.svg)](https://github.com/qa-jefferson/restful-booker-playwright/actions/workflows/testes.yml)

Suíte enxuta de testes da [Restful Booker](https://restful-booker.herokuapp.com/), uma API de reservas criada para a prática de testes, com Playwright, TypeScript e Zod.

São 30 testes em três frentes:

- **Fluxo:** uma reserva do começo ao fim, da criação ao cancelamento.
- **Contrato:** campos, tipos e formatos de cada resposta.
- **Autorização:** quem pode alterar e excluir uma reserva.

Os testes rodam contra a API online por padrão. Também dá para rodar contra uma cópia local, no Docker.

A cobertura detalhada da mesma API, com valores limite e 11 bugs documentados, está no projeto em Java: [restful-booker-java](https://github.com/qa-jefferson/restful-booker-java).

## Como rodar

Requisito: Node.js 22.13 ou mais novo. Não é preciso instalar navegadores.

```bash
npm ci
```

```bash
npm test
```

| Comando                                   | O que faz                                        |
| ----------------------------------------- | ------------------------------------------------ |
| `npm test`                                | Roda a suíte contra a API online                 |
| `npm run test:local`                      | Roda a suíte contra a API local                  |
| `npx playwright test tests/fluxo.spec.ts` | Roda um arquivo                                  |
| `npm run test:defeitos`                   | Confere se a suíte percebe defeitos na API local |
| `npm run report`                          | Abre o relatório da última execução              |
| `npm run typecheck`                       | Confere os tipos                                 |
| `npm run lint`                            | Confere o código com ESLint e Prettier           |

### API local

Requisito: Docker. A imagem ocupa cerca de 1,7 GB.

```bash
npm run local:up
```

```bash
npm run test:local
```

```bash
npm run local:down
```

A API fica em `http://localhost:3001`. Para apontar para outro endereço, defina a variável de ambiente `BASE_URL` e use `npm test`.

## Autorização

Cada operação é testada com cada credencial:

| Credencial                     | PUT | PATCH | DELETE |
| ------------------------------ | --- | ----- | ------ |
| Nenhuma                        | 403 | 403   | 403    |
| Token inventado                | 403 | 403   | 403    |
| Senha errada                   | 403 | 403   | 403    |
| Token válido, no header errado | 403 | 403   | 403    |
| Token válido                   | 200 | 200   | 201    |
| Usuário e senha                | 200 | 200   | 201    |

Nas recusas, o teste também consulta a reserva, porque um 403 não prova que nada mudou.

## Testando os testes

Uma suíte pode passar porque a API está certa ou porque os testes não conferem nada. Para saber a diferença, um servidor fica entre a suíte e a API local e muda uma coisa por vez. Cada mudança precisa fazer pelo menos um teste falhar.

Com a API local no ar:

```bash
npm run test:defeitos
```

| Mudança                            | Testes que acusam |
| ---------------------------------- | ----------------- |
| Campo a mais na consulta           | 16                |
| Preço em texto na consulta         | 16                |
| Responde 403, mas altera           | 12                |
| Aceita alteração sem credencial    | 3                 |
| DELETE responde 201, mas não apaga | 4                 |
| PATCH muda outro campo             | 1                 |
| Bug do preço em texto corrigido    | 1                 |

A última não é um defeito: é o aviso de que o bug conhecido foi corrigido.

## Arquitetura

```
src/
  config/     usuário de demonstração da API
  clients/    uma classe por recurso da API; só envia a requisição
  schemas/    contrato das respostas em Zod, de onde saem os tipos
  data/       massa de dados
  fixtures/   clientes, token, criação e limpeza de reservas
  support/    espera pela API
tests/        fluxo, contrato e autorização
defeitos/     mudanças na API que a suíte precisa perceber
```

## Decisões técnicas

| Decisão                                    | Motivo                                                                           |
| ------------------------------------------ | -------------------------------------------------------------------------------- |
| Tipos gerados a partir dos schemas         | O TypeScript só confere em tempo de compilação; o Zod confere a resposta real    |
| Schemas estritos                           | Um campo a mais também é mudança de contrato, e pode ser um vazamento de dados   |
| Clientes devolvem a resposta sem verificar | O mesmo método serve para o caso de sucesso e o de erro; quem verifica é o teste |
| Cada teste cria a própria reserva          | A API online é compartilhada: nenhum teste depende de ID fixo ou de outro teste  |
| Limpeza pelo sobrenome, que é único        | A API online reinicia, e um ID pode passar a ser da reserva de outra pessoa      |
| Bug conhecido com `test.fail()`            | O pipeline continua verde e avisa quando o bug for corrigido                     |
| Uma nova tentativa só contra a API online  | Absorve um reinício no meio do teste; o relatório marca o teste como instável    |
| Espera pela API antes do primeiro teste    | Separa ambiente fora do ar de falha de teste                                     |

## Integração contínua

O GitHub Actions roda a cada push e pull request:

- **Site online:** tipos, lint, suíte completa e relatório, disponível para baixar na execução.
- **API local no Docker:** a mesma suíte, contra uma cópia isolada, e as mudanças que ela precisa perceber.
