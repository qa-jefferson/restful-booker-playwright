/**
 * Mudanças que a suíte precisa perceber: seis defeitos e a correção de um bug conhecido.
 *
 * - `pedido` age antes da API e pode responder no lugar dela.
 * - `resposta` recebe o que a API respondeu e pode trocar o status ou o corpo.
 */
const ALTERA = ['PUT', 'PATCH', 'DELETE'];

const consultaUmaReserva = ({ metodo, caminho }) =>
  metodo === 'GET' && /^\/booking\/\d+$/.test(caminho);

const temCredencial = ({ headers }) => Boolean(headers.cookie || headers.authorization);

/** Troca campos do corpo quando a consulta de uma reserva dá certo. */
const mudaConsulta = (mudar) => (pedido, resposta) => {
  if (!consultaUmaReserva(pedido) || resposta.status !== 200) return resposta;
  const reserva = JSON.parse(resposta.corpo);
  return { ...resposta, corpo: JSON.stringify({ ...reserva, ...mudar(reserva) }) };
};

export const MUDANCAS = [
  {
    nome: 'Campo a mais na consulta',
    resposta: mudaConsulta(() => ({ interno: 1 })),
  },
  {
    nome: 'Preço em texto na consulta',
    resposta: mudaConsulta(({ totalprice }) => ({ totalprice: String(totalprice) })),
  },
  {
    nome: 'Responde 403, mas altera',
    async resposta(pedido, resposta, enviarComoAdmin) {
      if (resposta.status === 403) await enviarComoAdmin(pedido);
      return resposta;
    },
  },
  {
    nome: 'Aceita alteração sem credencial',
    pedido(pedido, enviarComoAdmin) {
      if (ALTERA.includes(pedido.metodo) && !temCredencial(pedido)) return enviarComoAdmin(pedido);
    },
  },
  {
    nome: 'DELETE responde 201, mas não apaga',
    pedido(pedido) {
      if (pedido.metodo === 'DELETE' && temCredencial(pedido)) {
        return { status: 201, tipo: 'text/plain', corpo: 'Created' };
      }
    },
  },
  {
    nome: 'PATCH muda outro campo',
    async resposta(pedido, resposta, enviarComoAdmin) {
      if (pedido.metodo === 'PATCH' && resposta.status === 200) {
        const reserva = JSON.parse(resposta.corpo);
        const corpo = JSON.stringify({ ...reserva, depositpaid: !reserva.depositpaid });
        await enviarComoAdmin({ ...pedido, metodo: 'PUT', corpo });
      }
      return resposta;
    },
  },
  {
    nome: 'Bug do preço em texto corrigido',
    pedido({ metodo, corpo }) {
      if (metodo === 'POST' && corpo.includes('"totalprice":"abc"')) {
        return { status: 400, tipo: 'text/plain', corpo: 'Bad Request' };
      }
    },
  },
];
