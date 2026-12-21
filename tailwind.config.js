/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        'cyber-bg': '#0f0516',
        'cyber-panel': '#1a0b26',
        'cyber-border': '#6a1b9a',
        'neon-magenta': '#f50057',
        'neon-cyan': '#00e5ff',
      },
    },
  },
  plugins: [],
};
