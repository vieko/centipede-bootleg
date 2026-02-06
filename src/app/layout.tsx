import type { Metadata } from 'next'
import { Press_Start_2P } from 'next/font/google'
import './globals.css'

const arcadeFont = Press_Start_2P({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-arcade',
})

export const metadata: Metadata = {
  title: 'Centipede',
  description: 'A faithful recreation of the 1981 Atari classic with retro voxel visuals',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={arcadeFont.variable}>
      <body className="bg-black text-white font-arcade antialiased">{children}</body>
    </html>
  )
}
