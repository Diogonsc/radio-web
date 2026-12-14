'use client';

import AdminLayout from '@/components/admin/AdminLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const PLANS = [
  { name: 'Starter', price: '$9', text: 'Para podcasters e rádios independentes iniciando a jornada.', items: ['Até 500 ouvintes', '5 GB de acervo', '128 kbps', 'Estatísticas básicas'] },
  { name: 'Pro Broadcast', price: '$29', current: true, text: 'Recursos profissionais para crescer com qualidade.', items: ['Até 5.000 ouvintes', '50 GB de acervo', '320 kbps', 'Relatórios demográficos'] },
  { name: 'Enterprise', price: '$99', text: 'Infraestrutura dedicada para redes e emissoras.', items: ['Ouvintes ilimitados', 'Armazenamento ilimitado', 'Multi-bitrate', 'Domínio personalizado'] },
];

export default function SubscriptionPage() {
  return (
    <AdminLayout title="Assinatura e planos" subtitle="Gerencie o plano atual, o faturamento e faça upgrade para desbloquear mais recursos.">
      <div className="p-8 space-y-8">
        <Card>
          <CardContent className="p-6 flex flex-wrap items-center justify-between gap-6">
            <div>
              <p className="font-display text-2xl mb-1 flex items-center gap-2">
                Pro Broadcast <Badge variant="secondary">Ativo</Badge>
              </p>
              <p className="text-sm text-muted-foreground mb-4">Plano intermediário otimizado para emissoras em crescimento.</p>
              <div className="flex flex-wrap gap-8 text-sm text-muted-foreground">
                <span>Preço atual $29/mês</span>
                <span>Próxima cobrança 15 de outubro</span>
                <span>Método •••• 4242</span>
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="outline">Gerenciar pagamento</Button>
              <Button variant="ghost">Cancelar assinatura</Button>
            </div>
          </CardContent>
        </Card>

        <div>
          <h2 className="font-display text-xl mb-1">Planos disponíveis</h2>
          <p className="text-sm text-muted-foreground mb-6">Escolha o nível de performance que melhor atende a audiência.</p>
          <div className="grid md:grid-cols-3 gap-4">
            {PLANS.map((plan) => (
              <Card key={plan.name} className={plan.current ? 'ring-1 ring-primary' : ''}>
                <CardHeader>
                  {plan.current && <Badge className="w-fit">Seu plano atual</Badge>}
                  <CardTitle className="font-display text-2xl">{plan.name}</CardTitle>
                  <CardDescription>{plan.text}</CardDescription>
                  <p className="font-display text-4xl">{plan.price}<span className="text-sm text-muted-foreground">/mês</span></p>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    {plan.items.map((item) => <li key={item}>• {item}</li>)}
                  </ul>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
