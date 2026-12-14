import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import Logo from '@/components/brand/Logo';
import HomeNowPlaying from '@/components/player/HomeNowPlaying';
import SiteFooter from '@/components/layout/SiteFooter';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Separator } from '@/components/ui/separator';

export const metadata: Metadata = {
  title: 'TMG Rádio — Ouça ao vivo',
  description: 'Ouça a TMG Rádio ao vivo, confira a programação e os podcasts.',
};

// Rádio única: sem planos, sem cadastro de novas rádios, sem números fictícios.
const FEATURES = [
  { title: 'Ao vivo', text: 'Transmissão contínua com AutoDJ e programas ao vivo da equipe.', href: '/ouvir' },
  { title: 'Programação', text: 'Confira a grade semanal de programas e quem apresenta cada horário.', href: '/programacao' },
  { title: 'Podcasts', text: 'Ouça os episódios publicados e assine o feed RSS do seu programa favorito.', href: '/podcasts' },
];

const FAQS = [
  { q: 'Preciso instalar algum app para ouvir?', a: 'Não. O player funciona direto no navegador, no celular e no computador.' },
  { q: 'O áudio para se eu navegar pelo site?', a: 'Não. O player é global: você pode abrir a programação e os podcasts sem interromper a transmissão.' },
  { q: 'Onde ouço os programas gravados?', a: 'Na página de Podcasts, com os episódios publicados e o feed RSS para assinar no seu app favorito.' },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="max-w-6xl mx-auto px-4 h-20 flex items-center justify-between">
        <Logo />
        <nav className="hidden md:flex items-center gap-2" aria-label="Navegação principal">
          <Button asChild variant="ghost" size="sm"><Link href="/ouvir">Ao vivo</Link></Button>
          <Button asChild variant="ghost" size="sm"><Link href="/programacao">Programação</Link></Button>
          <Button asChild variant="ghost" size="sm"><Link href="/podcasts">Podcasts</Link></Button>
          <Button asChild variant="ghost" size="sm"><a href="#faq">FAQ</a></Button>
        </nav>
        <Button asChild size="sm" variant="outline">
          <Link href="/entrar">Acesso da equipe</Link>
        </Button>
      </header>

      <section className="max-w-6xl mx-auto px-4 pt-16 pb-24 grid lg:grid-cols-[1.1fr_0.9fr] gap-16 items-center">
        <div>
          <Badge variant="outline" className="mb-6 gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            TMG Rádio · transmissão contínua
          </Badge>
          <h1 className="font-display text-5xl sm:text-6xl font-semibold leading-[1.05] tracking-tight mb-6">
            Ouça a TMG Rádio
            <span className="block text-muted-foreground">ao vivo, onde estiver</span>
          </h1>
          <p className="text-muted-foreground text-lg max-w-xl mb-8">
            Música e programas ao vivo, grade semanal e podcasts em um só lugar —
            direto do navegador, sem instalar nada.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link href="/ouvir">Ouvir ao vivo <ArrowRight /></Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="/programacao">Ver programação</Link>
            </Button>
          </div>
        </div>

        <HomeNowPlaying />
      </section>

      <section id="recursos" className="max-w-6xl mx-auto px-4 py-20">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <h2 className="font-display text-4xl font-semibold mb-3">O que você encontra aqui</h2>
        </div>
        <div className="grid sm:grid-cols-3 gap-4">
          {FEATURES.map((item) => (
            <Card key={item.title}>
              <CardHeader>
                <CardTitle className="font-display text-lg">
                  <Link href={item.href} className="hover:underline underline-offset-4">{item.title}</Link>
                </CardTitle>
                <CardDescription>{item.text}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      </section>

      <section id="faq" className="max-w-3xl mx-auto px-4 py-20">
        <h2 className="font-display text-4xl font-semibold text-center mb-10">Perguntas frequentes</h2>
        <Accordion type="single" collapsible className="w-full">
          {FAQS.map((item) => (
            <AccordionItem key={item.q} value={item.q}>
              <AccordionTrigger>{item.q}</AccordionTrigger>
              <AccordionContent className="text-muted-foreground">{item.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>

      <Separator />
      <SiteFooter />
    </div>
  );
}
