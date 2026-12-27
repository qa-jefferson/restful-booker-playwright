import { z } from 'zod';

export const TokenSchema = z.strictObject({ token: z.string().min(1) });

export const LoginRecusadoSchema = z.strictObject({ reason: z.literal('Bad credentials') });
