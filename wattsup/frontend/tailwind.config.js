/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./app/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        'paper3': ['Paperlogy-3Light', 'sans-serif'],
        'paper4': ['Paperlogy-4Regular', 'sans-serif'],
        'paper5': ['Paperlogy-5Medium', 'sans-serif'],
        'paper6': ['Paperlogy-6SemiBold', 'sans-serif'],
        'paper7': ['Paperlogy-7Bold', 'sans-serif'],
      },
    },
  },
  plugins: [
    function({ addComponents }) {
      addComponents({
        '.flex-row-center': {
          '@apply flex flex-row items-center': {},
        },
        '.flex-between': {
          '@apply flex flex-row items-center justify-between': {},
        },
        '.icon-button': {
          '@apply p-0 bg-transparent border-none cursor-pointer flex items-center justify-center': {},
        },
        '.header-layout': {
          '@apply flex flex-row items-center justify-between': {},
          width: '100%',
          height: '100%',
        },
      })
    }
  ],
}