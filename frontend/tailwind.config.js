/** @type {import('tailwindcss').Config} */
export default {
  // Prefixo "tw-" evita conflito de nomes com as classes do Materialize
  prefix: 'tw-',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  // O reset do Tailwind (preflight) fica desligado para não sobrescrever o Materialize
  corePlugins: { preflight: false },
  theme: {
    extend: {
      // Identidade visual CEUB — ajuste os hex com o manual da "Central da Marca" do UniCEUB
      colors: {
        ceub: {
          azul: '#002F6C',
          'azul-escuro': '#001B40',
          'azul-claro': '#E8EEF7',
          vermelho: '#E30613',
        },
      },
      fontFamily: { sans: ['Montserrat', 'Roboto', 'sans-serif'] },
    },
  },
  plugins: [],
};
