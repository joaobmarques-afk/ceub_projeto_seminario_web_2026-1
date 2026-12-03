import { useState } from 'react';

export default function LoginForm({ onEntrar, onCancelar, dica }) {
  const [usuario, setUsuario] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function enviar(e) {
    e.preventDefault();
    if (!usuario.trim() || !senha) {
      setErro('Informe usuário e senha');
      return;
    }
    setEnviando(true);
    try {
      await onEntrar(usuario.trim(), senha);
    } catch (err) {
      setErro(err.message);
      setSenha(''); // não mantém a senha na tela depois de um erro
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div
      className="tw-fixed tw-inset-0 tw-z-50 tw-flex tw-items-center tw-justify-center tw-bg-ceub-roxo-profundo/60 tw-backdrop-blur-sm tw-p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-login"
    >
      <form onSubmit={enviar} noValidate className="card tw-w-full tw-max-w-sm tw-rounded-2xl tw-overflow-hidden tw-m-0">
        <div className="tw-bg-gradient-to-r tw-from-ceub-roxo tw-to-ceub-roxo-escuro tw-text-white tw-px-6 tw-py-5 tw-flex tw-items-center tw-gap-2">
          <i className="material-icons">lock</i>
          <h2 id="titulo-login" className="tw-text-xl tw-font-bold tw-m-0">Área do administrador</h2>
        </div>
        <div className="card-content">
          {dica && <p className="tw-text-sm tw-text-ceub-roxo-escuro tw-bg-ceub-roxo-claro tw-rounded-lg tw-p-2 tw-mt-0">{dica}</p>}
          {erro && <p className="tw-text-ceub-perigo tw-mt-0" role="alert">{erro}</p>}
          <div className="input-field tw-mt-6">
            <input id="usuario" type="text" autoComplete="username" value={usuario} onChange={(e) => setUsuario(e.target.value)} />
            <label htmlFor="usuario" className="active">Usuário</label>
          </div>
          <div className="input-field tw-mt-6">
            <input id="senha" type="password" autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} />
            <label htmlFor="senha" className="active">Senha</label>
          </div>
        </div>
        <div className="card-action tw-flex tw-justify-end tw-gap-2">
          <button type="button" className="btn-flat waves-effect" onClick={onCancelar}>Cancelar</button>
          <button type="submit" className="btn waves-effect tw-bg-ceub-roxo" disabled={enviando}>
            {enviando ? 'Entrando...' : 'Entrar'}
          </button>
        </div>
      </form>
    </div>
  );
}
