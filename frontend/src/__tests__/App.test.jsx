import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import * as api from '../api';

vi.mock('../api', () => ({
  listarEventos: vi.fn(),
  criarEvento: vi.fn(),
  atualizarEvento: vi.fn(),
  removerEvento: vi.fn(),
  modoDemo: vi.fn(() => false),
  login: vi.fn(),
  logout: vi.fn(),
  sessaoAtual: vi.fn(),
}));

const evento = {
  id: 1, titulo: 'Semana de TI', descricao: '', data: '2026-12-10',
  local: 'Bloco 3', curso: 'Direito', vagas: 100,
};

async function preencherNovo() {
  await userEvent.type(screen.getByLabelText('Título'), 'Hackathon');
  await userEvent.type(screen.getByLabelText('Data'), '2026-12-20');
  await userEvent.type(screen.getByLabelText('Vagas'), '40');
  await userEvent.type(screen.getByLabelText('Local'), 'Lab 5');
  await userEvent.selectOptions(screen.getByLabelText('Curso'), 'Direito');
}

describe('App', () => {
  beforeEach(() => {
    vi.mocked(api.listarEventos).mockReset().mockResolvedValue([evento]);
    vi.mocked(api.criarEvento).mockReset().mockResolvedValue({});
    vi.mocked(api.atualizarEvento).mockReset().mockResolvedValue({});
    vi.mocked(api.removerEvento).mockReset().mockResolvedValue(null);
    // Por padrão o administrador está logado; os testes de acesso abaixo mudam isso
    vi.mocked(api.sessaoAtual).mockReset().mockReturnValue({ usuario: 'admin' });
    vi.mocked(api.login).mockReset().mockResolvedValue({ usuario: 'admin' });
    vi.mocked(api.logout).mockReset();
  });

  describe('controle de acesso (login)', () => {
    beforeEach(() => api.sessaoAtual.mockReturnValue(null));

    it('sem login, não mostra os botões de criar, editar e excluir', async () => {
      render(<App />);
      await screen.findByText('Semana de TI');
      expect(screen.queryByRole('button', { name: /novo evento/i })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /editar/i })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /excluir/i })).not.toBeInTheDocument();
    });

    it('sem login, o estado vazio não oferece cadastro', async () => {
      api.listarEventos.mockResolvedValue([]);
      render(<App />);
      expect(await screen.findByText(/entre como administrador para cadastrar/i)).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /cadastrar evento/i })).not.toBeInTheDocument();
    });

    it('faz login e libera as ações', async () => {
      render(<App />);
      await userEvent.click(await screen.findByRole('button', { name: /entrar/i }));
      await userEvent.type(screen.getByLabelText('Usuário'), 'admin');
      await userEvent.type(screen.getByLabelText('Senha'), 'segredo');
      await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Entrar' }));
      expect(api.login).toHaveBeenCalledWith('admin', 'segredo');
      expect(await screen.findByText('Bem-vindo, admin')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /novo evento/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Editar Semana de TI' })).toBeInTheDocument();
    });

    it('cancela o login', async () => {
      render(<App />);
      await userEvent.click(await screen.findByRole('button', { name: /entrar/i }));
      await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('mostra a dica de credenciais só no modo demo', async () => {
      api.modoDemo.mockReturnValue(true);
      render(<App />);
      await userEvent.click(await screen.findByRole('button', { name: /entrar/i }));
      expect(within(screen.getByRole('dialog')).getByText(/Demonstração: usuário admin/)).toBeInTheDocument();
      api.modoDemo.mockReturnValue(false);
    });
  });

  it('sai da área do administrador', async () => {
    render(<App />);
    await userEvent.click(await screen.findByRole('button', { name: 'Sair' }));
    expect(api.logout).toHaveBeenCalled();
    expect(await screen.findByText('Você saiu da área do administrador')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /novo evento/i })).not.toBeInTheDocument();
  });

  it('encerra a sessão se o servidor recusar o token ao salvar', async () => {
    api.atualizarEvento.mockRejectedValue(Object.assign(new Error('Faça login para continuar'), { status: 401 }));
    render(<App />);
    await userEvent.click(await screen.findByRole('button', { name: 'Editar Semana de TI' }));
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(await screen.findByText('Sua sessão expirou. Entre novamente.')).toBeInTheDocument();
    expect(api.logout).toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('encerra a sessão se o servidor recusar o token ao excluir', async () => {
    api.removerEvento.mockRejectedValue(Object.assign(new Error('Faça login para continuar'), { status: 401 }));
    render(<App />);
    await userEvent.click(await screen.findByRole('button', { name: 'Excluir Semana de TI' }));
    await userEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Excluir' }));
    expect(await screen.findByText('Sua sessão expirou. Entre novamente.')).toBeInTheDocument();
  });

  it('mostra o aviso de demonstração só no modo demo', async () => {
    const { unmount } = render(<App />);
    await screen.findByText('Semana de TI');
    expect(screen.queryByText(/versão de demonstração/i)).not.toBeInTheDocument();
    unmount();
    api.modoDemo.mockReturnValue(true);
    render(<App />);
    expect(await screen.findByText(/versão de demonstração/i)).toBeInTheDocument();
    api.modoDemo.mockReturnValue(false);
  });

  it('lista os eventos carregados da API', async () => {
    render(<App />);
    expect(screen.getByLabelText('Carregando')).toBeInTheDocument();
    expect(await screen.findByText('Semana de TI')).toBeInTheDocument();
  });

  it('avisa quando o servidor demora a responder', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let responder;
    api.listarEventos.mockReturnValue(new Promise((r) => { responder = r; }));
    render(<App />);
    expect(screen.queryByText(/demorando para responder/i)).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(4100));
    expect(screen.getByText(/demorando para responder/i)).toBeInTheDocument();
    await act(async () => responder([evento]));
    expect(await screen.findByText('Semana de TI')).toBeInTheDocument();
    expect(screen.queryByText(/demorando para responder/i)).not.toBeInTheDocument();
    vi.useRealTimers();
  });

  it('mostra estado vazio e permite cadastrar a partir dele', async () => {
    api.listarEventos.mockResolvedValue([]);
    render(<App />);
    expect(await screen.findByText('Nenhum evento encontrado.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /cadastrar evento/i }));
    expect(screen.getByRole('heading', { name: 'Novo evento' })).toBeInTheDocument();
  });

  it('mostra o resumo de eventos, vagas e cursos', async () => {
    api.listarEventos.mockResolvedValue([evento, { ...evento, id: 2, vagas: 50, curso: 'Medicina' }]);
    render(<App />);
    const resumo = await screen.findByRole('list', { name: 'Resumo' });
    await waitFor(() => expect(within(resumo).getByText('150')).toBeInTheDocument());
    expect(within(resumo).getAllByText('2')).toHaveLength(2);
  });

  it('mostra erro quando a API falha', async () => {
    api.listarEventos.mockRejectedValue(new Error('Falha de rede'));
    render(<App />);
    expect(await screen.findByText('Falha de rede')).toBeInTheDocument();
  });

  it('aplica filtros de busca e curso', async () => {
    render(<App />);
    await screen.findByText('Semana de TI');
    await userEvent.type(screen.getByLabelText('Buscar por título'), 'TI');
    await userEvent.selectOptions(screen.getByLabelText('Filtrar por curso'), 'Direito');
    await waitFor(() =>
      expect(api.listarEventos).toHaveBeenLastCalledWith({ busca: 'TI', curso: 'Direito' }),
    );
  });

  it('cria um evento (Create)', async () => {
    render(<App />);
    await screen.findByText('Semana de TI');
    await userEvent.click(screen.getByRole('button', { name: /novo evento/i }));
    await preencherNovo();
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(api.criarEvento).toHaveBeenCalledWith(expect.objectContaining({ titulo: 'Hackathon', vagas: 40 }));
    expect(await screen.findByText('Evento criado com sucesso')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('edita um evento (Update)', async () => {
    render(<App />);
    await userEvent.click(await screen.findByRole('button', { name: 'Editar Semana de TI' }));
    const titulo = screen.getByLabelText('Título');
    await userEvent.clear(titulo);
    await userEvent.type(titulo, 'Semana de TI 2026');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(api.atualizarEvento).toHaveBeenCalledWith(1, expect.objectContaining({ titulo: 'Semana de TI 2026' }));
    expect(await screen.findByText('Evento atualizado com sucesso')).toBeInTheDocument();
  });

  it('fecha o formulário ao cancelar', async () => {
    render(<App />);
    await userEvent.click(await screen.findByRole('button', { name: /novo evento/i }));
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('exclui um evento (Delete) e o aviso some sozinho', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    render(<App />);
    await userEvent.click(await screen.findByRole('button', { name: 'Excluir Semana de TI' }));
    const dialogo = screen.getByRole('alertdialog');
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Excluir' }));
    expect(api.removerEvento).toHaveBeenCalledWith(1);
    expect(await screen.findByText('Evento excluído')).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(3100));
    expect(screen.queryByText('Evento excluído')).not.toBeInTheDocument();
    vi.useRealTimers();
  });

  it('cancela a exclusão', async () => {
    render(<App />);
    await userEvent.click(await screen.findByRole('button', { name: 'Excluir Semana de TI' }));
    await userEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(api.removerEvento).not.toHaveBeenCalled();
  });

  it('mostra erro quando a exclusão falha', async () => {
    api.removerEvento.mockRejectedValue(new Error('Evento não encontrado'));
    render(<App />);
    await userEvent.click(await screen.findByRole('button', { name: 'Excluir Semana de TI' }));
    await userEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Excluir' }));
    expect(await screen.findByText('Evento não encontrado')).toBeInTheDocument();
  });
});
