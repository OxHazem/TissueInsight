import type { Config } from "tailwindcss"

const config = {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./app/**/*.{ts,tsx}",
    "./src/**/*.{ts,tsx}",
    "*.{js,ts,jsx,tsx,mdx}",
  ],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        // Adding the brand colors directly from the brand kit
        brand: {
          navy: {
            DEFAULT: '#21306F',
            50: '#EEF1F8',
            100: '#CED4E7',
            200: '#9EA9CF',
            300: '#6E7EB7',
            400: '#45559C',
            500: '#374598',
            600: '#2B3A82',
            700: '#21306F',
            800: '#1B255B',
            900: '#151C4A'
          },
          mint: {
            DEFAULT: '#5EB88B',
            50: '#EFF8F3',
            100: '#D6EDE1',
            200: '#ACDCC6',
            300: '#82CBAA',
            400: '#68C097',
            500: '#73C89C',
            600: '#5EB88B',
            700: '#4C9D7C',
            800: '#3C8569',
            900: '#2F6D55'
          },
          pink: {
            DEFAULT: '#F06FA0',
            50: '#FFF5F9',
            100: '#FFE1EC',
            200: '#FFC3D9',
            300: '#FFA4C6',
            400: '#FF8BB5',
            500: '#F06FA0',
            600: '#E06B9B',
            700: '#C55787',
            800: '#A5426F',
            900: '#842E55'
          },
          yellow: {
            DEFAULT: '#F8C94E',
            50: '#FFFBEB',
            100: '#FEF4CE',
            200: '#FDE9A0',
            300: '#FDDC72',
            400: '#FBD154',
            500: '#F8C94E',
            600: '#E2B236',
            700: '#C59623',
            800: '#A07B12',
            900: '#7C5E07'
          },
        },
        // Adding chart colors for easier access
        chart: {
          1: 'hsl(var(--chart-1))',
          2: 'hsl(var(--chart-2))',
          3: 'hsl(var(--chart-3))',
          4: 'hsl(var(--chart-4))',
          5: 'hsl(var(--chart-5))',
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
} satisfies Config

export default config