import type { Metadata, Viewport } from 'next'
import { Inter, Inter_Tight, Source_Serif_4 } from 'next/font/google'
import './globals.css'

const inter = Inter({
  subsets: ['latin', 'cyrillic'],
  variable: '--font-inter',
  display: 'swap',
})

const tight = Inter_Tight({
  subsets: ['latin', 'cyrillic'],
  variable: '--font-tight',
  display: 'swap',
})

const serif = Source_Serif_4({
  subsets: ['latin', 'cyrillic'],
  variable: '--font-serif',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'Колымский приключенец',
  description: 'Цифровой помощник для настольной игры о выживании на Охотском побережье',
}

export const viewport: Viewport = {
  themeColor: '#0b1016',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" className={`${inter.variable} ${tight.variable} ${serif.variable}`}>
      <body>{children}</body>
    </html>
  )
}
