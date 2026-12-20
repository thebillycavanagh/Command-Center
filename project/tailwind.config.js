/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        charcoal: {
          50: '#f6f6f5',
          100: '#e7e7e5',
          200: '#cfd0cc',
          300: '#a9aaa6',
          400: '#7d7f7b',
          500: '#5f615e',
          600: '#4a4c49',
          700: '#3c3e3b',
          800: '#2c2e2b',
          900: '#1e201e',
          950: '#131413',
        },
        cream: {
          50: '#fdfcf8',
          100: '#faf7ef',
          200: '#f3eee0',
          300: '#e8e0cb',
        },
        blueprint: {
          50: '#eef4fb',
          100: '#dce8f7',
          200: '#c0d5f0',
          300: '#94b9e6',
          400: '#6094d8',
          500: '#3d72c4',
          600: '#2e59a8',
          700: '#274787',
          800: '#233d6f',
          900: '#21355b',
          950: '#0f1d38',
        },
        gold: {
          50: '#fbf9eb',
          100: '#f5efcc',
          200: '#ecdd9d',
          300: '#e0c465',
          400: '#d5ae3d',
          500: '#c3942a',
          600: '#a57420',
          700: '#84571b',
          800: '#6e461f',
          900: '#5e3b1e',
        },
      },
      boxShadow: {
        card: '0 1px 2px rgba(19,20,19,0.06), 0 4px 12px rgba(19,20,19,0.06)',
        'card-hover': '0 2px 4px rgba(19,20,19,0.08), 0 10px 24px rgba(19,20,19,0.10)',
      },
      fontFamily: {
        display: ['Georgia', 'Times New Roman', 'serif'],
      },
    },
  },
  plugins: [],
};
