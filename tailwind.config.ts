import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",

        // ── Deep Ink (dark backgrounds) ──
        ink: {
          950: '#0A0A0F',
          900: '#111118',
          800: '#1A1A24',
          700: '#242433',
          600: '#2E2E40',
          500: '#3A3A50',
          400: '#50506A',
          300: '#6A6A88',
        },

        // ── Saffron (Indian identity, calls to action) ──
        saffron: {
          600: '#E55A00',
          500: '#FF6B1A',
          400: '#FF8C47',
          300: '#FFB380',
          200: '#FFD6B3',
          100: '#FFF0E6',
          50:  '#FFF8F2',
        },

        // ── Semantic colors ──
        'market-up':   '#00C896',
        'market-down': '#FF4560',
        verified:      '#3B82F6',
        unverified:    '#F59E0B',
        alert:         '#EF4444',

        // ── Tonal Surface System (backward compat) ──
        surface: {
          DEFAULT: 'var(--surface)',
          dim: 'var(--surface-dim)',
          'container-lowest': 'var(--surface-container-lowest)',
          'container-low': 'var(--surface-container-low)',
          'container': 'var(--surface-container)',
          'container-high': 'var(--surface-container-high)',
          'container-highest': 'var(--surface-container-highest)',
        },

        // ── Legacy brand mapping → saffron (keeps existing class usage working) ──
        brand: {
          50:  '#FFF8F2',
          100: '#FFF0E6',
          200: '#FFD6B3',
          300: '#FFB380',
          400: '#FF8C47',
          500: '#FF6B1A',
          600: '#E55A00',
          700: '#CC4D00',
          800: '#993A00',
          900: '#662700',
          950: '#331300',
        },
        accent: {
          50:  '#FFF8F2',
          100: '#FFF0E6',
          200: '#FFD6B3',
          300: '#FFB380',
          400: '#FF8C47',
          500: '#FF6B1A',
          600: '#E55A00',
          700: '#CC4D00',
          800: '#993A00',
          900: '#662700',
        },

        // ── Text ──
        'text-primary':   '#F0F0F5',
        'text-secondary': '#9090A8',
        'text-muted':     '#5A5A72',
      },

      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
        display: ['var(--font-inter)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-jetbrains)', 'JetBrains Mono', 'monospace'],
        devanagari: ['var(--font-noto-devanagari)', 'Noto Sans Devanagari', 'sans-serif'],
      },

      borderRadius: {
        '4xl': '2rem',
      },

      boxShadow: {
        'tonal': '0 1px 3px var(--shadow-ambient), 0 4px 12px var(--shadow-ambient)',
        'tonal-lg': '0 4px 16px var(--shadow-ambient), 0 8px 24px -2px var(--shadow-elevation)',
        'tonal-xl': '0 8px 32px var(--shadow-ambient), 0 16px 48px -4px var(--shadow-elevation)',
        'glow-saffron': '0 0 20px rgba(255, 107, 26, 0.15), 0 0 40px rgba(255, 107, 26, 0.05)',
        'glow-brand': '0 0 20px rgba(255, 107, 26, 0.15), 0 0 40px rgba(255, 107, 26, 0.05)',
      },

      animation: {
        'fade-up': 'fade-up 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'fade-in': 'fade-in 0.3s ease forwards',
        'slide-in': 'slide-in-from-top 0.25s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'slide-up': 'slide-up 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'shimmer': 'shimmer 2s infinite',
        'marquee': 'marquee 30s linear infinite',
        'pulse-glow': 'pulse-glow 2s ease-in-out infinite',
        'flash-green': 'flash-green 0.5s ease-out',
        'flash-red': 'flash-red 0.5s ease-out',
        'count-up': 'count-up 0.6s cubic-bezier(0.16, 1, 0.3, 1)',
        'bounce-subtle': 'bounce-subtle 0.4s ease',
        'spin-slow': 'spin 3s linear infinite',
      },

      transitionTimingFunction: {
        'spring': 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
    },
  },
  plugins: [],
};
export default config;
