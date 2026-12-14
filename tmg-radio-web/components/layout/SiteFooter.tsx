import Link from 'next/link';
import Logo from '@/components/brand/Logo';
import { Button } from '@/components/ui/button';

export default function SiteFooter() {
  return (
    <footer className="border-t py-10">
      <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
        <Logo />
        <nav aria-label="Links do rodapé" className="flex flex-wrap justify-center gap-1">
          <Button asChild variant="link"><Link href="/ouvir">Ao vivo</Link></Button>
          <Button asChild variant="link"><Link href="/programacao">Programação</Link></Button>
          <Button asChild variant="link"><Link href="/podcasts">Podcasts</Link></Button>
          <Button asChild variant="link"><Link href="/privacidade">Privacidade</Link></Button>
          <Button asChild variant="link"><Link href="/termos">Termos de uso</Link></Button>
          <Button asChild variant="link"><Link href="/entrar">Painel</Link></Button>
        </nav>
        <p>© {new Date().getFullYear()} TMG Rádio. Todos os direitos reservados.</p>
      </div>
    </footer>
  );
}
