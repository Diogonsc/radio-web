import type { Metadata } from 'next';
import '@/styles/globals.css';
import { AuthProvider } from '@/hooks/useAuth';
import { PlayerProvider } from '@/hooks/usePlayer';
import AppChrome from '@/components/layout/AppChrome';

export const metadata: Metadata = {
  title: { default: 'TMG Rádio Web', template: '%s | TMG Rádio' },
  description: 'Ouça a TMG Rádio ao vivo, confira a programação e os podcasts.',
  manifest: '/manifest.json',
  // Sem og:image/apple-touch-icon: os arquivos não existem em public/ (FE-11);
  // não referenciar assets inexistentes.
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className="dark">
      <head>
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="theme-color" content="#5360F1" />
      </head>
      <body className="min-h-screen bg-background text-foreground">
        <AuthProvider>
          {/* Player global: montado uma vez na raiz — navegar não para o áudio. */}
          <PlayerProvider>
            <AppChrome>{children}</AppChrome>
          </PlayerProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
