/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./App.tsx', './src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        // Extracted from choorluk.com design tokens
        brand: {
          50: '#FDF2F3',
          100: '#FBE3E5',
          200: '#F6C7CB',
          300: '#ED9AA1',
          400: '#DE5B67',
          500: '#A90A14',
          600: '#8A0810',
          700: '#6E060D',
          800: '#520409',
          900: '#380306',
          950: '#210204',
        },
        coal: '#0B0B0C',
        paper: '#FFFFFF',
        mist: '#F5F5F5',
        line: '#E5E5E5',
        ink: '#111111',
        muted: '#6B7280',
        success: '#15803D',
        'success-soft': '#DCFCE7',
        warning: '#B45309',
        'warning-soft': '#FEF3C7',
        info: '#1D4ED8',
        'info-soft': '#DBEAFE',
      },
      fontSize: {
        '2xs': ['10px', { lineHeight: '14px' }],
        xs: ['11px', { lineHeight: '16px' }],
        sm: ['13px', { lineHeight: '19px' }],
        base: ['15px', { lineHeight: '22px' }],
        lg: ['17px', { lineHeight: '24px' }],
        xl: ['20px', { lineHeight: '26px' }],
        '2xl': ['24px', { lineHeight: '30px' }],
        '3xl': ['28px', { lineHeight: '34px' }],
        '4xl': ['34px', { lineHeight: '40px' }],
      },
      borderRadius: {
        '4xl': '28px',
      },
    },
  },
  plugins: [],
};
