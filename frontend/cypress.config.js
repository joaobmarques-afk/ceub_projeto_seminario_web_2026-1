import { defineConfig } from 'cypress';

export default defineConfig({
  e2e: {
    baseUrl: 'http://localhost:5173',
    specPattern: 'cypress/e2e/**/*.cy.js',
    supportFile: 'cypress/support/e2e.js',
    video: false,
    viewportWidth: 1280,
    viewportHeight: 900,
    // Cypress 16: valores públicos em `expose` (Cypress.expose) e sensíveis em `env` (cy.env).
    // No CI o backend roda sem ADMIN_PASSWORD, então usa a senha padrão de desenvolvimento.
    expose: { apiUrl: 'http://localhost:5000/api', adminUsuario: 'admin' },
    env: { adminSenha: 'ceub2026' },
  },
});
