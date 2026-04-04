/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // ── CSS-variable-backed tokens (switch with html.light / html.dark) ──
        canvas:        'var(--bg)',
        base:          'var(--bg)',
        surface:       'var(--surface)',
        'surface-hi':  'var(--surface-hi)',
        'surface-top': 'var(--surface-top)',
        'surface-lo':  'var(--surface-lo)',
        'card':        'var(--surface-hi)',
        'card-hi':     'var(--surface-hi)',
        primary:       'var(--primary)',
        'primary-dim': 'var(--primary-dim)',
        'primary-bg':  'var(--primary-dim)',
        'on-primary':  '#ffffff',
        'text-main':   'var(--text)',
        'text-muted':  'var(--text-muted)',
        accent:        'var(--accent)',
        border:        'var(--border)',
        // TAC badge colours — same in both themes
        tac_K: '#60a5fa',
        tac_A: '#34d399',
        tac_T: '#f472b6',
        tac_C: '#fbbf24',
      },
      fontFamily: {
        display: ['"Newsreader"', 'Georgia', 'serif'],
        body:    ['"Inter"', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
      },
      backdropBlur: {
        xs: '2px',
      },
      animation: {
        'fade-in':    'fadeIn 0.2s ease-out',
        'slide-up':   'slideUp 0.25s cubic-bezier(0.23,1,0.32,1)',
        'slide-in-r': 'slideInRight 0.25s cubic-bezier(0.23,1,0.32,1)',
        'pulse-soft': 'pulseSoft 2s ease-in-out infinite',
      },
      keyframes: {
        fadeIn:       { from: { opacity: 0 },                                to: { opacity: 1 } },
        slideUp:      { from: { opacity: 0, transform: 'translateY(10px)' }, to: { opacity: 1, transform: 'translateY(0)' } },
        slideInRight: { from: { opacity: 0, transform: 'translateX(10px)' }, to: { opacity: 1, transform: 'translateX(0)' } },
        pulseSoft:    { '0%,100%': { opacity: 1 }, '50%': { opacity: 0.4 } },
      },
    },
  },
  plugins: [],
};
