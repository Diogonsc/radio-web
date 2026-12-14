'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import AdminLayout from '@/components/admin/AdminLayout';
import api from '@/lib/api';
import { Playlist, User } from '@/types';
import { DAY_SHORT } from '@/lib/utils';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';

export default function NovoProgramaPage() {
  const router = useRouter();
  const [djs, setDjs] = useState<User[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    title: '', description: '', djId: '', playlistId: '',
    startDate: '', startTime: '08:00', endTime: '10:00', dayOfWeek: 1, isRecurring: true,
  });

  useEffect(() => {
    Promise.all([
      api.get('/api/users').catch(() => ({ data: [] })),
      api.get('/api/playlists').catch(() => ({ data: [] })),
    ]).then(([users, pls]) => {
      setDjs(Array.isArray(users.data) ? users.data : []);
      setPlaylists(Array.isArray(pls.data) ? pls.data : []);
    });
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await api.post('/api/schedule', {
        title: form.title, description: form.description,
        djId: form.djId || undefined, dayOfWeek: form.dayOfWeek,
        startTime: form.startTime, endTime: form.endTime, isRecurring: form.isRecurring,
      });
      router.push('/admin/programacao');
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Erro ao salvar programa');
    } finally { setSubmitting(false); }
  };

  return (
    <AdminLayout title="Criar novo programa" subtitle="Configure os detalhes e a grade de horário da nova atração.">
      <form onSubmit={submit} className="p-8">
        {error && <Alert variant="destructive" className="mb-4"><AlertDescription>{error}</AlertDescription></Alert>}
        <Card>
          <CardContent className="p-6 grid lg:grid-cols-[1.2fr_0.8fr] gap-6">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Nome do programa</Label>
                <Input id="title" placeholder="Ex: Manhã Eletrônica" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Descrição</Label>
                <Textarea id="description" placeholder="Detalhes sobre o conteúdo..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>DJ / Apresentador</Label>
                  <Select value={form.djId || 'none'} onValueChange={(v) => setForm({ ...form, djId: v === 'none' ? '' : v })}>
                    <SelectTrigger><SelectValue placeholder="Selecionar um DJ" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Selecionar um DJ</SelectItem>
                      {djs.map((dj) => <SelectItem key={dj.id} value={dj.id}>{dj.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Playlist base</Label>
                  <Select value={form.playlistId || 'none'} onValueChange={(v) => setForm({ ...form, playlistId: v === 'none' ? '' : v })}>
                    <SelectTrigger><SelectValue placeholder="Selecionar a playlist" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Selecionar a playlist</SelectItem>
                      {playlists.map((pl) => <SelectItem key={pl.id} value={pl.id}>{pl.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="startDate">Data de início</Label>
                <Input id="startDate" type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="startTime">Hora inicial</Label>
                  <Input id="startTime" type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="endTime">Hora final</Label>
                  <Input id="endTime" type="time" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} required />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Dias da semana</Label>
                <div className="flex flex-wrap gap-2">
                  {DAY_SHORT.map((d, i) => (
                    <Button key={d} type="button" size="sm" variant={form.dayOfWeek === i ? 'default' : 'outline'} onClick={() => setForm({ ...form, dayOfWeek: i })}>
                      {d}
                    </Button>
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between rounded-lg border p-4">
                <div>
                  <p className="text-sm font-medium">Repetição semanal</p>
                  <p className="text-xs text-muted-foreground">Repetir automaticamente</p>
                </div>
                <Switch checked={form.isRecurring} onCheckedChange={(v) => setForm({ ...form, isRecurring: v })} />
              </div>
            </div>
          </CardContent>
        </Card>
        <div className="flex justify-end gap-2 mt-6">
          <Button type="button" variant="outline" onClick={() => router.push('/admin/programacao')}>Cancelar</Button>
          <Button type="submit" disabled={submitting}>{submitting ? 'Salvando...' : 'Salvar programa'}</Button>
        </div>
      </form>
    </AdminLayout>
  );
}
