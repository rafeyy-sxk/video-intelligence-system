/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#00D9FF',
          dark: '#00B8D4',
          light: '#4DE3FF',
        },
        secondary: {
          DEFAULT: '#00D9FF',
          dark: '#00B8D4',
          light: '#4DE3FF',
        },
        background: '#0A1128',
        'card-bg': '#1A2342',
        border: '#2A3A5C',
        'text-light': '#F0F4FF',
        'text-muted': '#8B9DC3',
        'red-alert': '#EF4444',
        'amber-warning': '#F59E0B',
        'green-success': '#10B981',
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        mono: ['Roboto Mono', 'monospace'],
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'glow': 'glow 2s ease-in-out infinite alternate',
        'glow-pulse': 'glow-pulse 2s ease-in-out infinite',
        'slide-up': 'slide-up 0.3s ease-out',
        'fade-in': 'fade-in 0.3s ease-out',
        'fade-in-up': 'fade-in-up 0.4s ease-out',
        'scale-in': 'scale-in 0.2s ease-out',
      },
      keyframes: {
        glow: {
          '0%': { boxShadow: '0 0 5px rgba(0, 217, 255, 0.4)' },
          '100%': { boxShadow: '0 0 25px rgba(0, 217, 255, 0.7)' },
        },
        'glow-pulse': {
          '0%, 100%': { 
            boxShadow: '0 0 10px rgba(0, 217, 255, 0.4), 0 0 20px rgba(0, 217, 255, 0.3)',
          },
          '50%': { 
            boxShadow: '0 0 20px rgba(0, 217, 255, 0.7), 0 0 30px rgba(0, 217, 255, 0.5)',
          },
        },
        'slide-up': {
          '0%': { transform: 'translateY(10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'fade-in-up': {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'scale-in': {
          '0%': { opacity: '0', transform: 'scale(0.95)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
      },
      boxShadow: {
        'glow-blue': '0 0 20px rgba(0, 217, 255, 0.4)',
        'glow-green': '0 0 20px rgba(0, 217, 255, 0.4)',
        'glow-red': '0 0 20px rgba(239, 68, 68, 0.3)',
        'glow-blue-lg': '0 0 30px rgba(0, 217, 255, 0.5)',
        'glow-green-lg': '0 0 30px rgba(0, 217, 255, 0.5)',
        'glow-red-lg': '0 0 30px rgba(239, 68, 68, 0.4)',
      },
    },
  },
  plugins: [],
}

