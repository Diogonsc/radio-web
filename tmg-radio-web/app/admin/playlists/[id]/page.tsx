'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Plus, X } from 'lucide-react';
import AdminLayout from '@/components/admin/AdminLayout';
import api from '@/lib/api';
import { Playlist, Track } from '@/types';
import { formatDuration } from '@/lib/utils';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

export default function PlaylistEditorPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [playlist, setPlaylist] = useState<Playlist | null>(null);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const [pl, tr] = await Promise.all([api.get('/api/playlists'), api.get('/api/tracks')]);
      const list: Playlist[] = Array.isArray(pl.data) ? pl.data : [];
      const found = list.find((p) => p.id === id) || null;
      setPlaylist(found);
      setName(found?.name || '');
      setTracks(Array.isArray(tr.data) ? tr.data : []);
    } catch { setError('Erro ao carregar editor'); }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const add = async (trackId: string) => {
    try { await api.post(`/api/playlists/${id}/tracks`, { trackId }); load(); }
    catch (err: any) { setError(err?.response?.data?.message || 'Erro ao adicionar'); }
  };

  const remove = async (trackId: string) => {
    try { await api.delete(`/api/playlists/${id}/tracks/${trackId}`); load(); }
    catch { setError('Erro ao remover'); }
  };

  const selectedIds = new Set(playlist?.playlistTracks?.map((pt) => pt.track.id));
  const duration = playlist?.playlistTracks?.reduce((acc, pt) => acc + (pt.track.durationSeconds || 0), 0) || 0;

  return (
    <AdminLayout>
      <div className="p-8 grid lg:grid-cols-[1.1fr_0.9fr] gap-4 items-start">
        {error && <Alert variant="destructive" className="lg:col-span-2"><AlertDescription>{error}</AlertDescription></Alert>}

        <Card>
          <CardHeader><CardTitle>Biblioteca de músicas</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {tracks.filter((t) => !selectedIds.has(t.id)).map((track) => (
              <div key={track.id} className="flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-sm truncate">{track.title}</p>
                  <p className="text-xs text-muted-foreground truncate">{track.artist}</p>
                </div>
                <span className="text-xs text-muted-foreground">{formatDuration(track.durationSeconds)}</span>
                <Button size="icon" variant="outline" onClick={() => add(track.id)}><Plus /></Button>
              </div>
            ))}
            {tracks.filter((t) => !selectedIds.has(t.id)).length === 0 && (
              <p className="text-sm text-muted-foreground py-8 text-center">Toda a biblioteca já está nesta playlist.</p>
            )}
          </CardContent>
        </Card>

        <Card className="min-h-[520px] flex flex-col">
          <CardHeader>
            <p className="text-[11px] uppercase tracking-widest text-muted-foreground">Sua playlist</p>
            <Input value={name} onChange={(e) => setName(e.target.value)} className="font-display text-2xl h-auto border-0 px-0 shadow-none" />
            <p className="text-xs text-muted-foreground">{playlist?.playlistTracks?.length || 0} faixas · {formatDuration(duration)}</p>
          </CardHeader>
          <CardContent className="flex-1 space-y-2">
            {playlist?.playlistTracks?.map((pt, i) => (
              <Card key={pt.id}>
                <CardContent className="p-3 flex items-center gap-3">
                  <span className="text-muted-foreground text-xs w-4">{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm truncate">{pt.track.title}</p>
                    <p className="text-xs text-muted-foreground truncate">{pt.track.artist}</p>
                  </div>
                  <span className="text-xs text-muted-foreground">{formatDuration(pt.track.durationSeconds)}</span>
                  <Button size="icon" variant="ghost" onClick={() => remove(pt.track.id)}><X /></Button>
                </CardContent>
              </Card>
            ))}
            <div className="flex justify-end gap-2 pt-6">
              <Button variant="outline" onClick={() => router.push('/admin/playlists')}>Descartar</Button>
              <Button onClick={() => router.push('/admin/playlists')}>Salvar</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
