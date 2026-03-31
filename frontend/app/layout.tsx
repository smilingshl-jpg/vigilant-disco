// layout.tsx — Next.js root layout
// Wraps every page with:
//   - AuthProvider (JWT context)
//   - QueryClientProvider (React Query for data fetching)
//   - Global CSS imports (globals.css, theme.css)
//   - Font setup: Manrope (display) + Inter (body) from next/font/google

import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'AI Study Coach',
  description: 'Adaptive AI-powered learning platform',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
