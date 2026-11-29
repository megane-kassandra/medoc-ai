/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: ['./src/app/**/*.{js,jsx,ts,tsx}', './src/components/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        medoc: { primary: '#0D9488', mint: '#CCFBF1', canvas: '#F8FAFC', ink: '#0F172A', muted: '#475569' },
      },
    },
  },
  plugins: [],
};
