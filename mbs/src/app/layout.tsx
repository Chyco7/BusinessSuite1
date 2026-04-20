import type { Metadata } from 'next'
import { DM_Sans, Cormorant_Garamond } from 'next/font/google'
import { Toaster } from 'sonner'
import { Providers } from '@/components/shared/Providers'
import '@/styles/globals.css'

const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  weight: ['300', '400', '500'],
})

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  variable: '--font-serif',
  weight: ['300', '400', '500', '600'],
  style: ['normal', 'italic'],
})

export const metadata: Metadata = {
  title: {
    default: 'My BusinessSuite — Nigerian SME Platform',
    template: '%s | My BusinessSuite',
  },
  description: 'Invoicing, payroll, compliance, CRM, and investor readiness — all in one platform built for Nigerian SMEs.',
  openGraph: {
    title: 'My BusinessSuite',
    description: 'The operating system for Nigerian business.',
    url: 'https://mybusinesssuite.ng',
    siteName: 'My BusinessSuite',
    locale: 'en_NG',
    type: 'website',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${dmSans.variable} ${cormorant.variable} font-sans antialiased`}>
        <Providers>
          {children}
          <Toaster position="top-right" />
        </Providers>
      </body>
    </html>
  )
}
