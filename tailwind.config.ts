import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    container: {
      center: true,
      padding: '1rem',
      screens: {
        '2xl': '1400px',
      },
    },
    extend: {
      colors: {
        // === Background scale (cyber-finance, deep) ===
        background: {
          DEFAULT: '#070809',
          subtle: '#0c0d10',
          elevated: '#111317',
        },
        // === Card / surface ===
        card: {
          DEFAULT: 'rgba(255, 255, 255, 0.03)',
          hover: 'rgba(255, 255, 255, 0.05)',
          border: 'rgba(255, 255, 255, 0.06)',
        },
        // === Borders ===
        border: {
          DEFAULT: 'rgba(255, 255, 255, 0.08)',
          strong: 'rgba(255, 255, 255, 0.12)',
        },
        // === Trading semantics ===
        profit: {
          DEFAULT: '#10b981',
          glow: 'rgba(16, 185, 129, 0.35)',
          subtle: 'rgba(16, 185, 129, 0.12)',
        },
        loss: {
          DEFAULT: '#ef4444',
          glow: 'rgba(239, 68, 68, 0.35)',
          subtle: 'rgba(239, 68, 68, 0.12)',
        },
        // === Accents ===
        accent: {
          blue: '#3b82f6',
          'blue-glow': 'rgba(59, 130, 246, 0.35)',
          purple: '#a855f7',
          'purple-glow': 'rgba(168, 85, 247, 0.35)',
          cyan: '#06b6d4',
          'cyan-glow': 'rgba(6, 182, 212, 0.35)',
        },
        // === Text ===
        foreground: {
          DEFAULT: '#f5f6f7',
          muted: '#a1a8b3',
          subtle: '#6b7280',
        },
        muted: {
          DEFAULT: '#1a1c20',
          foreground: '#9ca3af',
        },
        // === Inputs ===
        input: 'rgba(255, 255, 255, 0.06)',
        ring: '#3b82f6',
        destructive: {
          DEFAULT: '#ef4444',
          foreground: '#ffffff',
        },
        primary: {
          DEFAULT: '#3b82f6',
          foreground: '#ffffff',
        },
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['var(--font-jetbrains)', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      fontSize: {
        'display-2xl': ['4.5rem', { lineHeight: '1.05', letterSpacing: '-0.04em', fontWeight: '700' }],
        'display-xl': ['3.75rem', { lineHeight: '1.05', letterSpacing: '-0.03em', fontWeight: '700' }],
        'display-lg': ['3rem', { lineHeight: '1.1', letterSpacing: '-0.03em', fontWeight: '700' }],
        'display-md': ['2.25rem', { lineHeight: '1.15', letterSpacing: '-0.02em', fontWeight: '600' }],
        'display-sm': ['1.875rem', { lineHeight: '1.2', letterSpacing: '-0.02em', fontWeight: '600' }],
      },
      borderRadius: {
        lg: '0.875rem',
        md: '0.625rem',
        sm: '0.5rem',
      },
      boxShadow: {
        'glow-blue': '0 0 32px -8px rgba(59, 130, 246, 0.5)',
        'glow-purple': '0 0 32px -8px rgba(168, 85, 247, 0.5)',
        'glow-profit': '0 0 32px -8px rgba(16, 185, 129, 0.5)',
        'glow-loss': '0 0 32px -8px rgba(239, 68, 68, 0.5)',
        'glass': '0 8px 32px 0 rgba(0, 0, 0, 0.36)',
        'glass-lg': '0 16px 48px 0 rgba(0, 0, 0, 0.5)',
        'inset-border': 'inset 0 0 0 1px rgba(255, 255, 255, 0.06)',
      },
      backdropBlur: {
        xs: '2px',
      },
      keyframes: {
        'fade-in': {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        'fade-up': {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'scale-in': {
          from: { opacity: '0', transform: 'scale(0.96)' },
          to: { opacity: '1', transform: 'scale(1)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        'pulse-glow': {
          '0%, 100%': { opacity: '0.6' },
          '50%': { opacity: '1' },
        },
        'gradient-shift': {
          '0%, 100%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.4s ease-out',
        'fade-up': 'fade-up 0.5s cubic-bezier(0.16, 1, 0.3, 1)',
        'scale-in': 'scale-in 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
        shimmer: 'shimmer 2s linear infinite',
        'pulse-glow': 'pulse-glow 3s ease-in-out infinite',
        'gradient-shift': 'gradient-shift 8s ease-in-out infinite',
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(ellipse at center, var(--tw-gradient-stops))',
        'gradient-conic':
          'conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))',
        'grid-pattern':
          "linear-gradient(to right, rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.04) 1px, transparent 1px)",
        'aurora':
          'radial-gradient(ellipse 80% 60% at 20% 0%, rgba(59,130,246,0.15), transparent 60%), radial-gradient(ellipse 60% 50% at 80% 100%, rgba(168,85,247,0.12), transparent 60%)',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
};

export default config;
