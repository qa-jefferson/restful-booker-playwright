import type { APIRequestContext, APIResponse } from '@playwright/test';
import type { Reserva } from '../schemas/booking';
import type { Credencial } from './credenciais';

/**
 * Operações de `/booking`.
 *
 * Só envia a requisição e devolve a resposta: quem decide o que é certo é o teste.
 */
export class BookingClient {
  constructor(private readonly request: APIRequestContext) {}

  /** Aceita qualquer objeto, para os testes também poderem enviar dados inválidos. */
  criar(corpo: object): Promise<APIResponse> {
    return this.request.post('/booking', { data: corpo });
  }

  consultar(id: number): Promise<APIResponse> {
    return this.request.get(`/booking/${id}`);
  }

  listar(filtros: Partial<Record<'firstname' | 'lastname', string>> = {}): Promise<APIResponse> {
    return this.request.get('/booking', { params: filtros });
  }

  substituir(id: number, reserva: Reserva, credencial: Credencial): Promise<APIResponse> {
    return this.request.put(`/booking/${id}`, { data: reserva, headers: credencial });
  }

  alterar(id: number, campos: Partial<Reserva>, credencial: Credencial): Promise<APIResponse> {
    return this.request.patch(`/booking/${id}`, { data: campos, headers: credencial });
  }

  excluir(id: number, credencial: Credencial): Promise<APIResponse> {
    return this.request.delete(`/booking/${id}`, { headers: credencial });
  }
}
