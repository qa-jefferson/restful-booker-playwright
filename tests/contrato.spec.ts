import { USUARIO } from '../src/config/usuario';
import { novaReserva } from '../src/data/reservas';
import { expect, test } from '../src/fixtures';
import { LoginRecusadoSchema, TokenSchema } from '../src/schemas/auth';
import { ListaDeReservasSchema, ReservaCriadaSchema, ReservaSchema } from '../src/schemas/booking';

test.describe('Contrato das respostas', () => {
  test('POST /auth com credencial válida', async ({ auth }) => {
    const resposta = await auth.entrar(USUARIO.username, USUARIO.password);
    await expect(resposta).toSeguirContrato(TokenSchema);
  });

  test('POST /auth com senha errada', async ({ auth }) => {
    const resposta = await auth.entrar(USUARIO.username, 'errada');
    await expect(resposta).toSeguirContrato(LoginRecusadoSchema);
  });

  test('POST /booking', async ({ bookings, apagarDepois }) => {
    const reserva = novaReserva();
    apagarDepois(reserva.lastname);

    await expect(await bookings.criar(reserva)).toSeguirContrato(ReservaCriadaSchema);
  });

  test('GET /booking', async ({ bookings }) => {
    await expect(await bookings.listar()).toSeguirContrato(ListaDeReservasSchema);
  });

  test('GET /booking/:id', async ({ bookings, criarReserva }) => {
    const { bookingid } = await criarReserva();
    await expect(await bookings.consultar(bookingid)).toSeguirContrato(ReservaSchema);
  });

  test('GET /booking/:id sem o campo opcional', async ({ bookings, criarReserva }) => {
    const { bookingid } = await criarReserva({ additionalneeds: undefined });
    await expect(await bookings.consultar(bookingid)).toSeguirContrato(ReservaSchema);
  });

  test('PUT /booking/:id', async ({ bookings, criarReserva, token }) => {
    const { bookingid, booking } = await criarReserva();
    const nova = novaReserva({ lastname: booking.lastname });
    const resposta = await bookings.substituir(bookingid, nova, token);
    await expect(resposta).toSeguirContrato(ReservaSchema);
  });

  test('PATCH /booking/:id', async ({ bookings, criarReserva, token }) => {
    const { bookingid } = await criarReserva();
    const resposta = await bookings.alterar(bookingid, { firstname: 'Bia' }, token);
    await expect(resposta).toSeguirContrato(ReservaSchema);
  });

  test(
    'POST /booking com preço em texto deveria responder 400',
    {
      annotation: {
        type: 'Bug conhecido',
        description: 'A API aceita "abc" como preço, responde 200 e grava totalprice nulo.',
      },
    },
    async ({ bookings, apagarDepois }) => {
      const reserva = novaReserva();
      apagarDepois(reserva.lastname);
      const resposta = await bookings.criar({ ...reserva, totalprice: 'abc' });

      // Só a verificação abaixo tem falha esperada. Quando o bug for corrigido, o teste avisa.
      test.fail();
      expect(resposta.status()).toBe(400);
    },
  );
});
