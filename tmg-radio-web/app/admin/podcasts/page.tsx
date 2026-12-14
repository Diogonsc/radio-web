'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { Eye, Plus, Trash2 } from 'lucide-react';
import AdminLayout from '@/components/admin/AdminLayout';
import api from '@/lib/api';
import { podcastRssUrl } from '@/lib/config';
import { Episode, User } from '@/types';
import { formatDate, formatDuration, formatFileSize } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

export default function PodcastsAdminPage() {
  const { user } = useAuth();
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [djs, setDjs] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    title: '', showName: '', description: '', djId: '',
    season: '', episodeNumber: '', coverImageUrl: '', isPublished: true,
  });

  const isAdmin = user?.role === 'ADMIN';

  const load = useCallback(async () => {
    try {
      const endpoint = isAdmin ? '/api/podcasts/admin' : '/api/podcasts?limit=50';
      const [ep, usr] = await Promise.all([
        api.get(endpoint),
        isAdmin ? api.get('/api/users').catch(() => ({ data: [] })) : Promise.resolve({ data: [] }),
      ]);
      const epData = Array.isArray(ep.data) ? ep.data : (ep.data?.data || []);
      setEpisodes(epData);
      setDjs(Array.isArray(usr.data) ? usr.data : []);
    } catch { setError('Erro ao carregar episódios'); }
    finally { setLoading(false); }
  }, [isAdmin]);

  useEffect(() => { if (user) load(); }, [user, load]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    const file = fileRef.current?.files?.[0];
    if (!file) { setError('Selecione um arquivo de áudio'); return; }
    setUploading(true); setError(''); setSuccess('');

    const fd = new FormData();
    fd.append('file', file);
    fd.append('title', form.title);
    fd.append('showName', form.showName);
    if (form.description) fd.append('description', form.description);
    if (form.djId) fd.append('djId', form.djId);
    if (form.season) fd.append('season', form.season);
    if (form.episodeNumber) fd.append('episodeNumber', form.episodeNumber);
    if (form.coverImageUrl) fd.append('coverImageUrl', form.coverImageUrl);
    fd.append('isPublished', String(form.isPublished));

    try {
      await api.post('/api/podcasts/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setSuccess('Episódio publicado com sucesso!');
      setForm({ title: '', showName: '', description: '', djId: '', season: '', episodeNumber: '', coverImageUrl: '', isPublished: true });
      if (fileRef.current) fileRef.current.value = '';
      setShowForm(false);
      load();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Erro no upload do episódio');
    } finally { setUploading(false); }
  };

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`Remover episódio "${title}"?`)) return;
    try {
      await api.delete(`/api/podcasts/${id}`);
      setEpisodes((prev) => prev.filter((e) => e.id !== id));
    } catch { setError('Erro ao remover episódio'); }
  };

  const handleTogglePublish = async (ep: Episode) => {
    try {
      await api.patch(`/api/podcasts/${ep.id}`, { isPublished: !(ep as any).isPublished });
      load();
    } catch { setError('Erro ao atualizar episódio'); }
  };

  return (
    <AdminLayout>
      <div className="p-8 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Podcasts & Episódios</h1>
            <a href={podcastRssUrl()} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline mt-1 inline-block">
              Ver feed RSS →
            </a>
          </div>
          <Button onClick={() => setShowForm(!showForm)}><Plus /> Novo episódio</Button>
        </div>

        {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
        {success && <Alert><AlertDescription>{success}</AlertDescription></Alert>}

        {showForm && (
          <Card>
            <CardHeader><CardTitle>Novo Episódio</CardTitle></CardHeader>
            <CardContent>
              <form onSubmit={handleUpload} className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2 space-y-2">
                    <Label>Arquivo de áudio *</Label>
                    <Input ref={fileRef} type="file" accept="audio/*" />
                  </div>
                  <div className="space-y-2">
                    <Label>Título *</Label>
                    <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Ex: Ep. 42 — Os melhores de 2026" required />
                  </div>
                  <div className="space-y-2">
                    <Label>Nome do show *</Label>
                    <Input value={form.showName} onChange={(e) => setForm({ ...form, showName: e.target.value })} placeholder="Ex: Morning Drive" required />
                  </div>
                  {isAdmin && (
                    <div className="space-y-2">
                      <Label>DJ / Locutor</Label>
                      <Select value={form.djId || 'none'} onValueChange={(value) => setForm({ ...form, djId: value === 'none' ? '' : value })}>
                        <SelectTrigger><SelectValue placeholder="Nenhum" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">Nenhum</SelectItem>
                          {djs.map((d) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                  <div className="space-y-2">
                    <Label>Temporada</Label>
                    <Input type="number" min={1} value={form.season} onChange={(e) => setForm({ ...form, season: e.target.value })} placeholder="Ex: 1" />
                  </div>
                  <div className="space-y-2">
                    <Label>Número do episódio</Label>
                    <Input type="number" min={1} value={form.episodeNumber} onChange={(e) => setForm({ ...form, episodeNumber: e.target.value })} placeholder="Ex: 42" />
                  </div>
                  <div className="sm:col-span-2 space-y-2">
                    <Label>Descrição</Label>
                    <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} placeholder="Resumo do episódio..." />
                  </div>
                  <div className="sm:col-span-2 space-y-2">
                    <Label>URL da capa (opcional)</Label>
                    <Input value={form.coverImageUrl} onChange={(e) => setForm({ ...form, coverImageUrl: e.target.value })} placeholder="https://..." />
                  </div>
                  <div className="flex items-center gap-3">
                    <Checkbox id="publish" checked={form.isPublished} onCheckedChange={(checked) => setForm({ ...form, isPublished: checked === true })} />
                    <Label htmlFor="publish">Publicar imediatamente</Label>
                  </div>
                </div>
                <div className="flex gap-3">
                  <Button type="submit" disabled={uploading}>{uploading ? 'Publicando...' : 'Publicar episódio'}</Button>
                  <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancelar</Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {loading ? (
          <div className="space-y-3">{[...Array(4)].map((_, i) => <div key={i} className="h-20 rounded-xl bg-muted animate-pulse" />)}</div>
        ) : episodes.length === 0 ? (
          <p className="text-muted-foreground text-sm py-8 text-center">Nenhum episódio publicado ainda.</p>
        ) : (
          <div className="space-y-3">
            {episodes.map((ep) => (
              <Card key={ep.id}>
                <CardContent className="flex items-center gap-4 p-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-xs text-primary font-medium">{ep.showName}</span>
                      {(ep as any).isPublished === false && <Badge variant="outline">Rascunho</Badge>}
                    </div>
                    <p className="font-medium text-sm line-clamp-1">{ep.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {ep.dj?.name || '—'} · {formatDate(ep.publishedAt)} · {formatDuration(ep.durationSeconds)} · {formatFileSize(ep.fileSizeBytes)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button size="icon" variant="ghost" onClick={() => handleTogglePublish(ep)} title={(ep as any).isPublished === false ? 'Publicar' : 'Despublicar'}>
                      <Eye />
                    </Button>
                    <Button size="icon" variant="ghost" onClick={() => handleDelete(ep.id, ep.title)}>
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
