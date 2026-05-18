import type { Metadata } from 'next'
import localFont from 'next/font/local'
import { Analytics } from '@vercel/analytics/next'
import { MuiProvider } from '@/components/mui-provider'
import './globals.css'

const agrandir = localFont({
  src: '../public/Agrandir - Free For Personal Use/Agrandir-Regular.otf',
  variable: '--font-agrandir',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'Noochieverse Sneakerfarm',
  description: 'A browser-first 2D isometric sneaker farm where batch production becomes social, visible, and alive.',
  icons: {
    icon: '/icon.svg',
    apple: '/apple-icon.png',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="dns-prefetch" href="https://www.gstatic.com" />
        <link rel="preconnect" href="https://www.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="prefetch"
          href="https://www.gstatic.com/draco/versioned/decoders/1.5.7/draco_wasm_wrapper.js"
          as="script"
          crossOrigin="anonymous"
        />
        <link
          rel="prefetch"
          href="https://www.gstatic.com/draco/versioned/decoders/1.5.7/draco_decoder.js"
          as="script"
          crossOrigin="anonymous"
        />
        <link
          rel="prefetch"
          href="https://www.gstatic.com/draco/versioned/decoders/1.5.7/draco_decoder.wasm"
          as="fetch"
          type="application/wasm"
          crossOrigin="anonymous"
        />
      </head>
      <body className={`${agrandir.className} ${agrandir.variable}`}>
        <MuiProvider>
          {children}
          <Analytics />
        </MuiProvider>
      </body>
    </html>
  )
}
