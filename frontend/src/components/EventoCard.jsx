import { formatarData } from '../utils';

export default function EventoCard({ evento, onEditar, onRemover }) {
  const data = formatarData(evento.data);
  return (
    <article className="card hoverable tw-rounded-xl tw-overflow-hidden tw-m-0 tw-h-full tw-flex tw-flex-col">
      <div className="tw-flex tw-items-stretch">
        <div className="tw-bg-ceub-azul tw-text-white tw-flex tw-flex-col tw-items-center tw-justify-center tw-px-5 tw-py-4 tw-min-w-[84px]">
          <span className="tw-text-3xl tw-font-extrabold tw-leading-none">{data.dia}</span>
          <span className="tw-text-xs tw-font-semibold tw-tracking-widest tw-text-red-200">{data.mes}</span>
          <span className="tw-text-xs tw-opacity-70">{data.ano}</span>
        </div>
        <div className="card-content tw-flex-1 tw-py-4">
          <span className="chip tw-bg-ceub-azul-claro tw-text-ceub-azul tw-font-semibold tw-text-xs tw-h-auto tw-leading-snug tw-py-1 tw-mb-1">
            {evento.curso}
          </span>
          <h3 className="tw-text-lg tw-font-bold tw-text-ceub-azul-escuro tw-m-0 tw-mt-1">{evento.titulo}</h3>
        </div>
      </div>
      <div className="card-content tw-pt-2 tw-flex-1">
        {evento.descricao && <p className="tw-text-gray-600 tw-mb-3">{evento.descricao}</p>}
        <p className="tw-flex tw-items-center tw-gap-1 tw-text-sm tw-text-gray-700">
          <i className="material-icons tiny tw-text-ceub-vermelho">place</i>
          {evento.local}
        </p>
        <p className="tw-flex tw-items-center tw-gap-1 tw-text-sm tw-text-gray-700">
          <i className="material-icons tiny tw-text-ceub-vermelho">groups</i>
          {evento.vagas} vagas
        </p>
      </div>
      <div className="card-action tw-flex tw-justify-end tw-gap-2">
        <button
          type="button"
          className="btn-flat waves-effect tw-text-ceub-azul tw-font-semibold"
          onClick={() => onEditar(evento)}
          aria-label={`Editar ${evento.titulo}`}
        >
          <i className="material-icons left">edit</i>Editar
        </button>
        <button
          type="button"
          className="btn-flat waves-effect tw-text-ceub-vermelho tw-font-semibold"
          onClick={() => onRemover(evento)}
          aria-label={`Excluir ${evento.titulo}`}
        >
          <i className="material-icons left">delete</i>Excluir
        </button>
      </div>
    </article>
  );
}
