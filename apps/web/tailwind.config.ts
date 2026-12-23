import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './index.html',
    './src/**/*.{ts,tsx,js,jsx}',
    './apps/web/index.html',
    './apps/web/src/**/*.{ts,tsx,js,jsx}',
  ],
  corePlugins: {
    preflight: false,
  },
  theme: {
    extend: {
      colors: {
        honey: {
          DEFAULT: 'var(--honey)',
          2: 'var(--honey-2)',
          3: 'var(--honey-3)',
          soft: 'var(--honey-soft)',
          dk: 'var(--honey-dk)',
        },
        navy: {
          DEFAULT: 'var(--navy)',
          2: 'var(--navy-2)',
        },
        ink: 'var(--ink)',
        muted: 'var(--muted)',
        bg: 'var(--bg)',
        card: 'var(--card)',
        line: 'var(--line)',
        saffron: 'var(--saffron)',
        focus: 'var(--focus)',
      },
      fontFamily: {
        heading: ['Poppins', 'Mukta', 'sans-serif'],
        sans: ['Mukta', 'Poppins', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      boxShadow: {
        hiive: 'var(--shadow)',
      },
      borderRadius: {
        hiive: 'var(--r)',
      },
      maxWidth: {
        wrap: '1200px',
      },
    },
  },
  plugins: [],
};

export default config;
