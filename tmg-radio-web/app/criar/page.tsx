'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Check, X } from 'lucide-react';
import Logo from '@/components/brand/Logo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';

const PLANS = [
  { id: 'starter', name: 'Starter', price: 'Grátis', items: ['50 ouvintes simultâneos', '128 kbps', 'Sem AutoDJ'] },
  { id: 'pro', name: 'Pro', price: 'R$ 49', period: '/mês', popular: true, items: ['500 ouvintes simultâneos', '320 kbps', '10 GB + AutoDJ'] },
  { id: 'network', name: 'Network', price: 'R$ 129', period: '/mês', items: ['Ouvintes ilimitados', 'Multi-servidor', 'App customizado'] },
];

export default function CreateRadioPage() {
  const router = useRouter();
  const [plan, setPlan] = useState('pro');
  const [form, setForm] = useState({
    name: '', email: '', password: '', confirm: '', radioName: '', slug: '',
  });

  const slugOk = useMemo(() => /^[a-z0-9-]{3,24}$/.test(form.slug), [form.slug]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password !== form.confirm) return;
    router.push('/entrar');
  };

  return (
    <div className="min-h-screen bg-background px-4 py-8">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <Logo />
          <Button asChild variant="ghost" size="sm">
            <Link href="/">Voltar <X /></Link>
          </Button>
        </div>

        <form onSubmit={submit} className="space-y-10">
          <section className="space-y-4">
            <div>
              <h1 className="font-display text-3xl font-semibold">Dados do proprietário</h1>
              <p className="text-muted-foreground">Informações essenciais para a gestão da conta.</p>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Nome completo</Label>
                <Input id="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="João Silva" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">E-mail</Label>
                <Input id="email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="joao@exemplo.com" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Senha</Label>
                <Input id="password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirm">Confirmar senha</Label>
                <Input id="confirm" type="password" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} required />
              </div>
            </div>
          </section>

          <Separator />

          <section className="space-y-4">
            <div>
              <h2 className="font-display text-3xl font-semibold">Informações da rádio</h2>
              <p className="text-muted-foreground">Defina a identidade pública da sua transmissão.</p>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="radioName">Nome da rádio</Label>
                <Input id="radioName" value={form.radioName} onChange={(e) => setForm({ ...form, radioName: e.target.value })} placeholder="Minha Super Rádio" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="slug">Endereço (slug)</Label>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground whitespace-nowrap">tmg.radio/</span>
                  <Input
                    id="slug"
                    value={form.slug}
                    onChange={(e) => setForm({ ...form, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') })}
                    placeholder="minharadio"
                    required
                  />
                  {form.slug && (slugOk ? <Check className="text-emerald-400" /> : <X className="text-destructive" />)}
                </div>
              </div>
            </div>
          </section>

          <Separator />

          <section className="space-y-4">
            <div>
              <h2 className="font-display text-3xl font-semibold">Selecione seu plano</h2>
              <p className="text-muted-foreground">Escolha o plano ideal para a audiência da sua rádio.</p>
            </div>
            <div className="grid md:grid-cols-3 gap-4">
              {PLANS.map((item) => (
                <Card
                  key={item.id}
                  className={`cursor-pointer transition-all ${plan === item.id ? 'ring-1 ring-primary' : ''}`}
                  onClick={() => setPlan(item.id)}
                >
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm font-medium text-muted-foreground">{item.name}</CardTitle>
                      {item.popular && <Badge>Popular</Badge>}
                    </div>
                    <p className="font-display text-3xl font-semibold">
                      {item.price}
                      {item.period && <span className="text-sm text-muted-foreground font-normal">{item.period}</span>}
                    </p>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-1.5 text-sm text-muted-foreground">
                      {item.items.map((line) => <li key={line}>✓ {line}</li>)}
                    </ul>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>

          <Button type="submit" className="w-full" size="lg">
            Criar minha rádio <ArrowRight />
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            Ao criar a rádio, você concorda com nossos Termos de Serviço e Política de Privacidade.
          </p>
        </form>
      </div>
    </div>
  );
}
