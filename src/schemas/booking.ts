import { z } from 'zod';

/**
 * Contrato das respostas da API.
 *
 * Os schemas são estritos: um campo novo, ausente ou de outro tipo reprova o contrato. Os tipos do
 * projeto saem daqui, então contrato e código não têm como divergir.
 */
export const ReservaSchema = z.strictObject({
  firstname: z.string(),
  lastname: z.string(),
  totalprice: z.int(),
  depositpaid: z.boolean(),
  bookingdates: z.strictObject({
    checkin: z.iso.date(),
    checkout: z.iso.date(),
  }),
  additionalneeds: z.string().optional(),
});

export const ReservaCriadaSchema = z.strictObject({
  bookingid: z.int().positive(),
  booking: ReservaSchema,
});

export const ListaDeReservasSchema = z.array(z.strictObject({ bookingid: z.int().positive() }));

export type Reserva = z.infer<typeof ReservaSchema>;
export type ReservaCriada = z.infer<typeof ReservaCriadaSchema>;
