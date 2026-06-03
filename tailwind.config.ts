import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans:    ['var(--font-geist-sans)', 'system-ui', 'sans-serif'],
        mono:    ['var(--font-geist-mono)', 'monospace'],
        display: ['var(--font-geist-sans)', 'system-ui', 'sans-serif'],
        data:    ['var(--font-geist-mono)', 'monospace'],
      },
      colors: {
        bg:     'var(--bg)',
        s1:     'var(--surface-1)',
        s2:     'var(--surface-2)',
        accent: 'var(--accent)',
        orange: 'var(--orange)',
        win:    'var(--win)',
        loss:   'var(--loss)',
      },
      animation: {
        'fade-in': 'fadeIn 0.25s ease both',
      },
      keyframes: {
        fadeIn: {
          from: { opacity: '0', transform: 'translateY(4px)' },
          to:   { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
};
export default config;
