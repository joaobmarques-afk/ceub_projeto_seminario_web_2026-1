# CEUB Eventos — Gestão de Eventos Acadêmicos

![CI](https://github.com/joaobmarques-afk/ceub_projeto_seminario_web_2026-1/actions/workflows/ci.yml/badge.svg)
![Cobertura backend](https://img.shields.io/badge/cobertura%20backend-99%25-brightgreen)
![Cobertura frontend](https://img.shields.io/badge/cobertura%20frontend-99%25-brightgreen)
![OWASP Top 10](https://img.shields.io/badge/OWASP-Top%2010%20(2021)-5B2C83)

Sistema web com CRUD de eventos acadêmicos do UniCEUB (palestras, semanas acadêmicas, workshops), com frontend em React e API REST em Flask. Projeto da disciplina de Seminário Web, CEUB, 2026.

## Acesso rápido para avaliação

| O quê | Onde |
|---|---|
| **Site no ar** | https://joaobmarques-afk.github.io/ceub_projeto_seminario_web_2026-1/ |
| **Login de administrador (site no ar)** | usuário `admin` · senha `ceub2026` (credenciais de demonstração) |
| **Pipeline CI/CD** | [Aba Actions](https://github.com/joaobmarques-afk/ceub_projeto_seminario_web_2026-1/actions) |
| **Relatórios de cobertura** | Artefatos `cobertura-backend` e `cobertura-frontend` de cada execução do Actions |
| **Segurança (OWASP Top 10)** | [Seção 6](#6-segurança--owasp-top-10-2021) |

![Tela principal](docs/tela-principal.png)

## Sumário

1. [Requisitos do trabalho](#1-requisitos-do-trabalho)
2. [Funcionalidades](#2-funcionalidades)
3. [Stack](#3-stack)
4. [Arquitetura](#4-arquitetura)
5. [Estrutura do projeto](#5-estrutura-do-projeto)
6. [Segurança — OWASP Top 10](#6-segurança--owasp-top-10-2021)
7. [Testes e cobertura](#7-testes-e-cobertura)
8. [CI/CD](#8-cicd)
9. [Como executar localmente](#9-como-executar-localmente)
10. [API](#10-api)
11. [Variáveis de ambiente](#11-variáveis-de-ambiente)
12. [Decisões técnicas](#12-decisões-técnicas)
13. [Identidade visual](#13-identidade-visual)

## 1. Requisitos do trabalho

| Requisito | Status | Onde verificar |
|---|---|---|
| Sistema com CRUD | ✅ | Site no ar (login de administrador) · `backend/app/routes.py` |
| Identidade visual do CEUB | ✅ | Paleta roxa em `frontend/tailwind.config.js` · [seção 13](#13-identidade-visual) |
| Framework de frontend à escolha | ✅ | React 18 + Vite em `frontend/` |
| Tailwind + Materialize no CSS | ✅ | `frontend/tailwind.config.js` + `frontend/src/main.jsx` · [seção 12](#12-decisões-técnicas) |
| Backend separado no diretório | ✅ | `backend/` (API Flask independente) |
| Testes cobrindo ≥ 80% | ✅ | Backend **99%** · Frontend **99%** · [seção 7](#7-testes-e-cobertura) |
| Testes E2E com Cypress | ✅ | `frontend/cypress/e2e/eventos.cy.js` (11 testes) |
| Segurança alinhada ao OWASP Top 10 | ✅ | [seção 6](#6-segurança--owasp-top-10-2021) · `backend/app/security.py` |
| CI/CD no GitHub Actions | ✅ | `.github/workflows/ci.yml` |
| Site publicado | ✅ | GitHub Pages, publicado automaticamente pelo pipeline |

## 2. Funcionalidades

| Funcionalidade | Visitante | Administrador |
|---|:---:|:---:|
| Listar eventos (ordenados por data) | ✅ | ✅ |
| Buscar por título e filtrar por curso | ✅ | ✅ |
| Resumo ao vivo (eventos, vagas, cursos) | ✅ | ✅ |
| Criar evento (com validação) | — | ✅ |
| Editar evento | — | ✅ |
| Excluir evento (com confirmação) | — | ✅ |
| Login e logout | — | ✅ |

Outros detalhes: layout responsivo, estado vazio com orientação ao usuário, avisos de sucesso, sessão que expira em 1 hora e aviso quando a API demora a responder.

| Tela de login | Área do administrador |
|---|---|
| ![Login](docs/tela-login.png) | ![Administrador](docs/tela-admin.png) |

## 3. Stack

| Camada | Tecnologia | Para quê |
|---|---|---|
| Frontend | **React 18** + **Vite 8** | Interface em componentes e build |
| Estilo | **Tailwind CSS 3** + **Materialize CSS 1.0** | Layout e cores (Tailwind); componentes Material Design (Materialize) |
| Backend | **Python 3.12** + **Flask 3** | API REST |
| Banco de dados | **SQLite** via **Flask-SQLAlchemy** (ORM) | Persistência; troca para PostgreSQL só mudando `DATABASE_URL` |
| Autenticação | Token assinado com HMAC (**itsdangerous**) + hash de senha (**Werkzeug**) | Login do administrador |
| Testes backend | **pytest** + **pytest-cov** | Testes de unidade, integração e segurança |
| Testes frontend | **Vitest 5** + **Testing Library** | Testes de componentes e da página |
| Testes E2E | **Cypress 16** | Navegador real com frontend e backend rodando |
| CI/CD | **GitHub Actions** + **GitHub Pages** + **Dependabot** | Testes, auditoria, publicação e atualização de dependências |

## 4. Arquitetura

```
 Navegador
     │
     ▼
 ┌──────────────────────────┐   HTTP/JSON + token   ┌──────────────────────────┐        ┌──────────┐
 │ Frontend (React + Vite)  │ ────────────────────▶ │ Backend (Flask)          │ ─────▶ │  SQLite  │
 │ Tailwind + Materialize   │ ◀──────────────────── │ /api/eventos, /api/auth  │  ORM   │          │
 │ porta 5173               │                       │ porta 5000               │        └──────────┘
 └──────────────────────────┘                       └──────────────────────────┘
```

- O frontend só fala com o backend pela API; nunca acessa o banco diretamente.
- **Leitura é pública. Criar, editar e excluir exigem login de administrador.**
- **Versão publicada (GitHub Pages):** o GitHub Pages hospeda só arquivos estáticos e não executa Python. Por isso o site no ar roda em **modo demonstração** (`VITE_MODO_DEMO=1`): `frontend/src/apiDemo.js` simula a API no navegador, com as mesmas regras de validação e login, e os dados ficam no `localStorage` de quem acessa. A API Flask completa roda localmente (seção 9) e é a usada pelos testes do CI.

## 5. Estrutura do projeto

```
ceub_projeto_seminario_web_2026-1/
├── .github/
│   ├── workflows/ci.yml          # Pipeline: testes, auditoria, E2E e publicação
│   └── dependabot.yml            # Atualização semanal de dependências
├── backend/                      # API REST (Python/Flask) — independente do frontend
│   ├── app/
│   │   ├── __init__.py           # create_app(): configuração, CORS, cabeçalhos, erros
│   │   ├── models.py             # Modelo Evento (tabela do banco)
│   │   ├── routes.py             # Rotas do CRUD (escrita protegida por login)
│   │   ├── security.py           # Login, token, limite de tentativas, cabeçalhos
│   │   ├── validators.py         # Validação dos dados de entrada
│   │   └── seed.py               # Eventos de exemplo (SEED_DEMO=1)
│   ├── tests/                    # pytest: API, validação, segurança, seed
│   ├── requirements.txt
│   ├── pytest.ini                # Cobertura mínima de 80%
│   └── run.py                    # Inicia o servidor
├── frontend/                     # Interface (React + Vite)
│   ├── src/
│   │   ├── components/           # Header, EventoCard, EventoForm, LoginForm, ConfirmarExclusao
│   │   ├── __tests__/            # Vitest + Testing Library
│   │   ├── App.jsx               # Página principal e estado da aplicação
│   │   ├── api.js                # Cliente HTTP, sessão e token
│   │   ├── apiDemo.js            # Simulação da API para o GitHub Pages
│   │   ├── utils.js              # Formatação e validação no cliente
│   │   └── index.css             # Tailwind + ajustes do Materialize
│   ├── cypress/e2e/              # Testes E2E
│   ├── tailwind.config.js        # Paleta CEUB, prefixo tw-, preflight desligado
│   └── vite.config.js            # Build e configuração de testes/cobertura
└── docs/                         # Imagens do README
```

## 6. Segurança — OWASP Top 10 (2021)

Cada item do [OWASP Top 10](https://owasp.org/Top10/) foi analisado. A tabela mostra a medida aplicada, onde ela está no código e o teste automatizado que a comprova.

| # | Risco | Medida aplicada | Onde | Teste |
|---|---|---|---|---|
| **A01** | Quebra de controle de acesso | Criar, editar e excluir exigem token válido (`@requer_login`); leitura é pública; sem login, a interface esconde as ações | `security.py`, `routes.py`, `App.jsx` | `test_escrita_sem_login_e_bloqueada`, Cypress "visitante sem login" |
| **A02** | Falhas criptográficas | Senha guardada só como hash (Werkzeug/scrypt); token assinado com HMAC e validade de 1 h; segredos lidos de variáveis de ambiente; site publicado em HTTPS; HSTS quando servido por HTTPS | `security.py`, `__init__.py` | `test_senha_nao_fica_em_texto_puro`, `test_token_assinado_com_outra_chave_e_recusado`, `test_hsts_em_https` |
| **A03** | Injeção (SQL e XSS) | ORM com SQL parametrizado; validação de tipos e tamanhos no servidor; busca limitada a 120 caracteres; o React escapa todo texto exibido; respostas sempre em JSON | `routes.py`, `validators.py` | `test_busca_com_sql_injection_nao_afeta_o_banco`, `test_html_e_guardado_como_texto` |
| **A04** | Design inseguro | Limite de 5 tentativas de login por IP a cada 5 min (HTTP 429); corpo de requisição limitado a 16 KB; só campos permitidos são aceitos (evita *mass assignment*); confirmação antes de excluir | `security.py`, `validators.py` | `test_login_bloqueado_apos_5_falhas`, `test_corpo_grande_demais_e_recusado`, `test_campos_desconhecidos_sao_ignorados` |
| **A05** | Configuração incorreta | Modo debug desligado por padrão; CORS restrito às origens configuradas; cabeçalhos `X-Content-Type-Options`, `X-Frame-Options`, `Content-Security-Policy`, `Referrer-Policy` e `Cache-Control`; erro 500 sem detalhes internos | `__init__.py`, `security.py`, `run.py` | `test_cabecalhos_de_seguranca`, `test_cors_so_libera_origens_configuradas`, `test_erro_interno_nao_expoe_detalhes` |
| **A06** | Componentes vulneráveis | `pip-audit` e `npm audit` no pipeline (falha com vulnerabilidade alta ou crítica); Dependabot semanal; dependências atualizadas (Vite 8, Vitest 5, Cypress 16) | `ci.yml`, `dependabot.yml` | Etapas de auditoria do Actions |
| **A07** | Falhas de identificação e autenticação | Mensagem genérica no login (não revela se o erro foi no usuário ou na senha); comparação em tempo constante; sessão expira em 1 h; token no `sessionStorage` (some ao fechar o navegador); senha apagada da tela após erro | `security.py`, `api.js`, `LoginForm.jsx` | `test_login_errado_tem_mensagem_generica`, `test_token_expirado_e_recusado` |
| **A08** | Falhas de integridade | `package-lock.json` + `npm ci` (instalação reproduzível); pipeline com permissão só de leitura por padrão; publicação só depois de todos os testes passarem | `ci.yml` | Pipeline |
| **A09** | Falhas de log e monitoramento | Logs de login (sucesso, falha e bloqueio) e de toda criação, edição e exclusão, com usuário e IP | `security.py`, `routes.py` | `test_login_errado_tem_mensagem_generica`, `test_alteracoes_sao_registradas_no_log` |
| **A10** | SSRF | Não se aplica: o backend não faz requisições para URLs externas | — | — |

### Limitações conhecidas (riscos aceitos)

- **Materialize CSS 1.0** tem um alerta de XSS ([GHSA-7jvx-f994-rfw2](https://github.com/advisories/GHSA-7jvx-f994-rfw2)) sem correção publicada. O framework é exigido pelo trabalho, e o alerta afeta só os componentes JavaScript dele; este projeto carrega **apenas o CSS** (`materialize.min.css`), então o código vulnerável não é executado. Por isso o pipeline bloqueia vulnerabilidades altas e críticas, e este alerta (moderado) fica documentado aqui.
- **Modo demonstração:** no site publicado, o login é simulado no navegador e as credenciais de demonstração aparecem na tela. Serve para avaliação. A segurança real (hash, token assinado, limite de tentativas) está no backend Flask.
- **Usuário único:** há um único administrador, configurado por variáveis de ambiente. Para produção, o próximo passo seria uma tabela de usuários com papéis.

## 7. Testes e cobertura

| Nível | Ferramenta | Testes | Cobertura | Onde |
|---|---|---|---|---|
| Backend (unidade, integração, segurança) | pytest + pytest-cov | **63** | **99%** | `backend/tests/` |
| Frontend (componentes e página) | Vitest + Testing Library | **61** | **99%** das linhas | `frontend/src/__tests__/` |
| Ponta a ponta (navegador real) | Cypress | **11** | — | `frontend/cypress/e2e/` |

- A cobertura mínima de **80%** é obrigatória: `--cov-fail-under=80` (`backend/pytest.ini`) e `thresholds` (`frontend/vite.config.js`). Se cair, o pipeline falha.
- Os testes de segurança ficam em `backend/tests/test_security.py`, organizados pelos itens do OWASP.
- O Cypress testa o controle de acesso, o login pela tela e o CRUD completo. Os eventos criados por ele começam com `[E2E]` e são apagados no final.

```bash
cd backend && pytest            # relatório em backend/htmlcov/index.html
cd frontend && npm run coverage # relatório em frontend/coverage/index.html
cd frontend && npm run e2e      # Cypress (com o backend rodando)
```

## 8. CI/CD

O pipeline (`.github/workflows/ci.yml`) roda a cada push e pull request:

```
 ┌───────────────────────────────┐
 │ Backend: pip-audit + pytest   │──┐
 └───────────────────────────────┘  │   ┌────────────────────┐   ┌───────────────────────────┐
                                    ├──▶│ E2E: Cypress       │──▶│ Deploy: GitHub Pages      │
 ┌───────────────────────────────┐  │   │ (API + site reais) │   │ (só na main, só se passar)│
 │ Frontend: npm audit + Vitest  │──┘   └────────────────────┘   └───────────────────────────┘
 │ + build                       │
 └───────────────────────────────┘
```

Se qualquer etapa falhar, nada é publicado. Os relatórios de cobertura ficam salvos como artefatos de cada execução.

## 9. Como executar localmente

**Pré-requisitos:** Git, Python 3.10+ e Node.js 22+.

```bash
git clone https://github.com/joaobmarques-afk/ceub_projeto_seminario_web_2026-1.git
cd ceub_projeto_seminario_web_2026-1
```

**Terminal 1 — backend**

```bash
cd backend
python -m venv venv
venv\Scripts\activate            # Mac/Linux: source venv/bin/activate
pip install -r requirements.txt
python run.py                    # http://127.0.0.1:5000
```

Opcional: para começar com 4 eventos de exemplo, defina `SEED_DEMO=1` antes de `python run.py` (PowerShell: `$env:SEED_DEMO="1"`).

**Terminal 2 — frontend**

```bash
cd frontend
npm install
npm run dev                      # http://localhost:5173
```

**Login local:** usuário `admin`, senha `ceub2026` (padrão de desenvolvimento; defina `ADMIN_PASSWORD` para trocar).

## 10. API

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| POST | `/api/auth/login` | Público | Recebe `{usuario, senha}` e devolve `{token, usuario, expira_em}` |
| GET | `/api/eventos?busca=&curso=` | Público | Lista eventos ordenados por data |
| GET | `/api/eventos/<id>` | Público | Detalha um evento |
| POST | `/api/eventos` | 🔒 Administrador | Cria um evento |
| PUT | `/api/eventos/<id>` | 🔒 Administrador | Atualiza um evento (parcial) |
| DELETE | `/api/eventos/<id>` | 🔒 Administrador | Remove um evento |
| GET | `/api/health` | Público | Status da API |

Rotas 🔒 exigem o cabeçalho `Authorization: Bearer <token>`.

| Código | Quando |
|---|---|
| 200 / 201 / 204 | Sucesso |
| 400 | Dados inválidos (resposta traz os erros por campo) |
| 401 | Sem login, token inválido/vencido ou senha errada |
| 404 | Evento ou rota inexistente |
| 413 | Requisição maior que 16 KB |
| 429 | Muitas tentativas de login |

```json
POST /api/eventos
{
  "titulo": "Semana Acadêmica de Computação",
  "descricao": "Palestras sobre IA e dados",
  "data": "2026-12-08",
  "local": "Auditório Bloco 3",
  "curso": "Ciência da Computação",
  "vagas": 200
}
```

## 11. Variáveis de ambiente

| Variável | Padrão | Descrição |
|---|---|---|
| `ADMIN_USER` | `admin` | Usuário administrador |
| `ADMIN_PASSWORD` | `ceub2026` (só desenvolvimento, com aviso no log) | Senha do administrador. **Obrigatório definir em produção** |
| `SECRET_KEY` | Aleatória a cada início | Chave que assina os tokens. Defina em produção para os logins sobreviverem a reinícios |
| `TOKEN_VALIDADE` | `3600` | Validade do login, em segundos |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Sites que podem chamar a API |
| `DATABASE_URL` | `sqlite:///eventos.db` | Banco de dados |
| `SEED_DEMO` | desligado | `1` cria 4 eventos de exemplo se o banco estiver vazio |
| `FLASK_DEBUG` | desligado | `1` liga o modo debug (só em desenvolvimento) |
| `VITE_API_URL` | `http://localhost:5000/api` | (Frontend) Endereço da API |
| `VITE_MODO_DEMO` | desligado | (Frontend) `1` usa a simulação da API no navegador |

## 12. Decisões técnicas

- **Tailwind + Materialize sem conflito:** as classes do Tailwind usam o prefixo `tw-` e o *preflight* (reset CSS do Tailwind) está desligado, para não apagar os estilos do Materialize. O Materialize fornece os componentes; o Tailwind cuida de layout, espaçamento e cores.
- **Validação em duas camadas:** o frontend valida para dar resposta imediata; o backend valida de novo, porque uma requisição pode chegar à API sem passar pelo site.
- **Padrão fábrica (`create_app`):** cada teste cria uma aplicação com banco SQLite em memória, isolado.
- **Token assinado em vez de sessão no servidor:** a API fica sem estado (*stateless*), o que facilita escalar; a assinatura HMAC impede falsificar o token.
- **Modo demonstração no GitHub Pages:** permite deixar o sistema no ar sem servidor pago, mantendo o mesmo comportamento da API.
- **Ícones e fontes locais** (`material-icons`, `@fontsource/montserrat`): o site não depende de CDN externo.

## 13. Identidade visual

Paleta roxa do CEUB, centralizada em `frontend/tailwind.config.js`:

| Token | Cor | Uso |
|---|---|---|
| `ceub-roxo` | `#5B2C83` | Cor principal: cabeçalho, botões, datas |
| `ceub-roxo-vivo` | `#7B3FB8` | Destaques e hover |
| `ceub-roxo-escuro` | `#3D1A5B` | Títulos e gradientes |
| `ceub-roxo-profundo` | `#25103A` | Rodapé e fundo dos modais |
| `ceub-roxo-claro` | `#F3ECFA` | Fundos suaves e etiquetas |
| `ceub-lilas` | `#C9A7F0` | Detalhes sobre fundo roxo |
| `ceub-perigo` | `#C62828` | Excluir e mensagens de erro |

Tipografia: Montserrat. Marca UniCEUB no cabeçalho e no rodapé.

---

**Autor:** João Pedro de Barros Marques — Ciência da Computação, CEUB
