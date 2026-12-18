/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        /* Deep pine courtyard greens */
        base: {
          950: '#05130f',
          900: '#081c17',
          850: '#0c251f',
          800: '#112f27',
          700: '#1a4035',
          600: '#265747',
          500: '#36705e',
        },
        /* Warm ivory ink */
        ink: {
          50: '#fbf8ef',
          100: '#efeadd',
          200: '#d8d2c3',
          300: '#bab6a7',
          400: '#9ba39c',
          500: '#76877f',
        },
        /* Tangerine — primary action */
        brand: {
          950: '#421204',
          50: '#fff4ec',
          100: '#ffe3d1',
          200: '#ffc3a3',
          300: '#ff9c6b',
          400: '#ff7a3d',
          500: '#f9601c',
          600: '#de490b',
          700: '#b9370b',
          800: '#942f10',
          900: '#7a2a11',
        },
        /* Marigold — highlights & ratings */
        accent: {
          100: '#fff7da',
          200: '#ffedaa',
          300: '#ffdf70',
          400: '#ffce3d',
          500: '#f5b512',
          600: '#c98a06',
        },
        /* Rose — creators */
        coral: {
          200: '#ffc7d5',
          300: '#ff9bb3',
          400: '#ff6d91',
          500: '#f43f6d',
        },
        /* Mint — trust & verification */
        teal: {
          100: '#d5fbf0',
          200: '#a4f5df',
          300: '#69e8c9',
          400: '#35d6ae',
          500: '#16b68f',
        },
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', '"Plus Jakarta Sans"', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', 'sans-serif'],
        serif: ['"Instrument Serif"', 'Georgia', 'serif'],
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(255, 122, 61, 0.2), 0 28px 70px -32px rgba(249, 96, 28, 0.5)',
        lift: '0 26px 70px -36px rgba(0, 0, 0, 0.95)',
      },
      animation: {
        'fade-up': 'fadeUp 0.6s cubic-bezier(0.22, 1, 0.36, 1) both',
        'fade-in': 'fadeIn 0.35s ease both',
        'scale-in': 'scaleIn 0.4s cubic-bezier(0.22, 1, 0.36, 1) both',
        marquee: 'marquee 34s linear infinite',
        float: 'float 8s ease-in-out infinite',
        'float-slow': 'float 12s ease-in-out infinite',
        'pulse-soft': 'pulseSoft 2.2s ease-in-out infinite',
        shimmer: 'shimmer 2.4s linear infinite',
        'spin-slow': 'spin 18s linear infinite',
        'drift': 'drift 18s ease-in-out infinite',
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(18px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.96) translateY(8px)' },
          '100%': { opacity: '1', transform: 'scale(1) translateY(0)' },
        },
        marquee: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        drift: {
          '0%, 100%': { transform: 'translate3d(0, 0, 0) rotate(0deg)' },
          '50%': { transform: 'translate3d(0, -14px, 0) rotate(2deg)' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.55' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-400px 0' },
          '100%': { backgroundPosition: '400px 0' },
        },
      },
    },
  },
  plugins: [],
};
