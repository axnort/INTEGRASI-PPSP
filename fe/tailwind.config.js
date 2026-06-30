/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          primary: { 
            500: "var(--brand-primary-500)", 
            600: "var(--brand-primary-600)",
            700: "var(--brand-primary-700)" 
          },
          secondary: { 500: "var(--brand-secondary-500)", 600: "#d99a17" },
          accent: { 500: "var(--brand-accent-500)" },
        },
        success: "var(--success)",
        error: "var(--error)",
        neutral: {
          900: "var(--neutral-900)",
        },
        background: {
          default: "var(--background-default)",
        },
        text: {
          "high-em": "var(--text-high-emphasis)",
          "low-em": "var(--text-low-emphasis)",
          "disabled": "var(--text-disabled)",
          "activity": "var(--text-activity)",
          "alert": "var(--text-alert)",
          "analytic": "var(--text-analytic)",
          "positive": "var(--text-positive)",
          "usp": "var(--text-usp)",
          "invert": "var(--text-invert)",
        }
      },
    },
  },
  plugins: [],
}
