import type { APIRequestContext, APIResponse } from '@playwright/test';

/** Operações de `/auth`. */
export class AuthClient {
  constructor(private readonly request: APIRequestContext) {}

  entrar(username: string, password: string): Promise<APIResponse> {
    return this.request.post('/auth', { data: { username, password } });
  }
}
