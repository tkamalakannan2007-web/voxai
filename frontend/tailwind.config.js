/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: {
          main: '#12161f',
          card: '#161b26',
          raised: '#1b2230',
          inset: '#0e121a',
        },
        accent: {
          blue: '#3b82f6',
          purple: '#8b5cf6',
          cyan: '#06b6d4',
        },
        risk: {
          low: '#10b981',
          medium: '#f59e0b',
          high: '#f97316',
          critical: '#ef4444',
        },
        neumorphism: {
          dark: '#0d1017',
          light: '#1b2230',
          border: '#263042',
        }
      },
      boxShadow: {
        'neu-raised': '6px 6px 14px #0a0d13, -6px -6px 14px #1a2333',
        'neu-raised-sm': '3px 3px 8px #0a0d13, -3px -3px 8px #1a2333',
        'neu-inset': 'inset 4px 4px 8px #090c12, inset -4px -4px 8px #1b2434',
        'neu-btn': '4px 4px 10px #0a0d13, -4px -4px 10px #1a2333',
        'neu-btn-active': 'inset 2px 2px 5px #090c12, inset -2px -2px 5px #1b2434',
        'glow-blue': '0 0 15px rgba(59, 130, 246, 0.4)',
        'glow-red': '0 0 15px rgba(239, 68, 68, 0.4)',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      }
    },
  },
  plugins: [],
}
