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
        display: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        body:    ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
      },
      backdropBlur: {
        xs: '2px',
      },
      animation: {
        'fade-in':    'fadeIn 0.3s ease-out',
        'slide-up':   'slideUp 0.35s cubic-bezier(0.23,1,0.32,1)',
        'slide-in-r': 'slideInRight 0.35s cubic-bezier(0.23,1,0.32,1)',
        'pulse-soft': 'pulseSoft 2s ease-in-out infinite',
        'fade-up':    'fadeUp 0.3s cubic-bezier(0.16,1,0.3,1) both',
        'scale-in':   'scaleIn 0.25s cubic-bezier(0.16,1,0.3,1) both',
        'slide-down': 'slideDown 0.25s cubic-bezier(0.16,1,0.3,1) both',
        'float':      'floatAnim 3s ease-in-out infinite',
        'shake':      'shakeAnim 0.35s ease-out',
        'shimmer':    'shimmerAnim 1.8s linear infinite',
      },
      keyframes: {
        fadeIn:       { from: { opacity: 0 },                                to: { opacity: 1 } },
        slideUp:      { from: { opacity: 0, transform: 'translateY(12px)' }, to: { opacity: 1, transform: 'translateY(0)' } },
        slideInRight: { from: { opacity: 0, transform: 'translateX(12px)' }, to: { opacity: 1, transform: 'translateX(0)' } },
        pulseSoft:    { '0%,100%': { opacity: 1 }, '50%': { opacity: 0.4 } },
        fadeUp:       { from: { opacity: 0, transform: 'translateY(10px)' },  to: { opacity: 1, transform: 'translateY(0)' } },
        scaleIn:      { from: { opacity: 0, transform: 'scale(0.95)' },      to: { opacity: 1, transform: 'scale(1)' } },
        slideDown:    { from: { opacity: 0, transform: 'translateY(-10px)' }, to: { opacity: 1, transform: 'translateY(0)' } },
        floatAnim:    { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-5px)' } },
        shakeAnim:    { '0%,100%': { transform: 'translateX(0)' }, '20%': { transform: 'translateX(-4px)' }, '40%': { transform: 'translateX(4px)' }, '60%': { transform: 'translateX(-3px)' }, '80%': { transform: 'translateX(3px)' } },
        shimmerAnim:  { from: { backgroundPosition: '-200% 0' }, to: { backgroundPosition: '200% 0' } },
      },
    },
  },
  plugins: [],
};
