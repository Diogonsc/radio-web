'use client';

import { useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import AreaChart from '@/components/charts/AreaChart';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const RANGES = ['Hoje', '7 dias', '30 dias', 'Personalizado'];
const WEEK = [0.4, 0.5, 2.8, 5.2, 6.4, 6.8, 5.5];
const HOURS = [0.6, 0.5, 0.4, 1.2, 3.4, 5.8, 6.2, 7.1, 6.8, 7.2, 5.4, 3.2];

export default function AnalyticsPage() {
  const [range, setRange] = useState('7 dias');

  return (
    <AdminLayout title="Analytics de audiência" subtitle="Acompanhe o crescimento da estação e o engajamento dos ouvintes.">
      <div className="p-8 space-y-6">
        <div className="flex justify-end gap-2">
          {RANGES.map((item) => (
            <Button key={item} size="sm" variant={range === item ? 'secondary' : 'ghost'} onClick={() => setRange(item)}>
              {item}
            </Button>
          ))}
        </div>
        <div className="grid md:grid-cols-4 gap-4">
          {[
            { label: 'Total de ouvintes', value: '124.592', extra: '+12,5% vs período' },
            { label: 'Pico atual', value: '8.402', extra: 'Sexta às 20:00' },
            { label: 'Sessão média', value: '42 min', extra: '-2,1% último período' },
            { label: 'Músicas tocadas', value: '18.400', extra: '12 playlists únicas' },
          ].map((card) => (
            <Card key={card.label}>
              <CardHeader>
                <CardDescription>{card.label}</CardDescription>
                <CardTitle className="font-display text-3xl">{card.value}</CardTitle>
              </CardHeader>
              <CardContent><p className="text-xs text-muted-foreground">{card.extra}</p></CardContent>
            </Card>
          ))}
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Audiência ao longo do tempo</CardTitle>
            <CardDescription>Conexões ativas por hora</CardDescription>
          </CardHeader>
          <CardContent className="h-64">
            <AreaChart points={WEEK} labels={['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']} />
          </CardContent>
        </Card>
        <div className="grid lg:grid-cols-[1.3fr_0.7fr] gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Horários de pico</CardTitle>
              <CardDescription>Volume médio de conexões por hora do dia</CardDescription>
            </CardHeader>
            <CardContent className="flex items-end gap-2 h-44">
              {HOURS.map((v, i) => <div key={i} className="flex-1 rounded-t-md bg-primary/70" style={{ height: `${v * 12}%` }} />)}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Distribuição de dispositivos</CardTitle></CardHeader>
            <CardContent>
              <div className="text-center font-display text-4xl mb-6">55%</div>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex justify-between"><span>App mobile</span><Badge variant="secondary">55%</Badge></li>
                <li className="flex justify-between"><span>Player web</span><Badge variant="outline">30%</Badge></li>
                <li className="flex justify-between"><span>Smart speakers</span><Badge variant="outline">15%</Badge></li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>
    </AdminLayout>
  );
}
