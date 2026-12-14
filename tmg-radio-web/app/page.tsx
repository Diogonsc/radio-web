import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import Logo from '@/components/brand/Logo';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Separator } from '@/components/ui/separator';

export const metadata: Metadata = {
  title: 'TMG Rádio — Crie sua rádio online',
};

const FEATURES = [
  { title: 'Transmissão ao vivo', text: 'Conecte o estúdio e saia no ar com qualidade profissional, sem interrupções.' },
  { title: 'Playlists automáticas', text: 'Monte a grade uma vez e deixe o AutoDJ no ar 24 horas com rotação inteligente.' },
  { title: 'Painel administrativo', text: 'Biblioteca, programação, DJs e identidade visual em uma interface única.' },
  { title: 'Estatísticas em tempo real', text: 'Acompanhe ouvintes, picos de audiência e dispositivos com relatórios claros.' },
  { title: 'Player do ouvinte', text: 'Uma experiência de escuta limpa, com capa, volume e compartilhamento.' },
  { title: 'Identidade da rádio', text: 'Logo, cores e slogan no player público — a rádio com a cara da sua marca.' },
];

const PLANS = [
  { name: 'Básico', price: 'R$ 29', cents: ',90', cta: 'Começar grátis', href: '/criar', featured: false, items: ['50 ouvintes simultâneos', '10 GB de acervo', '128 kbps', 'Painel completo'] },
  { name: 'Pro', price: 'R$ 57', cents: ',90', cta: 'Assinar Pro', href: '/criar', featured: true, items: ['500 ouvintes simultâneos', 'AutoDJ avançado', 'Estatísticas em tempo real', 'Identidade visual'] },
  { name: 'Enterprise', price: 'Sob consulta', cents: '', cta: 'Falar com a equipe', href: '/entrar', featured: false, items: ['Ouvintes ilimitados', 'Multi-servidor', 'Domínio próprio', 'Suporte dedicado'] },
];

const FAQS = [
  { q: 'Preciso de equipamento caro para começar?', a: 'Não. Você pode começar com AutoDJ e um computador. Depois conecta o estúdio quando quiser.' },
  { q: 'Posso transmitir ao vivo e no automático?', a: 'Sim. Alterne entre DJ ao vivo e AutoDJ sem derrubar o stream.' },
  { q: 'O ouvinte precisa instalar algum app?', a: 'Não. O player web funciona no celular e no desktop, direto pelo navegador.' },
  { q: 'Consigo usar meu próprio domínio?', a: 'Sim. Nos planos Pro e Enterprise você aponta o domínio da rádio para o player público.' },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="max-w-6xl mx-auto px-4 h-20 flex items-center justify-between">
        <Logo />
        <nav className="hidden md:flex items-center gap-2">
          <Button asChild variant="ghost" size="sm"><a href="#recursos">Recursos</a></Button>
          <Button asChild variant="ghost" size="sm"><a href="#planos">Planos</a></Button>
          <Button asChild variant="ghost" size="sm"><Link href="/ouvir">Ao vivo</Link></Button>
          <Button asChild variant="ghost" size="sm"><a href="#faq">FAQ</a></Button>
        </nav>
        <Button asChild size="sm">
          <Link href="/entrar">Entrar no painel</Link>
        </Button>
      </header>

      <section className="max-w-6xl mx-auto px-4 pt-16 pb-24 grid lg:grid-cols-[1.1fr_0.9fr] gap-16 items-center">
        <div>
          <Badge variant="outline" className="mb-6 gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            No ar 24h · AutoDJ + estúdio
          </Badge>
          <h1 className="font-display text-5xl sm:text-6xl font-semibold leading-[1.05] tracking-tight mb-6">
            Crie sua rádio online
            <span className="block text-muted-foreground">em minutos</span>
          </h1>
          <p className="text-muted-foreground text-lg max-w-xl mb-8">
            A plataforma completa para transmitir ao vivo, montar playlists automáticas
            e gerenciar a rádio com qualidade profissional.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link href="/criar">Criar rádio grátis <ArrowRight /></Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="/ouvir">Ouvir demonstração</Link>
            </Button>
          </div>
        </div>

        <Card className="shadow-glow">
          <CardHeader className="flex-row items-start justify-between space-y-0">
            <div>
              <CardDescription>Agora tocando</CardDescription>
              <CardTitle className="font-display text-lg mt-1">Neon Drive</CardTitle>
              <p className="text-sm text-muted-foreground">Synthwave Syndicate</p>
            </div>
            <Badge variant="secondary">1.248 ouvintes</Badge>
          </CardHeader>
          <CardContent>
            <div className="h-24 rounded-xl bg-primary/10 relative overflow-hidden mb-6">
              <svg className="absolute inset-x-0 bottom-0 w-full h-16 text-primary/80" viewBox="0 0 400 80" preserveAspectRatio="none">
                <path d="M0 50 C40 20, 80 70, 120 40 S200 10, 240 45 S320 70, 400 30" fill="none" stroke="currentColor" strokeWidth="2" />
              </svg>
            </div>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Uptime 99,9%</span>
              <span>320 kbps</span>
              <span>AutoDJ ativo</span>
            </div>
          </CardContent>
        </Card>
      </section>

      <section id="recursos" className="max-w-6xl mx-auto px-4 py-20">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <h2 className="font-display text-4xl font-semibold mb-3">Recursos poderosos para sua rádio</h2>
          <p className="text-muted-foreground">Tudo o que você precisa para gerar, transmitir e crescer a audiência em um só lugar.</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {FEATURES.map((item) => (
            <Card key={item.title}>
              <CardHeader>
                <CardTitle className="font-display text-lg">{item.title}</CardTitle>
                <CardDescription>{item.text}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      </section>

      <section id="planos" className="max-w-6xl mx-auto px-4 py-20">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <h2 className="font-display text-4xl font-semibold mb-3">Planos que crescem com você</h2>
          <p className="text-muted-foreground">Comece pequeno e escale quando a audiência pedir.</p>
        </div>
        <div className="grid md:grid-cols-3 gap-4">
          {PLANS.map((plan) => (
            <Card key={plan.name} className={plan.featured ? 'relative ring-1 ring-primary shadow-glow' : ''}>
              <CardHeader>
                {plan.featured && <Badge className="absolute -top-3 left-6">Recomendado</Badge>}
                <CardDescription>{plan.name}</CardDescription>
                <CardTitle className="font-display text-4xl">
                  {plan.price}
                  <span className="text-lg text-muted-foreground">{plan.cents}</span>
                  {plan.price.startsWith('R$') && <span className="text-sm font-normal text-muted-foreground"> /mês</span>}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button asChild className="w-full" variant={plan.featured ? 'default' : 'outline'}>
                  <Link href={plan.href}>{plan.cta}</Link>
                </Button>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  {plan.items.map((item) => (
                    <li key={item}>• {item}</li>
                  ))}
                </ul>
              </CardContent>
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
      <footer className="py-10">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
          <Logo />
          <div className="flex gap-2">
            <Button asChild variant="link"><Link href="/ouvir">Ao vivo</Link></Button>
            <Button asChild variant="link"><Link href="/programacao">Programação</Link></Button>
            <Button asChild variant="link"><Link href="/entrar">Painel</Link></Button>
          </div>
          <p>© {new Date().getFullYear()} TMG Rádio. Todos os direitos reservados.</p>
        </div>
      </footer>
    </div>
  );
}
