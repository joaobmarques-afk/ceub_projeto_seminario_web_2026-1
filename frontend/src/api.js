// Cliente HTTP para a API Flask (backend/)
export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export class ApiError extends Error {
  constructor(mensagem, status, erros = {}) {
    super(mensagem);
    this.status = status;
    this.erros = erros;
  }
}

async function requisicao(caminho, opcoes = {}) {
  const resp = await fetch(`${API_URL}${caminho}`, {
    headers: { 'Content-Type': 'application/json' },
    ...opcoes,
  });
  if (resp.status === 204) return null;
  const corpo = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    throw new ApiError(corpo.erro || 'Erro ao comunicar com o servidor', resp.status, corpo.erros);
  }
  return corpo;
}

export function listarEventos({ busca = '', curso = '' } = {}) {
  const params = new URLSearchParams();
  if (busca) params.set('busca', busca);
  if (curso) params.set('curso', curso);
  const qs = params.toString();
  return requisicao(`/eventos${qs ? `?${qs}` : ''}`);
}

export const criarEvento = (dados) =>
  requisicao('/eventos', { method: 'POST', body: JSON.stringify(dados) });

export const atualizarEvento = (id, dados) =>
  requisicao(`/eventos/${id}`, { method: 'PUT', body: JSON.stringify(dados) });

export const removerEvento = (id) => requisicao(`/eventos/${id}`, { method: 'DELETE' });
