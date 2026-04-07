import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import { MuiProvider } from '@/components/mui-provider'
import './globals.css'

const _geist = Geist({ subsets: ["latin"] });
const _geistMono = Geist_Mono({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: 'NOOCHIEVERSE',
  description: 'Upload and view 3D models in a monochrome aesthetic. Supports GLB and GLTF formats.',
  generator: 'v0.app',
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
      <body>
        <MuiProvider>
          {children}
          <Analytics />
        </MuiProvider>
      </body>
    </html>
  )
}
