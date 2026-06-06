import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#060e1a',
          900: '#0b192C',
          800: '#0d2137',
          700: '#112942',
        },
        teal: {
          950: '#081f2a',
          900: '#0d2d3a',
          800: '#134152',
          700: '#1a5568',
        },
        cyan: {
          400: '#00ffff',
          500: '#00e5e5',
          600: '#00cccc',
        },
        mint: {
          400: '#2ecc71',
          500: '#27ae60',
          600: '#219a52',
        },
      },
      borderRadius: {
        xl: '16px',
        '2xl': '24px',
        full: '9999px',
      },
      letterSpacing: {
        tight: '-0.02em',
      },
      boxShadow: {
        'glow-cyan': '0 0 20px rgba(0, 255, 255, 0.15), 0 0 40px rgba(0, 255, 255, 0.05)',
        'glow-green': '0 0 20px rgba(46, 204, 113, 0.15), 0 0 40px rgba(46, 204, 113, 0.05)',
        'card': '0 1px 3px rgba(0, 0, 0, 0.3), 0 4px 16px rgba(0, 0, 0, 0.2)',
        'card-hover': '0 4px 12px rgba(0, 0, 0, 0.4), 0 8px 32px rgba(0, 0, 0, 0.3)',
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(ellipse at top, var(--tw-gradient-stops))',
        'gradient-vertical': 'linear-gradient(180deg, #0d2d3a 0%, #0b192C 100%)',
      },
      animation: {
        'glow-pulse': 'glow-pulse 3s ease-in-out infinite',
      },
      keyframes: {
        'glow-pulse': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.6' },
        },
      },
    },
  },
  plugins: [],
};

export default config;
