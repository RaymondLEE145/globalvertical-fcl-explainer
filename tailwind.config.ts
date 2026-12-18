import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './lib/**/*.{ts,tsx}'
  ],
  safelist: [
    { pattern: /^logo-(shell|variant)--(full|compact|icon)$/ },
    { pattern: /^sheet--(right|bottom|center|full)$/ },
    { pattern: /^note-card--(info|warning|action)$/ },
    'mobile-field--wide-value'
  ],
  theme: {
    screens: {
      xs: '360px',
      sm: '390px',
      md: '768px',
      lg: '1024px',
      xl: '1440px'
    },
    extend: {
      colors: {
        navy: {
          950: '#061724',
          900: '#0B2238',
          800: '#12314D',
          700: '#1C4263'
        },
        teal: {
          700: '#0A6F63',
          600: '#0C8475',
          500: '#11A391',
          400: '#34BFAE',
          100: '#DDF4EF',
          50: '#EEF9F6'
        },
        amber: {
          700: '#85470A',
          600: '#A9580B',
          500: '#C87816',
          100: '#FFF1DC',
          50: '#FFF8EE'
        },
        warm: {
          50: '#FBFAF6',
          100: '#F5F2EA',
          200: '#EAE5D9'
        },
        ink: '#102336',
        muted: '#536578'
      },
      fontFamily: {
        sans: ['var(--font-manrope)', 'system-ui', 'Segoe UI', 'sans-serif'],
        display: ['var(--font-manrope)', 'system-ui', 'Segoe UI', 'sans-serif'],
        logo: ['Georgia', 'Times New Roman', 'serif']
      },
      boxShadow: {
        card: '0 1px 2px rgba(11,34,56,.04), 0 18px 40px -24px rgba(11,34,56,.24)',
        lift: '0 2px 4px rgba(11,34,56,.05), 0 28px 55px -28px rgba(11,34,56,.34)',
        rail: '0 8px 0 rgba(11,34,56,.10), 0 18px 28px -12px rgba(11,34,56,.32)'
      }
    }
  },
  plugins: []
};

export default config;
