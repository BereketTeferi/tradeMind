import type { Metadata, Viewport } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import { AppProviders } from '@/providers/app-providers';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'TradeMind — Trading Journal & Analytics',
    template: '%s | TradeMind',
  },
  description:
    'A trading journal and analytics platform where traders can record trades, upload screenshots, track psychology, and discover patterns in their performance.',
  keywords: [
    'trading journal',
    'trade analytics',
    'trader psychology',
    'forex journal',
    'equity curve',
  ],
  authors: [{ name: 'TradeMind' }],
  openGraph: {
    type: 'website',
    title: 'TradeMind — Trading Journal & Analytics',
    description: 'Track. Analyze. Improve. The trader\'s journal for the modern era.',
    siteName: 'TradeMind',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'TradeMind — Trading Journal & Analytics',
    description: 'Track. Analyze. Improve.',
  },
};

export const viewport: Viewport = {
  themeColor: '#070809',
  colorScheme: 'dark',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className={`${inter.variable} ${jetbrains.variable} font-sans antialiased`}>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
