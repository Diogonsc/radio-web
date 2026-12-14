'use client';

import { useState, useEffect, useRef } from 'react';
import { Pause, Play, Plus, Trash2 } from 'lucide-react';
import AdminLayout from '@/components/admin/AdminLayout';
import api from '@/lib/api';
import { Spot } from '@/types';
import { formatDate } from '@/lib/utils';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function SpotsPage() {
  const [spots, setSpots] = useState<Spot[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    name: '', advertiser: '', intervalMinutes: 30, startsAt: '', endsAt: '',
  });

  const load = async () => {
    try {
      const { data } = await api.get('/api/spots');
      setSpots(Array.isArray(data) ? data : []);
    } catch { setError('Erro ao carregar spots'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    const file = fileRef.current?.files?.[0];
    if (!file) { setError('Selecione um arquivo de áudio'); return; }
    setUploading(true); setError(''); setSuccess('');

    const fd = new FormData();
    fd.append('file', file);
    fd.append('name', form.name);
    fd.append('advertiser', form.advertiser);
    fd.append('intervalMinutes', String(form.intervalMinutes));
    if (form.startsAt) fd.append('startsAt', new Date(form.startsAt).toISOString());
    if (form.endsAt) fd.append('endsAt', new Date(form.endsAt).toISOString());

    try {
      await api.post('/api/spots/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setSuccess('Spot enviado com sucesso!');
      setForm({ name: '', advertiser: '', intervalMinutes: 30, startsAt: '', endsAt: '' });
      if (fileRef.current) fileRef.current.value = '';
      setShowForm(false);
      load();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Erro no upload do spot');
    } finally { setUploading(false); }
  };

  const handleToggle = async (spot: Spot) => {
    try {
      await api.patch(`/api/spots/${spot.id}`, { isActive: !spot.isActive });
      load();
    } catch { setError('Erro ao atualizar spot'); }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Remover spot "${name}"?`)) return;
    try {
      await api.delete(`/api/spots/${id}`);
      setSpots((prev) => prev.filter((s) => s.id !== id));
    } catch { setError('Erro ao remover spot'); }
  };

  return (
    <AdminLayout>
      <div className="p-8 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Spots & Anúncios</h1>
            <p className="text-muted-foreground text-sm mt-1">Áudios inseridos automaticamente pelo AutoDJ em intervalos configuráveis.</p>
          </div>
          <Button onClick={() => setShowForm(!showForm)}><Plus /> Novo spot</Button>
        </div>

        {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
        {success && <Alert><AlertDescription>{success}</AlertDescription></Alert>}

        {showForm && (
          <Card>
            <CardHeader><CardTitle>Novo Spot / Anúncio</CardTitle></CardHeader>
            <CardContent>
              <form onSubmit={handleUpload} className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Arquivo de áudio *</Label>
                    <Input ref={fileRef} type="file" accept="audio/*" />
                  </div>
                  <div className="space-y-2">
                    <Label>Nome do spot *</Label>
                    <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ex: Spot Loja do João" required />
                  </div>
                  <div className="space-y-2">
                    <Label>Anunciante *</Label>
                    <Input value={form.advertiser} onChange={(e) => setForm({ ...form, advertiser: e.target.value })} placeholder="Nome do anunciante" required />
                  </div>
                  <div className="space-y-2">
                    <Label>Intervalo (minutos)</Label>
                    <Input type="number" min={5} max={120} value={form.intervalMinutes} onChange={(e) => setForm({ ...form, intervalMinutes: Number(e.target.value) })} />
                  </div>
                  <div className="space-y-2">
                    <Label>Início da veiculação</Label>
                    <Input type="date" value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                    <Label>Fim da veiculação</Label>
                    <Input type="date" value={form.endsAt} onChange={(e) => setForm({ ...form, endsAt: e.target.value })} />
                  </div>
                </div>
                <div className="flex gap-3">
                  <Button type="submit" disabled={uploading}>{uploading ? 'Enviando...' : 'Enviar spot'}</Button>
                  <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancelar</Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {loading ? (
          <div className="space-y-3">{[...Array(3)].map((_, i) => <div key={i} className="h-16 rounded-xl bg-muted animate-pulse" />)}</div>
        ) : spots.length === 0 ? (
          <p className="text-muted-foreground text-sm py-8 text-center">Nenhum spot cadastrado ainda.</p>
        ) : (
          <div className="space-y-3">
            {spots.map((spot) => (
              <Card key={spot.id}>
                <CardContent className="flex items-center gap-4 p-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <p className="font-medium text-sm">{spot.name}</p>
                      <Badge variant={spot.isActive ? 'secondary' : 'outline'}>{spot.isActive ? 'Ativo' : 'Inativo'}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {spot.advertiser} · a cada {spot.intervalMinutes} min
                      {spot.startsAt && ` · início ${formatDate(spot.startsAt)}`}
                      {spot.endsAt && ` · fim ${formatDate(spot.endsAt)}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button size="icon" variant="ghost" onClick={() => handleToggle(spot)} title={spot.isActive ? 'Desativar' : 'Ativar'}>
                      {spot.isActive ? <Pause /> : <Play />}
                    </Button>
                    <Button size="icon" variant="ghost" onClick={() => handleDelete(spot.id, spot.name)}>
                      <Trash2 />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
