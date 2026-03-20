import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: 'class', // <-- This tells Tailwind to listen to our Next-Themes toggle
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {},
  },
  plugins: [],
};

export default config;