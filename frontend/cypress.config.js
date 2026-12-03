import { defineConfig } from 'cypress';

export default defineConfig({
  e2e: {
    baseUrl: 'http://localhost:5173',
    specPattern: 'cypress/e2e/**/*.cy.js',
    supportFile: 'cypress/support/e2e.js',
    video: false,
    viewportWidth: 1280,
    viewportHeight: 900,
    // Credenciais de teste: no CI o backend roda sem ADMIN_PASSWORD (senha padrão de desenvolvimento)
    env: { apiUrl: 'http://localhost:5000/api', adminUsuario: 'admin', adminSenha: 'ceub2026' },
  },
});
