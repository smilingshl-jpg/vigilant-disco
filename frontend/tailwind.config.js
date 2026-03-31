/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // ── Don's Den Design System ───────────────────────────────
        canvas:        '#020617',   // login / deepest bg
        base:          '#0b1326',   // dashboard canvas
        surface:       '#0f172a',   // sidebars
        'surface-hi':  '#1e293b',   // elevated cards
        'surface-top': '#2d3449',   // inputs, tooltips
        'surface-lo':  '#060e20',   // deepest panels
        'card':        '#1e293b',   // card bg
        'card-hi':     '#1a2236',   // subtle card variant
        primary:       '#c0c1ff',   // indigo light
        'primary-dim': '#6366f1',   // indigo mid — buttons
        'primary-bg':  '#8083ff',   // gradient mid
        'on-primary':  '#ffffff',   // text on filled primary
        'text-main':   '#dae2fd',   // body text
        'text-muted':  '#6b7a99',   // metadata / placeholders
        accent:        '#ffb783',   // warm tertiary — AI rec
        border:        '#1e293b',   // subtle dividers
        // TAC badge colours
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
        fadeIn:       { from: { opacity: 0 },                           to: { opacity: 1 } },
        slideUp:      { from: { opacity: 0, transform: 'translateY(10px)' }, to: { opacity: 1, transform: 'translateY(0)' } },
        slideInRight: { from: { opacity: 0, transform: 'translateX(10px)' }, to: { opacity: 1, transform: 'translateX(0)' } },
        pulseSoft:    { '0%,100%': { opacity: 1 }, '50%': { opacity: 0.4 } },
      },
    },
  },
  plugins: [],
};
