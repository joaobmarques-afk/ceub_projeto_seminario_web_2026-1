# CEUB Eventos — Gestão de Eventos Acadêmicos

![CI](https://github.com/joaobmarques-afk/ceub_projeto_seminario_web_2026-1/actions/workflows/ci.yml/badge.svg)

Sistema CRUD para cadastrar, listar, editar e excluir eventos acadêmicos do UniCEUB (palestras, semanas acadêmicas, workshops etc.).

![Tela principal](docs/tela-principal.png)

## Versão publicada

- **Site:** https://joaobmarques-afk.github.io/ceub_projeto_seminario_web_2026-1/
- **API:** https://ceub-eventos-api.onrender.com/api/eventos

> O backend usa o plano gratuito do Render, que "dorme" depois de 15 min sem uso. O primeiro acesso pode levar até 1 minuto (o site avisa). Como o plano gratuito não guarda arquivos, os eventos voltam para os exemplos iniciais quando o servidor reinicia.

## Requisitos atendidos

| Requisito | Como foi atendido |
|---|---|
| CRUD | Criar, listar (com busca e filtro por curso), editar e excluir eventos |
| Identidade visual CEUB | Paleta roxa institucional do CEUB, tipografia Montserrat, marca UniCEUB no cabeçalho e rodapé |
| Framework front | **React 18 + Vite** |
| Tailwind + Materialize | Os dois juntos: Materialize 1.0 para componentes (cards, botões, inputs, chips, progress) e Tailwind 3 para layout/cores |
| Backend separado | Pasta `backend/` com API REST em **Flask + SQLAlchemy + SQLite** |
| Testes ≥ 80% | Backend: **99%** (pytest-cov, 28 testes). Frontend: **100% linhas / 98,8% branches** (Vitest, 30 testes). Os dois falham se a cobertura cair abaixo de 80% |
| Cypress | **8 testes E2E** cobrindo o CRUD completo, validação e filtros, com frontend e backend rodando de verdade |
| CI/CD (GitHub Actions) | `.github/workflows/ci.yml`: backend (pytest) → frontend (Vitest + build) → E2E (Cypress) → **deploy automático no GitHub Pages** |

## Estrutura

```
ceub-eventos/
├── .github/workflows/ci.yml # Pipeline de CI no GitHub Actions
├── backend/                 # API Flask
│   ├── app/
│   │   ├── __init__.py      # create_app (fábrica), CORS, handlers de erro
│   │   ├── models.py        # Modelo Evento
│   │   ├── routes.py        # Rotas REST /api/eventos
│   │   └── validators.py    # Validação dos dados
│   ├── tests/               # pytest (rotas + validação)
│   ├── requirements.txt
│   ├── pytest.ini           # cobertura mínima de 80%
│   └── run.py
└── frontend/                # React + Vite
    ├── src/
    │   ├── components/      # Header, EventoCard, EventoForm, ConfirmarExclusao
    │   ├── __tests__/       # Vitest + Testing Library
    │   ├── api.js           # Cliente HTTP da API
    │   ├── utils.js         # Formatação de data e validação
    │   ├── App.jsx
    │   └── index.css        # Tailwind + ajustes do Materialize
    ├── cypress/e2e/         # Testes E2E com Cypress
    ├── cypress.config.js
    ├── tailwind.config.js   # Cores CEUB, prefixo tw-
    └── vite.config.js       # Config de testes e cobertura
```

## Como rodar

### 1. Backend (porta 5000)

```bash
cd backend
python -m venv venv
# Windows: venv\Scripts\activate   |   Linux/Mac: source venv/bin/activate
pip install -r requirements.txt
python run.py
```

### 2. Frontend (porta 5173) — em outro terminal

```bash
cd frontend
npm install
npm run dev
```

Abra http://localhost:5173

> Se a API estiver em outro endereço, copie `.env.example` para `.env` e ajuste `VITE_API_URL`.

## Testes e cobertura

```bash
# Backend
cd backend
pytest                 # relatório no terminal + HTML em backend/htmlcov/index.html

# Frontend
cd frontend
npm run coverage       # relatório no terminal + HTML em frontend/coverage/index.html
```

### Testes E2E (Cypress)

Com o **backend rodando** (`python run.py`), na pasta `frontend`:

```bash
npm run e2e        # sobe o Vite, roda o Cypress em modo headless e encerra
npm run cy:open    # abre a interface do Cypress (com o `npm run dev` já rodando)
```

Os testes criam eventos com o prefixo `[E2E]` e apagam só esses no final, então seus dados de desenvolvimento não são afetados.

## CI/CD com GitHub Actions

O arquivo `.github/workflows/ci.yml` roda automaticamente a cada `push` e `pull request` em 3 etapas:

1. **backend**: instala as dependências e roda `pytest` (falha se a cobertura ficar abaixo de 80%) e salva o relatório HTML como artefato
2. **frontend**: `npm ci`, `npm run coverage` (mesma regra de 80%) e `npm run build`
3. **e2e**: só roda se as duas etapas anteriores passarem. Sobe a API Flask e o Vite e roda o Cypress no Chrome. Se falhar, salva os prints do Cypress e o log da API


## Publicação (deploy)

**Frontend → GitHub Pages (automático).** O job `deploy` do pipeline publica o site a cada push na `main`, depois que todos os testes passam. Configuração única: *Settings → Pages → Source: GitHub Actions*.

**Backend → Render.** O arquivo `render.yaml` descreve o serviço (gunicorn, Python 3.12, health check e eventos de exemplo com `SEED_DEMO=1`). Configuração única: no Render, *New → Blueprint* e escolher este repositório. O Render passa a atualizar a API sozinho a cada push.

Se o endereço da API no Render for diferente de `ceub-eventos-api.onrender.com`, crie a variável `API_URL` em *Settings → Secrets and variables → Actions → Variables* (ex.: `https://SEU-SERVICO.onrender.com/api`) e rode o pipeline de novo.

## Endpoints da API

| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/eventos?busca=&curso=` | Lista eventos (ordenados por data) |
| GET | `/api/eventos/<id>` | Detalha um evento |
| POST | `/api/eventos` | Cria evento |
| PUT | `/api/eventos/<id>` | Atualiza evento (parcial) |
| DELETE | `/api/eventos/<id>` | Remove evento |
| GET | `/api/health` | Status da API |

Exemplo de corpo (POST/PUT):

```json
{
  "titulo": "Semana Acadêmica de Computação",
  "descricao": "Palestras sobre IA e dados",
  "data": "2026-12-08",
  "local": "Auditório Bloco 3",
  "curso": "Ciência da Computação",
  "vagas": 200
}
```

## Decisões técnicas

- **Tailwind + Materialize sem conflito:** o Tailwind usa o prefixo `tw-` e o *preflight* (reset CSS) está desligado, para não apagar os estilos do Materialize. O Materialize cuida dos componentes, o Tailwind cuida de layout, espaçamento e das cores CEUB.
- **Validação nos dois lados:** o frontend valida antes de enviar (feedback imediato), e o backend valida de novo (segurança). Os erros do servidor aparecem embaixo de cada campo.
- **Fábrica `create_app`:** permite que os testes usem um banco SQLite em memória, isolado a cada teste.
- **Ícones e fontes locais** (`material-icons` e `@fontsource/montserrat`): o sistema funciona mesmo sem acesso ao CDN do Google.

## Identidade visual

Paleta roxa do CEUB, centralizada em `frontend/tailwind.config.js` (e espelhada em variáveis CSS em `frontend/src/index.css`):

| Token | Cor | Uso |
|---|---|---|
| `ceub-roxo` | `#5B2C83` | Cor principal: cabeçalho, botões, datas |
| `ceub-roxo-vivo` | `#7B3FB8` | Destaques e hover |
| `ceub-roxo-escuro` | `#3D1A5B` | Títulos e gradientes |
| `ceub-roxo-profundo` | `#25103A` | Rodapé e fundo dos modais |
| `ceub-roxo-claro` | `#F3ECFA` | Fundos suaves e etiquetas |
| `ceub-lilas` | `#C9A7F0` | Detalhes sobre fundo roxo |
| `ceub-perigo` | `#C62828` | Ação de excluir e mensagens de erro |

Para usar o hex exato do manual da marca (Central da Marca do UniCEUB) ou o logo oficial, troque os valores acima ou o bloco do logo em `Header.jsx`.
