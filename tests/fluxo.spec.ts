import { novaReserva } from '../src/data/reservas';
import { expect, test } from '../src/fixtures';

test.describe('Fluxo da reserva', () => {
  test('uma reserva é criada, encontrada, alterada e cancelada', async ({
    bookings,
    criarReserva,
    token,
  }) => {
    const { bookingid: id, booking: reserva } = await test.step('Criar a reserva', async () =>
      criarReserva());

    await test.step('Encontrar pelo nome do hóspede', async () => {
      const { firstname, lastname } = reserva;
      const lista = await bookings.listar({ firstname, lastname });
      expect(await lista.json()).toEqual([{ bookingid: id }]);
    });

    await test.step('Mudar o período com PATCH, sem mexer no resto', async () => {
      const bookingdates = { checkin: '2027-04-01', checkout: '2027-04-05' };
      await expect(await bookings.alterar(id, { bookingdates }, token)).toBeOK();

      const consulta = await bookings.consultar(id);
      expect(await consulta.json()).toEqual({ ...reserva, bookingdates });
    });

    await test.step('Trocar a reserva inteira com PUT', async () => {
      const nova = novaReserva({ lastname: reserva.lastname, totalprice: 980, depositpaid: false });
      await expect(await bookings.substituir(id, nova, token)).toBeOK();

      const consulta = await bookings.consultar(id);
      expect(await consulta.json()).toEqual(nova);
    });

    await test.step('Cancelar a reserva', async () => {
      expect((await bookings.excluir(id, token)).status()).toBe(201);
      expect((await bookings.consultar(id)).status()).toBe(404);
    });
  });

  test('alterar e cancelar uma reserva não afeta a outra', async ({
    bookings,
    criarReserva,
    token,
  }) => {
    const alvo = await criarReserva();
    const vizinha = await criarReserva();

    await bookings.alterar(alvo.bookingid, { totalprice: 1 }, token);
    await bookings.excluir(alvo.bookingid, token);

    const consulta = await bookings.consultar(vizinha.bookingid);
    expect(await consulta.json()).toEqual(vizinha.booking);
  });
});
