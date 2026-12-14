'use client';

import { useEffect, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export default function SettingsPage() {
  const [form, setForm] = useState({
    name: 'TMG Rádio',
    slogan: 'A melhor seleção de batidas eletrônicas.',
    email: 'hello@tmgradio.com',
  });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const raw = localStorage.getItem('tmg_station_settings');
    if (raw) setForm(JSON.parse(raw));
  }, []);

  const save = () => {
    localStorage.setItem('tmg_station_settings', JSON.stringify(form));
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <AdminLayout title="Configurações" subtitle="Gerencie preferências, integrações e o perfil público da estação.">
      <div className="p-8">
        <Card>
          <CardContent className="p-6">
            <Tabs defaultValue="geral">
              <TabsList>
                <TabsTrigger value="geral">Informações gerais</TabsTrigger>
                <TabsTrigger value="idioma">Idioma</TabsTrigger>
                <TabsTrigger value="fuso">Fuso horário</TabsTrigger>
                <TabsTrigger value="dominio">Domínio</TabsTrigger>
                <TabsTrigger value="integracoes">Integrações</TabsTrigger>
              </TabsList>
              <TabsContent value="geral" className="max-w-xl space-y-5 pt-6">
                <div>
                  <h2 className="font-display text-2xl mb-1">Informações da estação</h2>
                  <p className="text-sm text-muted-foreground">Configure os detalhes públicos que aparecem no player e nas páginas.</p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="name">Nome da estação</Label>
                  <Input id="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="slogan">Tagline / slogan</Label>
                  <Input id="slogan" value={form.slogan} onChange={(e) => setForm({ ...form, slogan: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">E-mail de contato</Label>
                  <Input id="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                </div>
                <div className="flex justify-end">
                  <Button onClick={save}>{saved ? 'Salvo' : 'Salvar alterações'}</Button>
                </div>
              </TabsContent>
              {['idioma', 'fuso', 'dominio', 'integracoes'].map((id) => (
                <TabsContent key={id} value={id} className="pt-6">
                  <Card>
                    <CardHeader>
                      <CardTitle>Em breve</CardTitle>
                      <CardDescription>Esta seção ainda está em construção.</CardDescription>
                    </CardHeader>
                  </Card>
                </TabsContent>
              ))}
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
