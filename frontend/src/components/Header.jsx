export default function Header({ onNovo }) {
  return (
    <header className="tw-bg-ceub-roxo tw-text-white">
      <nav className="tw-bg-transparent tw-shadow-none" role="navigation">
        <div className="nav-wrapper container tw-flex tw-items-center tw-justify-between">
          <a href={import.meta.env.BASE_URL} className="tw-flex tw-items-center tw-gap-3 tw-text-white" aria-label="Página inicial">
            {/* Troque este bloco pela imagem oficial do logo (public/logo-ceub.png) se quiser */}
            <span className="tw-font-extrabold tw-text-2xl tw-tracking-tight">UniCEUB</span>
            <span className="tw-hidden sm:tw-inline tw-border-l tw-border-ceub-lilas/50 tw-pl-3 tw-text-xs tw-font-semibold tw-uppercase tw-tracking-[0.2em] tw-text-ceub-lilas">
              Eventos Acadêmicos
            </span>
          </a>
          <button
            type="button"
            className="btn waves-effect tw-bg-white tw-text-ceub-roxo tw-shadow-md"
            onClick={onNovo}
          >
            <i className="material-icons left">add</i>Novo evento
          </button>
        </div>
      </nav>
    </header>
  );
}
