'use client';

import { usePathname } from 'next/navigation';
import Navbar from '@/components/ui/Navbar';
import RadioPlayer from '@/components/player/RadioPlayer';

const BARE_EXACT = new Set(['/', '/ouvir', '/entrar', '/criar', '/admin/login']);

export default function AppChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith('/admin') && pathname !== '/admin/login';
  const isBare = BARE_EXACT.has(pathname) || isAdmin || pathname.startsWith('/dj');

  if (isBare) {
    return <>{children}</>;
  }

  return (
    <>
      <Navbar />
      <main className="pt-16 pb-24 min-h-screen">{children}</main>
      <RadioPlayer />
    </>
  );
}
