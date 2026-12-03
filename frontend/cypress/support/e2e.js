// Comandos customizados usados nos testes E2E.
// Todo evento criado pelos testes começa com "[E2E]" para poder ser limpo
// sem apagar os dados reais de desenvolvimento.
export const PREFIXO = '[E2E]';
const CHAVE_SESSAO = 'ceub-eventos-sessao';

// Faz login direto na API e guarda o token para os outros comandos
Cypress.Commands.add('loginApi', () =>
  cy.env(['adminSenha']).then(({ adminSenha }) =>
    cy.request({
      method: 'POST',
      url: `${Cypress.expose('apiUrl')}/auth/login`,
      body: { usuario: Cypress.expose('adminUsuario'), senha: adminSenha },
      log: false, // não mostra a senha no log do Cypress
    }).its('body')));

const comToken = (opcoes) => cy.loginApi().then(({ token }) =>
  cy.request({ ...opcoes, headers: { Authorization: `Bearer ${token}` } }));

// Abre o site já logado (grava a sessão antes de a página carregar)
Cypress.Commands.add('visitLogado', (caminho = '/') => {
  cy.loginApi().then(({ token, usuario, expira_em: expiraEm }) => {
    cy.visit(caminho, {
      onBeforeLoad(win) {
        win.sessionStorage.setItem(CHAVE_SESSAO, JSON.stringify({ token, usuario, expiraEm: Date.now() + expiraEm * 1000 }));
      },
    });
  });
});

Cypress.Commands.add('criarEventoApi', (dados = {}) => {
  const evento = {
    titulo: `${PREFIXO} Evento`,
    descricao: 'Criado pelo Cypress',
    data: '2027-03-10',
    local: 'Bloco 1',
    curso: 'Ciência da Computação',
    vagas: 50,
    ...dados,
  };
  return comToken({ method: 'POST', url: `${Cypress.expose('apiUrl')}/eventos`, body: evento }).its('body');
});

Cypress.Commands.add('limparEventosE2E', () => {
  cy.request(`${Cypress.expose('apiUrl')}/eventos?busca=${encodeURIComponent(PREFIXO)}`)
    .its('body')
    .each((ev) => comToken({ method: 'DELETE', url: `${Cypress.expose('apiUrl')}/eventos/${ev.id}` }));
});

beforeEach(() => cy.limparEventosE2E());
after(() => cy.limparEventosE2E());
