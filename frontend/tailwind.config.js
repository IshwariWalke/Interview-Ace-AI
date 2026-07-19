/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          indigo: '#4F46E5',
          purple: '#9333EA',
          cyan: '#22D3EE',
          'indigo-light': '#818CF8',
          'purple-light': '#C084FC',
        },
        surface: {
          DEFAULT: '#0B0F19', // dark mode base
          raised: '#12172A',
          light: '#F8FAFC', // light mode base
          'light-raised': '#FFFFFF',
        },
        ink: {
          DEFAULT: '#E5E7EB', // dark mode text
          muted: '#94A3B8',
          light: '#0F172A', // light mode text
          'light-muted': '#475569',
        },
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'sans-serif'],
        body: ['"Inter"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      backgroundImage: {
        'brand-gradient': 'linear-gradient(115deg, #4F46E5 0%, #9333EA 55%, #22D3EE 100%)',
        'brand-gradient-soft': 'linear-gradient(115deg, rgba(79,70,229,0.15) 0%, rgba(147,51,234,0.15) 55%, rgba(34,211,238,0.15) 100%)',
      },
      boxShadow: {
        glow: '0 0 40px -10px rgba(147, 51, 234, 0.45)',
      },
      keyframes: {
        pulseWave: {
          '0%, 100%': { transform: 'scaleY(0.3)' },
          '50%': { transform: 'scaleY(1)' },
        },
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        pulseWave: 'pulseWave 1s ease-in-out infinite',
        fadeUp: 'fadeUp 0.5s ease-out both',
      },
      borderRadius: {
        xl2: '1.25rem',
      },
    },
  },
  plugins: [],
};
