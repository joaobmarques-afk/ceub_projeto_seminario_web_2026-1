import { useCallback, useEffect, useState } from 'react';
import { atualizarEvento, criarEvento, listarEventos, removerEvento } from './api';
import { CURSOS } from './utils';
import Header from './components/Header';
import EventoCard from './components/EventoCard';
import EventoForm from './components/EventoForm';
import ConfirmarExclusao from './components/ConfirmarExclusao';

export default function App() {
  const [eventos, setEventos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [filtros, setFiltros] = useState({ busca: '', curso: '' });
  const [emEdicao, setEmEdicao] = useState(null); // null = fechado; {} = novo; evento = edição
  const [paraExcluir, setParaExcluir] = useState(null);
  const [aviso, setAviso] = useState('');

  const carregar = useCallback(async () => {
    setCarregando(true);
    try {
      setEventos(await listarEventos(filtros));
      setErro('');
    } catch (e) {
      setErro(e.message);
    } finally {
      setCarregando(false);
    }
  }, [filtros]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  useEffect(() => {
    if (!aviso) return undefined;
    const t = setTimeout(() => setAviso(''), 3000);
    return () => clearTimeout(t);
  }, [aviso]);

  async function salvar(dados) {
    if (emEdicao.id) {
      await atualizarEvento(emEdicao.id, dados);
      setAviso('Evento atualizado com sucesso');
    } else {
      await criarEvento(dados);
      setAviso('Evento criado com sucesso');
    }
    setEmEdicao(null);
    await carregar();
  }

  async function confirmarExclusao() {
    try {
      await removerEvento(paraExcluir.id);
      setAviso('Evento excluído');
      await carregar();
    } catch (e) {
      setErro(e.message);
    } finally {
      setParaExcluir(null);
    }
  }

  const alterarFiltro = (e) => setFiltros({ ...filtros, [e.target.name]: e.target.value });

  return (
    <div className="tw-min-h-screen tw-bg-gray-50 tw-font-sans">
      <Header onNovo={() => setEmEdicao({})} />

      <section className="tw-bg-gradient-to-br tw-from-ceub-azul tw-to-ceub-azul-escuro tw-text-white tw-pb-16 tw-pt-10">
        <div className="container">
          <h1 className="tw-text-3xl md:tw-text-4xl tw-font-extrabold tw-m-0">Agenda de eventos acadêmicos</h1>
          <p className="tw-text-blue-100 tw-mt-2 tw-mb-0">
            Cadastre, acompanhe e organize palestras, semanas acadêmicas e workshops do UniCEUB.
          </p>
        </div>
      </section>

      <main className="container tw--mt-10 tw-pb-12">
        <div className="card tw-rounded-xl tw-m-0 tw-mb-6">
          <div className="card-content tw-grid tw-grid-cols-1 md:tw-grid-cols-3 tw-gap-4 tw-items-end tw-py-3">
            <div className="input-field tw-m-0 md:tw-col-span-2">
              <i className="material-icons prefix tw-text-ceub-azul">search</i>
              <input id="busca" name="busca" type="text" placeholder="Ex.: Hackathon" value={filtros.busca} onChange={alterarFiltro} />
              <label htmlFor="busca" className="active">Buscar por título</label>
            </div>
            <div>
              <label htmlFor="filtro-curso">Filtrar por curso</label>
              <select id="filtro-curso" name="curso" value={filtros.curso} onChange={alterarFiltro} className="browser-default">
                <option value="">Todos os cursos</option>
                {CURSOS.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
        </div>

        {erro && (
          <div className="card-panel tw-bg-red-50 tw-text-ceub-vermelho tw-rounded-lg" role="alert">
            <i className="material-icons left">error_outline</i>
            {erro}
          </div>
        )}

        {carregando ? (
          <div className="progress tw-bg-ceub-azul-claro" aria-label="Carregando">
            <div className="indeterminate tw-bg-ceub-azul" />
          </div>
        ) : eventos.length === 0 ? (
          <div className="tw-text-center tw-py-16 tw-text-gray-500">
            <i className="material-icons large tw-text-ceub-azul/40">event_busy</i>
            <p>Nenhum evento encontrado.</p>
          </div>
        ) : (
          <div className="tw-grid tw-grid-cols-1 md:tw-grid-cols-2 lg:tw-grid-cols-3 tw-gap-6">
            {eventos.map((ev) => (
              <EventoCard key={ev.id} evento={ev} onEditar={setEmEdicao} onRemover={setParaExcluir} />
            ))}
          </div>
        )}
      </main>

      <footer className="page-footer tw-bg-ceub-azul-escuro tw-py-4 tw-text-center tw-text-sm">
        <div className="container tw-text-blue-100">
          Centro Universitário de Brasília — UniCEUB · Projeto acadêmico
        </div>
      </footer>

      {emEdicao && (
        <EventoForm inicial={emEdicao} onSalvar={salvar} onCancelar={() => setEmEdicao(null)} />
      )}
      {paraExcluir && (
        <ConfirmarExclusao
          evento={paraExcluir}
          onConfirmar={confirmarExclusao}
          onCancelar={() => setParaExcluir(null)}
        />
      )}
      {aviso && (
        <div className="tw-fixed tw-bottom-6 tw-left-1/2 tw--translate-x-1/2 tw-z-50 tw-bg-ceub-azul-escuro tw-text-white tw-px-6 tw-py-3 tw-rounded-full tw-shadow-lg" role="status">
          {aviso}
        </div>
      )}
    </div>
  );
}
