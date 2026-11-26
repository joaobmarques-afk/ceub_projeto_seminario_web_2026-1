import { describe, expect, it, vi } from 'vitest';
import { API_URL, ApiError, atualizarEvento, criarEvento, listarEventos, removerEvento } from '../api';

function mockFetch(status, corpo) {
  return vi.spyOn(globalThis, 'fetch').mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: corpo === undefined ? () => Promise.reject(new Error('sem corpo')) : () => Promise.resolve(corpo),
  });
}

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
