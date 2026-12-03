import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  API_URL, ApiError, atualizarEvento, criarEvento, listarEventos, login, logout, removerEvento, sessaoAtual,
} from '../api';

function mockFetch(status, corpo) {
  return vi.spyOn(globalThis, 'fetch').mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: corpo === undefined ? () => Promise.reject(new Error('sem corpo')) : () => Promise.resolve(corpo),
  });
}

describe('sessão e login', () => {
  afterEach(() => logout());

  it('faz login, guarda a sessão e envia o token nas requisições', async () => {
    const f = mockFetch(200, { token: 'abc', usuario: 'admin', expira_em: 3600 });
    const sessao = await login('admin', 'segredo');
    expect(f.mock.calls[0][0]).toBe(`${API_URL}/auth/login`);
    expect(JSON.parse(f.mock.calls[0][1].body)).toEqual({ usuario: 'admin', senha: 'segredo' });
    expect(sessao.usuario).toBe('admin');
    expect(sessaoAtual().token).toBe('abc');

    const f2 = mockFetch(200, []);
    await listarEventos();
    expect(f2.mock.calls.at(-1)[1].headers.Authorization).toBe('Bearer abc');
  });

  it('sem sessão, não envia o cabeçalho Authorization', async () => {
    const f = mockFetch(200, []);
    await listarEventos();
    expect(f.mock.calls[0][1].headers.Authorization).toBeUndefined();
  });

  it('login errado não cria sessão', async () => {
    mockFetch(401, { erro: 'Usuário ou senha inválidos' });
    await expect(login('admin', 'x')).rejects.toThrow('Usuário ou senha inválidos');
    expect(sessaoAtual()).toBeNull();
  });

  it('resposta 401 em uma escrita encerra a sessão', async () => {
    mockFetch(200, { token: 'abc', usuario: 'admin', expira_em: 3600 });
    await login('admin', 'segredo');
    mockFetch(401, { erro: 'Faça login para continuar' });
    await expect(removerEvento(1)).rejects.toMatchObject({ status: 401 });
    expect(sessaoAtual()).toBeNull();
  });

  it('sessão vencida é ignorada', async () => {
    mockFetch(200, { token: 'abc', usuario: 'admin', expira_em: -1 });
    await login('admin', 'segredo');
    expect(sessaoAtual()).toBeNull();
  });

  it('funciona mesmo se o sessionStorage estiver bloqueado', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('bloqueado'); });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('bloqueado'); });
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => { throw new Error('bloqueado'); });
    mockFetch(200, { token: 'mem', usuario: 'admin', expira_em: 3600 });
    await login('admin', 'segredo');
    expect(sessaoAtual().token).toBe('mem');
    logout();
    expect(sessaoAtual()).toBeNull();
  });
});

describe('api', () => {
  it('lista eventos sem filtros', async () => {
    const f = mockFetch(200, [{ id: 1 }]);
    expect(await listarEventos()).toEqual([{ id: 1 }]);
    expect(f).toHaveBeenCalledWith(`${API_URL}/eventos`, expect.any(Object));
  });

  it('lista eventos com filtros na query string', async () => {
    const f = mockFetch(200, []);
    await listarEventos({ busca: 'hack', curso: 'Direito' });
    expect(f.mock.calls[0][0]).toBe(`${API_URL}/eventos?busca=hack&curso=Direito`);
  });

  it('cria evento com POST', async () => {
    const f = mockFetch(201, { id: 2 });
    await criarEvento({ titulo: 'A' });
    expect(f.mock.calls[0][1]).toMatchObject({ method: 'POST', body: '{"titulo":"A"}' });
  });

  it('atualiza evento com PUT', async () => {
    const f = mockFetch(200, { id: 3 });
    await atualizarEvento(3, { vagas: 5 });
    expect(f.mock.calls[0][0]).toBe(`${API_URL}/eventos/3`);
    expect(f.mock.calls[0][1].method).toBe('PUT');
  });

  it('remove evento e retorna null em 204', async () => {
    mockFetch(204);
    expect(await removerEvento(4)).toBeNull();
  });

  it('lança ApiError com mensagem e erros do backend', async () => {
    mockFetch(400, { erros: { titulo: 'Campo obrigatório' } });
    const err = await criarEvento({}).catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(400);
    expect(err.erros).toEqual({ titulo: 'Campo obrigatório' });
    expect(err.message).toBe('Erro ao comunicar com o servidor');
  });

  it('usa a mensagem "erro" do backend quando existe e tolera corpo inválido', async () => {
    mockFetch(404, { erro: 'Evento não encontrado' });
    await expect(removerEvento(9)).rejects.toThrow('Evento não encontrado');
    mockFetch(500);
    await expect(listarEventos()).rejects.toThrow('Erro ao comunicar com o servidor');
  });
});
