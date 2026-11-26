export default function Header({ onNovo }) {
  return (
    <header className="tw-bg-ceub-azul tw-text-white tw-shadow-lg">
      <div className="tw-h-1 tw-bg-ceub-vermelho" />
      <nav className="tw-bg-transparent tw-shadow-none" role="navigation">
        <div className="nav-wrapper container tw-flex tw-items-center tw-justify-between">
          <a href="/" className="tw-flex tw-items-center tw-gap-3 tw-text-white" aria-label="Página inicial">
            {/* Troque este bloco pela imagem oficial do logo (public/logo-ceub.png) se quiser */}
            <span className="tw-font-extrabold tw-text-2xl tw-tracking-tight">
              Uni<span className="tw-text-white">CEUB</span>
            </span>
            <span className="tw-hidden sm:tw-inline tw-border-l tw-border-white/40 tw-pl-3 tw-text-sm tw-font-semibold tw-uppercase tw-tracking-widest">
              Eventos Acadêmicos
            </span>
          </a>
          <button
            type="button"
            className="btn waves-effect tw-bg-ceub-vermelho hover:tw-bg-red-700 tw-rounded-full tw-font-semibold"
            onClick={onNovo}
          >
            <i className="material-icons left">add</i>Novo evento
          </button>
        </div>
      </nav>
    </header>
  );
}
