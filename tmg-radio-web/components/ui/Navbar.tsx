'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import Logo from '@/components/brand/Logo';
import { Button } from '@/components/ui/button';

const NAV_LINKS = [
  { href: '/', label: 'Início' },
  { href: '/ouvir', label: 'Ao vivo' },
  { href: '/programacao', label: 'Programação' },
  { href: '/podcasts', label: 'Podcasts' },
];

export default function Navbar() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header
      className="fixed top-0 left-0 right-0 z-40 border-b bg-background/86 backdrop-blur-md"
    >
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
        <Logo />

        <nav className="hidden md:flex items-center gap-1">
          {NAV_LINKS.map(({ href, label }) => (
            <Button
              key={href}
              asChild
              variant={pathname === href ? 'secondary' : 'ghost'}
              size="sm"
            >
              <Link href={href}>{label}</Link>
            </Button>
          ))}
        </nav>

        <Button asChild size="sm" className="hidden md:inline-flex">
          <Link href="/entrar">Entrar</Link>
        </Button>

        <Button
          variant="ghost"
          size="icon"
          className="md:hidden"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Menu"
        >
          {menuOpen ? <X /> : <Menu />}
        </Button>
      </div>

      {menuOpen && (
        <div className="md:hidden border-t bg-card px-4 py-3 space-y-1">
          {NAV_LINKS.map(({ href, label }) => (
            <Button
              key={href}
              asChild
              variant={pathname === href ? 'secondary' : 'ghost'}
              className="w-full justify-start"
              onClick={() => setMenuOpen(false)}
            >
              <Link href={href}>{label}</Link>
            </Button>
          ))}
          <Button asChild className="w-full" onClick={() => setMenuOpen(false)}>
            <Link href="/entrar">Entrar</Link>
          </Button>
        </div>
      )}
    </header>
  );
}
