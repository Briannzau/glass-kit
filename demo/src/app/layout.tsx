import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono, Inter, Plus_Jakarta_Sans, Space_Grotesk } from 'next/font/google'
import { glassBootScript, glassHtmlAttrs } from '@/glass/boot'
import Providers from '@/components/Providers'
import './globals.css'

const geist = Geist({ subsets: ['latin'], variable: '--font-geist-sans', display: 'swap' })
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono', display: 'swap' })
const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' })
const jakarta = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-jakarta', display: 'swap' })
const spaceGrotesk = Space_Grotesk({ subsets: ['latin'], variable: '--font-space-grotesk', display: 'swap' })

export const metadata: Metadata = {
  metadataBase: new URL('https://glass-kit-demo.vercel.app'),
  title: 'Glass Kit: liquid glass and live 3D backgrounds for React',
  description: 'Free, open source glass panels, nine live 3D backgrounds, 13 themes and dashboards people can rearrange. For React and Tailwind.',
  alternates: { canonical: './' },
  appleWebApp: { capable: true, title: 'Glass Kit', statusBarStyle: 'black-translucent' },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#07061a' },
    { media: '(prefers-color-scheme: light)', color: '#f6f4ff' },
  ],
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // The boot script paints the cached theme before hydration, so attributes differ from the server render.
    <html lang="en" className={`${geist.variable} ${geistMono.variable} ${inter.variable} ${jakarta.variable} ${spaceGrotesk.variable}`} suppressHydrationWarning {...glassHtmlAttrs()}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: glassBootScript() }} />
      </head>
      <body className="antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
