import { test as base, expect as baseExpect, type APIResponse } from '@playwright/test';
import { z } from 'zod';
import { AuthClient } from '../clients/AuthClient';
import { BookingClient } from '../clients/BookingClient';
import { porSenha, porToken, type Credencial } from '../clients/credenciais';
import { USUARIO } from '../config/usuario';
import { novaReserva } from '../data/reservas';
import { TokenSchema } from '../schemas/auth';
import {
  ListaDeReservasSchema,
  ReservaCriadaSchema,
  type Reserva,
  type ReservaCriada,
} from '../schemas/booking';

type Fixtures = {
  auth: AuthClient;
  bookings: BookingClient;
  /** Credencial com um token recém-gerado. O login só acontece se o teste pedir. */
  token: Credencial;
  /**
   * Apaga, no fim do teste, as reservas com esse sobrenome. Procurar pelo sobrenome, que é único,
   * evita apagar a reserva de outra pessoa se a API reiniciar e reaproveitar o ID.
   */
  apagarDepois: (sobrenome: string) => void;
  /** Cria uma reserva, que é apagada no fim do teste. */
  criarReserva: (mudancas?: Partial<Reserva>) => Promise<ReservaCriada>;
};

export const test = base.extend<Fixtures>({
  auth: async ({ request }, use) => use(new AuthClient(request)),
  bookings: async ({ request }, use) => use(new BookingClient(request)),

  token: async ({ auth }, use) => {
    const resposta = await auth.entrar(USUARIO.username, USUARIO.password);
    const { token } = TokenSchema.parse(await resposta.json());
    await use(porToken(token));
  },

  apagarDepois: async ({ bookings }, use) => {
    const sobrenomes: string[] = [];
    await use((sobrenome) => sobrenomes.push(sobrenome));

    for (const lastname of sobrenomes) {
      const lista = await bookings.listar({ lastname });
      for (const { bookingid } of ListaDeReservasSchema.parse(await lista.json())) {
        await bookings.excluir(bookingid, porSenha(USUARIO.username, USUARIO.password));
      }
    }
  },

  criarReserva: async ({ bookings, apagarDepois }, use) => {
    await use(async (mudancas) => {
      const reserva = novaReserva(mudancas);
      apagarDepois(reserva.lastname);
      const resposta = await bookings.criar(reserva);
      return ReservaCriadaSchema.parse(await resposta.json());
    });
  },
});

export const expect = baseExpect.extend({
  /** Confere se o corpo da resposta segue o contrato e aponta cada campo que não segue. */
  async toSeguirContrato(resposta: APIResponse, contrato: z.ZodType) {
    const corpo: unknown = await resposta.json();
    const resultado = contrato.safeParse(corpo);
    return {
      name: 'toSeguirContrato',
      pass: resultado.success,
      message: () =>
        [
          `${resposta.url()} ${resultado.success ? 'segue' : 'não segue'} o contrato.`,
          resultado.success ? '' : z.prettifyError(resultado.error),
          `Corpo recebido: ${JSON.stringify(corpo, null, 2)}`,
        ].join('\n'),
    };
  },
});

export type { APIResponse };
