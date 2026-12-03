import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import EventoCard from '../components/EventoCard';
import EventoForm from '../components/EventoForm';
import ConfirmarExclusao from '../components/ConfirmarExclusao';
import Header from '../components/Header';
import LoginForm from '../components/LoginForm';

const evento = {
  id: 1, titulo: 'Semana de TI', descricao: 'Palestras', data: '2026-12-10',
  local: 'Bloco 3', curso: 'Ciência da Computação', vagas: 100,
};

describe('Header', () => {
  it('logado: mostra o usuário e dispara Novo evento e Sair', async () => {
    const onNovo = vi.fn();
    const onSair = vi.fn();
    render(<Header usuario="admin" onNovo={onNovo} onSair={onSair} onEntrar={vi.fn()} />);
    expect(screen.getByText('admin')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /novo evento/i }));
    await userEvent.click(screen.getByRole('button', { name: 'Sair' }));
    expect(onNovo).toHaveBeenCalled();
    expect(onSair).toHaveBeenCalled();
  });

  it('sem login: mostra só o botão Entrar', async () => {
    const onEntrar = vi.fn();
    render(<Header usuario={null} onNovo={vi.fn()} onSair={vi.fn()} onEntrar={onEntrar} />);
    expect(screen.queryByRole('button', { name: /novo evento/i })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /entrar/i }));
    expect(onEntrar).toHaveBeenCalled();
  });
});

describe('LoginForm', () => {
  it('exige usuário e senha antes de enviar', async () => {
    const onEntrar = vi.fn();
    render(<LoginForm onEntrar={onEntrar} onCancelar={vi.fn()} />);
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Informe usuário e senha');
    expect(onEntrar).not.toHaveBeenCalled();
  });

  it('envia as credenciais e usa campo de senha oculto', async () => {
    const onEntrar = vi.fn().mockResolvedValue();
    render(<LoginForm onEntrar={onEntrar} onCancelar={vi.fn()} />);
    expect(screen.getByLabelText('Senha')).toHaveAttribute('type', 'password');
    await userEvent.type(screen.getByLabelText('Usuário'), '  admin ');
    await userEvent.type(screen.getByLabelText('Senha'), 'segredo');
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(onEntrar).toHaveBeenCalledWith('admin', 'segredo');
  });

  it('mostra o erro e limpa a senha quando o login falha', async () => {
    const onEntrar = vi.fn().mockRejectedValue(new Error('Usuário ou senha inválidos'));
    render(<LoginForm onEntrar={onEntrar} onCancelar={vi.fn()} dica="Dica de teste" />);
    expect(screen.getByText('Dica de teste')).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Usuário'), 'admin');
    await userEvent.type(screen.getByLabelText('Senha'), 'errada');
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(await screen.findByText('Usuário ou senha inválidos')).toBeInTheDocument();
    expect(screen.getByLabelText('Senha')).toHaveValue('');
  });
});

describe('EventoCard', () => {
  it('exibe as informações e aciona editar/excluir', async () => {
    const onEditar = vi.fn();
    const onRemover = vi.fn();
    render(<EventoCard evento={evento} podeEditar onEditar={onEditar} onRemover={onRemover} />);
    expect(screen.getByText('Semana de TI')).toBeInTheDocument();
    expect(screen.getByText('DEZ')).toBeInTheDocument();
    expect(screen.getByText('100 vagas')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Editar Semana de TI' }));
    await userEvent.click(screen.getByRole('button', { name: 'Excluir Semana de TI' }));
    expect(onEditar).toHaveBeenCalledWith(evento);
    expect(onRemover).toHaveBeenCalledWith(evento);
  });

  it('sem permissão, não mostra Editar e Excluir', () => {
    render(<EventoCard evento={evento} onEditar={vi.fn()} onRemover={vi.fn()} />);
    expect(screen.queryByRole('button', { name: /editar/i })).not.toBeInTheDocument();
  });

  it('não exibe parágrafo de descrição quando vazia', () => {
    render(<EventoCard evento={{ ...evento, descricao: '' }} onEditar={vi.fn()} onRemover={vi.fn()} />);
    expect(screen.queryByText('Palestras')).not.toBeInTheDocument();
  });
});

describe('EventoForm', () => {
  it('mostra erros de validação e não envia', async () => {
    const onSalvar = vi.fn();
    render(<EventoForm inicial={{}} onSalvar={onSalvar} onCancelar={vi.fn()} />);
    expect(screen.getByRole('heading', { name: 'Novo evento' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(screen.getAllByText('Campo obrigatório')).toHaveLength(5);
    expect(onSalvar).not.toHaveBeenCalled();
  });

  it('envia os dados preenchidos com vagas numéricas', async () => {
    const onSalvar = vi.fn().mockResolvedValue();
    render(<EventoForm inicial={{}} onSalvar={onSalvar} onCancelar={vi.fn()} />);
    await userEvent.type(screen.getByLabelText('Título'), 'Hackathon');
    await userEvent.type(screen.getByLabelText('Descrição'), '24h de código');
    await userEvent.type(screen.getByLabelText('Data'), '2026-12-20');
    await userEvent.type(screen.getByLabelText('Vagas'), '40');
    await userEvent.type(screen.getByLabelText('Local'), 'Lab 5');
    await userEvent.selectOptions(screen.getByLabelText('Curso'), 'Direito');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(onSalvar).toHaveBeenCalledWith({
      titulo: 'Hackathon', descricao: '24h de código', data: '2026-12-20',
      local: 'Lab 5', curso: 'Direito', vagas: 40,
    });
  });

  it('em modo edição preenche os campos e não envia o id', async () => {
    const onSalvar = vi.fn().mockResolvedValue();
    render(<EventoForm inicial={evento} onSalvar={onSalvar} onCancelar={vi.fn()} />);
    expect(screen.getByRole('heading', { name: 'Editar evento' })).toBeInTheDocument();
    expect(screen.getByLabelText('Título')).toHaveValue('Semana de TI');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(onSalvar.mock.calls[0][0]).not.toHaveProperty('id');
  });

  it('exibe erros vindos do servidor', async () => {
    const onSalvar = vi.fn()
      .mockRejectedValueOnce(Object.assign(new Error('x'), { erros: { local: 'Máximo de 120 caracteres' } }))
      .mockRejectedValueOnce(new Error('Servidor fora do ar'));
    render(<EventoForm inicial={evento} onSalvar={onSalvar} onCancelar={vi.fn()} />);
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(await screen.findByText('Máximo de 120 caracteres')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(await screen.findByText('Servidor fora do ar')).toBeInTheDocument();
  });

  it('cancela', async () => {
    const onCancelar = vi.fn();
    render(<EventoForm inicial={{}} onSalvar={vi.fn()} onCancelar={onCancelar} />);
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(onCancelar).toHaveBeenCalled();
  });
});

describe('ConfirmarExclusao', () => {
  it('confirma e cancela', async () => {
    const onConfirmar = vi.fn();
    const onCancelar = vi.fn();
    render(<ConfirmarExclusao evento={evento} onConfirmar={onConfirmar} onCancelar={onCancelar} />);
    expect(screen.getByText('Semana de TI')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Excluir' }));
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(onConfirmar).toHaveBeenCalled();
    expect(onCancelar).toHaveBeenCalled();
  });
});
