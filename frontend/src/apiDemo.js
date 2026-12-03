// Modo demonstração: simula a API Flask dentro do navegador (localStorage).
// Usado na versão publicada no GitHub Pages, que não roda Python.
// As regras de validação espelham backend/app/validators.py.

const CHAVE = 'ceub-eventos-demo';

function hojeMais(dias) {
  const d = new Date();
  d.setDate(d.getDate() + dias);
  return d.toISOString().slice(0, 10);
}

export function exemplos() {
  return [
    { id: 1, titulo: 'Semana Acadêmica de Computação', descricao: 'Palestras sobre IA, dados e mercado de tecnologia.', data: hojeMais(10), local: 'Auditório Bloco 3', curso: 'Ciência da Computação', vagas: 200 },
    { id: 2, titulo: 'Júri Simulado', descricao: 'Simulação de tribunal do júri com professores convidados.', data: hojeMais(17), local: 'Sala de Audiências', curso: 'Direito', vagas: 60 },
    { id: 3, titulo: 'Hackathon UniCEUB', descricao: '24 horas de desenvolvimento em equipes.', data: hojeMais(30), local: 'Laboratório 5', curso: 'Análise e Desenvolvimento de Sistemas', vagas: 80 },
    { id: 4, titulo: 'Jornada de Psicologia', descricao: 'Mesa-redonda sobre saúde mental na universidade.', data: hojeMais(45), local: 'Bloco 9', curso: 'Psicologia', vagas: 120 },
  ];
}

let memoria = null; // usado se o localStorage não estiver disponível

function ler() {
  try {
    const salvo = localStorage.getItem(CHAVE);
    if (salvo) return JSON.parse(salvo);
  } catch {
    if (memoria) return memoria;
  }
  if (memoria) return memoria;
  const inicial = exemplos();
  gravar(inicial);
  return inicial;
}

function gravar(eventos) {
  memoria = eventos;
  try {
    localStorage.setItem(CHAVE, JSON.stringify(eventos));
  } catch {
    // sem localStorage: os dados ficam só na memória desta aba
  }
}

export function reiniciarDemo() {
  memoria = null;
  try {
    localStorage.removeItem(CHAVE);
  } catch {
    // ignora
  }
}

export class DemoError extends Error {
  constructor(mensagem, status, erros = {}) {
    super(mensagem);
    this.status = status;
    this.erros = erros;
  }
}

const LIMITES = { titulo: 120, local: 120, curso: 80 };

export function validar(dados, parcial = false) {
  const erros = {};
  const limpos = {};
  ['titulo', 'data', 'local', 'curso', 'vagas'].forEach((c) => {
    if (!parcial && (dados[c] === undefined || dados[c] === null || dados[c] === '')) erros[c] = 'Campo obrigatório';
  });
  ['titulo', 'local', 'curso', 'descricao'].forEach((c) => {
    if (!(c in dados) || erros[c]) return;
    const v = String(dados[c]).trim();
    if (c !== 'descricao' && !v) erros[c] = 'Campo obrigatório';
    else if (LIMITES[c] && v.length > LIMITES[c]) erros[c] = `Máximo de ${LIMITES[c]} caracteres`;
    else limpos[c] = v;
  });
  if ('data' in dados && !erros.data) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(dados.data) && !Number.isNaN(Date.parse(dados.data))) limpos.data = dados.data;
    else erros.data = 'Data inválida (use AAAA-MM-DD)';
  }
  if ('vagas' in dados && !erros.vagas) {
    if (!Number.isInteger(dados.vagas)) erros.vagas = 'Deve ser um número inteiro';
    else if (dados.vagas < 1) erros.vagas = 'Deve ser maior que zero';
    else limpos.vagas = dados.vagas;
  }
  return { limpos, erros };
}

const ordenar = (lista) => [...lista].sort((a, b) => a.data.localeCompare(b.data));

function buscar(id) {
  const evento = ler().find((e) => e.id === id);
  if (!evento) throw new DemoError('Evento não encontrado', 404);
  return evento;
}

// Login simulado da demonstração (as credenciais aparecem no aviso do site)
export const CREDENCIAIS_DEMO = { usuario: 'admin', senha: 'ceub2026' };

export async function login(usuario, senha) {
  if (usuario !== CREDENCIAIS_DEMO.usuario || senha !== CREDENCIAIS_DEMO.senha) {
    throw new DemoError('Usuário ou senha inválidos', 401);
  }
  return { token: 'demo', usuario, expira_em: 3600 };
}

export async function listar({ busca = '', curso = '' } = {}) {
  const termo = busca.toLowerCase();
  return ordenar(ler().filter((e) => (!curso || e.curso === curso) && (!termo || e.titulo.toLowerCase().includes(termo))));
}

export async function criar(dados) {
  const { limpos, erros } = validar(dados);
  if (Object.keys(erros).length) throw new DemoError('Erro ao comunicar com o servidor', 400, erros);
  const eventos = ler();
  const novo = { id: Math.max(0, ...eventos.map((e) => e.id)) + 1, descricao: '', ...limpos };
  gravar([...eventos, novo]);
  return novo;
}

export async function atualizar(id, dados) {
  buscar(id);
  const { limpos, erros } = validar(dados, true);
  if (Object.keys(erros).length) throw new DemoError('Erro ao comunicar com o servidor', 400, erros);
  let atualizado;
  gravar(ler().map((e) => (e.id === id ? (atualizado = { ...e, ...limpos }) : e)));
  return atualizado;
}

export async function remover(id) {
  buscar(id);
  gravar(ler().filter((e) => e.id !== id));
  return null;
}
