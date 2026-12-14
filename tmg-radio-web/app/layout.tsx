import type { Metadata } from 'next';
import '@/styles/globals.css';
import { AuthProvider } from '@/hooks/useAuth';
import AppChrome from '@/components/layout/AppChrome';

export const metadata: Metadata = {
  title: { default: 'TMG Rádio Web', template: '%s | TMG Rádio' },
  description: 'Crie, transmita e gerencie sua rádio online com qualidade profissional.',
  manifest: '/manifest.json',
  themeColor: '#5360F1',
  openGraph: {
    type: 'website',
    siteName: 'TMG Rádio Web',
    title: 'TMG Rádio Web',
    description: 'Crie, transmita e gerencie sua rádio online com qualidade profissional.',
    images: [{ url: '/images/og-cover.jpg', width: 1200, height: 630 }],
  },
  twitter: { card: 'summary_large_image' },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className="dark">
      <head>
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <link rel="apple-touch-icon" href="/icons/icon-192.png" />
      </head>
      <body className="min-h-screen bg-background text-foreground">
        <AuthProvider>
          <AppChrome>{children}</AppChrome>
        </AuthProvider>
      </body>
    </html>
  );
}
