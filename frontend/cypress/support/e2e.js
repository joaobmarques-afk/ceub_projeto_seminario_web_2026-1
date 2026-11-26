// Comandos customizados usados nos testes E2E.
// Todo evento criado pelos testes começa com "[E2E]" para poder ser limpo
// sem apagar os dados reais de desenvolvimento.
export const PREFIXO = '[E2E]';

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
  return cy.request('POST', `${Cypress.env('apiUrl')}/eventos`, evento).its('body');
});

Cypress.Commands.add('limparEventosE2E', () => {
  cy.request(`${Cypress.env('apiUrl')}/eventos?busca=${encodeURIComponent(PREFIXO)}`)
    .its('body')
    .each((ev) => cy.request('DELETE', `${Cypress.env('apiUrl')}/eventos/${ev.id}`));
});

beforeEach(() => cy.limparEventosE2E());
after(() => cy.limparEventosE2E());
