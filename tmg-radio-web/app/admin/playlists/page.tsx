'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import AdminLayout from '@/components/admin/AdminLayout';
import api from '@/lib/api';
import { Playlist } from '@/types';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const COVERS = ['from-primary/40 to-secondary/40', 'from-muted to-background', 'from-card to-muted'];

export default function PlaylistsPage() {
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);

  const load = async () => {
    try {
      const { data } = await api.get('/api/playlists');
      setPlaylists(Array.isArray(data) ? data : []);
    } catch { setError('Erro ao carregar playlists'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const create = async () => {
    const name = prompt('Nome da playlist');
    if (!name) return;
    setCreating(true);
    try {
      await api.post('/api/playlists', { name, type: 'GENERAL', weight: 1 });
      load();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Erro ao criar playlist');
    } finally { setCreating(false); }
  };

  return (
    <AdminLayout title="Playlists" subtitle="Organize e gerencie os blocos de áudio da transmissão.">
      <div className="p-8">
        <div className="flex justify-end mb-6">
          <Button onClick={create} disabled={creating}><Plus /> Nova playlist</Button>
        </div>
        {error && <Alert variant="destructive" className="mb-4"><AlertDescription>{error}</AlertDescription></Alert>}
        {loading ? (
          <div className="grid md:grid-cols-3 gap-4">{[...Array(3)].map((_, i) => <div key={i} className="h-64 rounded-xl bg-muted animate-pulse" />)}</div>
        ) : playlists.length === 0 ? (
          <p className="text-center text-muted-foreground py-16">Nenhuma playlist criada ainda.</p>
        ) : (
          <div className="grid md:grid-cols-3 gap-4">
            {playlists.map((pl, i) => (
              <Link key={pl.id} href={`/admin/playlists/${pl.id}`}>
                <Card className="overflow-hidden hover:ring-1 hover:ring-primary/40 transition-all">
                  <div className={`h-40 bg-gradient-to-br ${COVERS[i % COVERS.length]}`} />
                  <CardHeader>
                    <CardTitle className="font-display">{pl.name}</CardTitle>
                    <CardDescription>{pl.playlistTracks?.length || 0} músicas · {pl.isActive ? 'Ativa' : 'Inativa'}</CardDescription>
                  </CardHeader>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
