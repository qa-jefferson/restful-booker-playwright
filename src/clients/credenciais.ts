/** Headers que identificam quem chama a API. */
export type Credencial = Readonly<Record<string, string>>;

export const SEM_CREDENCIAL: Credencial = {};

export function porToken(token: string): Credencial {
  return { Cookie: `token=${token}` };
}

export function porSenha(username: string, password: string): Credencial {
  return { Authorization: `Basic ${Buffer.from(`${username}:${password}`).toString('base64')}` };
}
