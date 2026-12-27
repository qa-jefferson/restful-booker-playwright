import type { BookingClient } from '../src/clients/BookingClient';
import { porSenha, porToken, SEM_CREDENCIAL, type Credencial } from '../src/clients/credenciais';
import { USUARIO } from '../src/config/usuario';
import { expect, test, type APIResponse } from '../src/fixtures';
import type { ReservaCriada } from '../src/schemas/booking';

type Operacao = {
  nome: string;
  sucesso: number;
  executar: (
    bookings: BookingClient,
    alvo: ReservaCriada,
    credencial: Credencial,
  ) => Promise<APIResponse>;
};

const OPERACOES: Operacao[] = [
  {
    nome: 'PUT',
    sucesso: 200,
    executar: (bookings, { bookingid, booking }, credencial) =>
      bookings.substituir(bookingid, { ...booking, firstname: 'Outra' }, credencial),
  },
  {
    nome: 'PATCH',
    sucesso: 200,
    executar: (bookings, { bookingid }, credencial) =>
      bookings.alterar(bookingid, { firstname: 'Outra' }, credencial),
  },
  {
    nome: 'DELETE',
    sucesso: 201,
    executar: (bookings, { bookingid }, credencial) => bookings.excluir(bookingid, credencial),
  },
];

const RECUSADAS: Record<string, (token: Credencial) => Credencial> = {
  'sem credencial': () => SEM_CREDENCIAL,
  'com token inventado': () => porToken('token-que-nao-existe'),
  'com senha errada': () => porSenha(USUARIO.username, 'errada'),
  'com token válido no header errado': ({ Cookie = '' }) => ({
    Authorization: `Bearer ${Cookie.replace('token=', '')}`,
  }),
};

const ACEITAS: Record<string, (token: Credencial) => Credencial> = {
  'com token': (token) => token,
  'com usuário e senha': () => porSenha(USUARIO.username, USUARIO.password),
};

test.describe('Autorização', () => {
  for (const { nome, sucesso, executar } of OPERACOES) {
    for (const [situacao, montarCredencial] of Object.entries(RECUSADAS)) {
      test(`${nome} ${situacao} é recusado e não muda a reserva`, async ({
        bookings,
        criarReserva,
        token,
      }) => {
        const alvo = await criarReserva();

        const resposta = await executar(bookings, alvo, montarCredencial(token));

        expect(resposta.status()).toBe(403);
        const consulta = await bookings.consultar(alvo.bookingid);
        expect(await consulta.json()).toEqual(alvo.booking);
      });
    }

    for (const [situacao, montarCredencial] of Object.entries(ACEITAS)) {
      test(`${nome} ${situacao} é aceito`, async ({ bookings, criarReserva, token }) => {
        const alvo = await criarReserva();

        const resposta = await executar(bookings, alvo, montarCredencial(token));

        expect(resposta.status()).toBe(sucesso);
      });
    }
  }

  test('criar e consultar não exigem credencial', async ({ bookings, criarReserva }) => {
    const { bookingid } = await criarReserva();
    await expect(await bookings.consultar(bookingid)).toBeOK();
  });
});
