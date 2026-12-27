import { randomUUID } from 'node:crypto';
import type { Reserva } from '../schemas/booking';

/** Reserva válida, com sobrenome único para não se confundir com a de outra pessoa. */
export function novaReserva(mudancas: Partial<Reserva> = {}): Reserva {
  return {
    firstname: 'Ana',
    lastname: `QA-${randomUUID()}`,
    totalprice: 450,
    depositpaid: true,
    bookingdates: { checkin: '2027-03-10', checkout: '2027-03-14' },
    additionalneeds: 'Café da manhã',
    ...mudancas,
  };
}
