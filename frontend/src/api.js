// Cliente HTTP para a API Flask (backend/).
// Com VITE_MODO_DEMO=1 (versão do GitHub Pages) usa a simulação de apiDemo.js.
import * as demo from './apiDemo';

export const modoDemo = () => import.meta.env.VITE_MODO_DEMO === '1';
export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export class ApiError extends Error {
  constructor(mensagem, status, erros = {}) {
    super(mensagem);
    this.status = status;
    this.erros = erros;
  }
}

// ---------- Sessão (token de login) ----------
// Fica no sessionStorage: some ao fechar o navegador e não é compartilhado entre abas.
const CHAVE_SESSAO = 'ceub-eventos-sessao';
let sessaoMemoria = null;

export function sessaoAtual() {
  let sessao = sessaoMemoria;
  try {
    const salvo = sessionStorage.getItem(CHAVE_SESSAO);
    if (salvo) sessao = JSON.parse(salvo);
  } catch {
    // sessionStorage indisponível: usa só a memória
  }
  if (!sessao || sessao.expiraEm <= Date.now()) return null;
  return sessao;
}

function guardarSessao(sessao) {
  sessaoMemoria = sessao;
  try {
    if (sessao) sessionStorage.setItem(CHAVE_SESSAO, JSON.stringify(sessao));
    else sessionStorage.removeItem(CHAVE_SESSAO);
  } catch {
    // ignora
  }
}

export function logout() {
  guardarSessao(null);
}

export async function login(usuario, senha) {
  const resposta = modoDemo()
    ? await demo.login(usuario, senha)
    : await requisicao('/auth/login', { method: 'POST', body: JSON.stringify({ usuario, senha }) });
  const sessao = {
    token: resposta.token,
    usuario: resposta.usuario,
    expiraEm: Date.now() + resposta.expira_em * 1000,
  };
  guardarSessao(sessao);
  return sessao;
}

// ---------- Requisições ----------
async function requisicao(caminho, opcoes = {}) {
  const sessao = sessaoAtual();
  const resp = await fetch(`${API_URL}${caminho}`, {
    ...opcoes,
    headers: {
      'Content-Type': 'application/json',
      ...(sessao ? { Authorization: `Bearer ${sessao.token}` } : {}),
    },
  });
  if (resp.status === 204) return null;
  const corpo = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    if (resp.status === 401 && !caminho.startsWith('/auth')) logout(); // token vencido ou inválido
    throw new ApiError(corpo.erro || 'Erro ao comunicar com o servidor', resp.status, corpo.erros);
  }
  return corpo;
}

// No modo demo, as mesmas regras de acesso são verificadas aqui no navegador
function exigirLoginDemo() {
  if (!sessaoAtual()) throw new ApiError('Faça login para continuar', 401);
}

export function listarEventos({ busca = '', curso = '' } = {}) {
  if (modoDemo()) return demo.listar({ busca, curso });
  const params = new URLSearchParams();
  if (busca) params.set('busca', busca);
  if (curso) params.set('curso', curso);
  const qs = params.toString();
  return requisicao(`/eventos${qs ? `?${qs}` : ''}`);
}

export async function criarEvento(dados) {
  if (modoDemo()) {
    exigirLoginDemo();
    return demo.criar(dados);
  }
  return requisicao('/eventos', { method: 'POST', body: JSON.stringify(dados) });
}

export async function atualizarEvento(id, dados) {
  if (modoDemo()) {
    exigirLoginDemo();
    return demo.atualizar(id, dados);
  }
  return requisicao(`/eventos/${id}`, { method: 'PUT', body: JSON.stringify(dados) });
}

export async function removerEvento(id) {
  if (modoDemo()) {
    exigirLoginDemo();
    return demo.remover(id);
  }
  return requisicao(`/eventos/${id}`, { method: 'DELETE' });
}
