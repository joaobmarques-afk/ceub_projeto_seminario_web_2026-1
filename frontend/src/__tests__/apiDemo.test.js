import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as demo from '../apiDemo';
import {
  atualizarEvento, criarEvento, listarEventos, login, logout, modoDemo, removerEvento,
} from '../api';

const novo = { titulo: 'Hackathon', descricao: '', data: '2027-05-10', local: 'Lab 5', curso: 'Direito', vagas: 30 };

describe('apiDemo (modo demonstração no navegador)', () => {
  beforeEach(() => demo.reiniciarDemo());

  it('começa com os 4 eventos de exemplo, ordenados por data', async () => {
    const lista = await demo.listar();
    expect(lista).toHaveLength(4);
    expect([...lista].map((e) => e.data)).toEqual(lista.map((e) => e.data).sort());
  });

  it('filtra por título (sem diferenciar maiúsculas) e por curso', async () => {
    expect((await demo.listar({ busca: 'hack' })).map((e) => e.titulo)).toEqual(['Hackathon UniCEUB']);
    expect((await demo.listar({ curso: 'Direito' })).map((e) => e.titulo)).toEqual(['Júri Simulado']);
  });

  it('cria, atualiza e remove (CRUD) e persiste no localStorage', async () => {
    const criado = await demo.criar({ ...novo, titulo: '  Hackathon  ' });
    expect(criado).toMatchObject({ id: 5, titulo: 'Hackathon' });
    expect(JSON.parse(localStorage.getItem('ceub-eventos-demo'))).toHaveLength(5);

    const atualizado = await demo.atualizar(5, { vagas: 45 });
    expect(atualizado).toMatchObject({ vagas: 45, titulo: 'Hackathon' });

    expect(await demo.remover(5)).toBeNull();
    expect(await demo.listar()).toHaveLength(4);
  });

  it('valida os dados como o backend', async () => {
    const err = await demo.criar({}).catch((e) => e);
    expect(err).toBeInstanceOf(demo.DemoError);
    expect(err.status).toBe(400);
    expect(Object.keys(err.erros).sort()).toEqual(['curso', 'data', 'local', 'titulo', 'vagas']);

    expect(demo.validar({ ...novo, titulo: '   ' }).erros.titulo).toBe('Campo obrigatório');
    expect(demo.validar({ ...novo, titulo: 'a'.repeat(121) }).erros.titulo).toBe('Máximo de 120 caracteres');
    expect(demo.validar({ ...novo, data: '10/05/2027' }).erros.data).toMatch(/Data inválida/);
    expect(demo.validar({ ...novo, vagas: 2.5 }).erros.vagas).toBe('Deve ser um número inteiro');
    expect(demo.validar({ ...novo, vagas: 0 }).erros.vagas).toBe('Deve ser maior que zero');
    expect(demo.validar({ local: 'X' }, true)).toEqual({ limpos: { local: 'X' }, erros: {} });

    await expect(demo.atualizar(1, { vagas: -1 })).rejects.toMatchObject({ status: 400 });
  });

  it('retorna 404 para evento inexistente', async () => {
    await expect(demo.atualizar(999, { vagas: 1 })).rejects.toMatchObject({ status: 404, message: 'Evento não encontrado' });
    await expect(demo.remover(999)).rejects.toMatchObject({ status: 404 });
  });

  it('funciona só na memória quando o localStorage falha', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('bloqueado'); });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('bloqueado'); });
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => { throw new Error('bloqueado'); });
    demo.reiniciarDemo();
    await demo.criar(novo);
    expect(await demo.listar()).toHaveLength(5);
  });
});

describe('api.js no modo demonstração', () => {
  beforeEach(() => {
    demo.reiniciarDemo();
    logout();
    vi.stubEnv('VITE_MODO_DEMO', '1');
  });
  afterEach(() => {
    logout();
    vi.unstubAllEnvs();
  });

  it('sem login, criar, editar e excluir são bloqueados (401)', async () => {
    await expect(criarEvento(novo)).rejects.toMatchObject({ status: 401 });
    await expect(atualizarEvento(1, { vagas: 2 })).rejects.toMatchObject({ status: 401 });
    await expect(removerEvento(1)).rejects.toMatchObject({ status: 401 });
  });

  it('login simulado aceita só as credenciais da demonstração', async () => {
    await expect(login('admin', 'errada')).rejects.toMatchObject({ status: 401, message: 'Usuário ou senha inválidos' });
    const sessao = await login(demo.CREDENCIAIS_DEMO.usuario, demo.CREDENCIAIS_DEMO.senha);
    expect(sessao.usuario).toBe('admin');
  });

  it('usa a simulação em vez do fetch', async () => {
    const f = vi.spyOn(globalThis, 'fetch');
    expect(modoDemo()).toBe(true);
    await login('admin', 'ceub2026');
    expect(await listarEventos({ curso: 'Psicologia' })).toHaveLength(1);
    const criado = await criarEvento(novo);
    expect((await atualizarEvento(criado.id, { vagas: 99 })).vagas).toBe(99);
    expect(await removerEvento(criado.id)).toBeNull();
    expect(f).not.toHaveBeenCalled();
  });
});
