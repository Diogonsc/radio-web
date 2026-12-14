'use client';

import { usePathname } from 'next/navigation';
import Navbar from '@/components/ui/Navbar';
import RadioPlayer from '@/components/player/RadioPlayer';
import SiteFooter from '@/components/layout/SiteFooter';
import CookieNotice from '@/components/layout/CookieNotice';

/**
 * O PlayerProvider vive no layout raiz, então o áudio persiste em qualquer
 * navegação. Aqui só decidimos a "moldura" visual:
 * - admin/DJ/login: sem barra pública (o áudio continua; pause pela
 *   Media Session ou voltando a uma página pública);
 * - /ouvir: tem controles próprios ligados ao mesmo player global;
 * - demais páginas públicas (incl. home e /criar): navbar quando aplicável,
 *   footer com links legais e barra do player fixa.
 */
export default function AppChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '/';
  const isAdmin = pathname.startsWith('/admin');
  const isDj = pathname.startsWith('/dj');
  const isLogin = pathname === '/entrar' || pathname === '/admin/login';

  if (isAdmin || isDj || isLogin) {
    return (
      <>
        {children}
        <CookieNotice />
      </>
    );
  }

  const isHome = pathname === '/';
  const isListen = pathname === '/ouvir';

  return (
    <>
      {!isHome && !isListen && <Navbar />}
      <main className={`${!isHome && !isListen ? 'pt-16' : ''} ${isListen ? '' : 'pb-24'} min-h-screen`}>
        {children}
        {!isHome && !isListen && <SiteFooter />}
      </main>
      {!isListen && <RadioPlayer />}
      <CookieNotice />
    </>
  );
}
