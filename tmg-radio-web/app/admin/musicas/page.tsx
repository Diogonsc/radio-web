'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Upload } from 'lucide-react';
import AdminLayout from '@/components/admin/AdminLayout';
import api from '@/lib/api';
import { Track } from '@/types';
import { formatDate, formatDuration } from '@/lib/utils';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

export default function MusicasPage() {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/api/tracks', { params: { search } });
      setTracks(Array.isArray(data) ? data : []);
    } catch { setError('Erro ao carregar músicas'); }
    finally { setLoading(false); }
  }, [search]);

  useEffect(() => { load(); }, [load]);

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`Remover "${title}"?`)) return;
    try {
      await api.delete(`/api/tracks/${id}`);
      setTracks((prev) => prev.filter((t) => t.id !== id));
    } catch { setError('Erro ao remover música'); }
  };

  return (
    <AdminLayout>
      <div className="p-8 space-y-6">
        <div className="flex flex-wrap items-center gap-3">
          <Button asChild size="sm"><Link href="/admin/upload"><Upload /> Upload</Link></Button>
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar na biblioteca..." className="max-w-sm" />
          <p className="ml-auto text-xs text-muted-foreground">{loading ? 'Carregando…' : `${tracks.length} música(s) na biblioteca`}</p>
        </div>

        {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}

        <Card>
          <CardContent className="p-0">
            {loading ? (
              <div className="p-8 space-y-3">{[...Array(4)].map((_, i) => <div key={i} className="h-14 rounded-xl bg-muted animate-pulse" />)}</div>
            ) : tracks.length === 0 ? (
              <p className="text-center text-muted-foreground py-16">Nenhuma música encontrada.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nome</TableHead>
                    <TableHead className="hidden sm:table-cell">Artista</TableHead>
                    <TableHead className="hidden md:table-cell">Álbum</TableHead>
                    <TableHead className="hidden lg:table-cell">Duração</TableHead>
                    <TableHead className="hidden xl:table-cell">Data</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tracks.map((track) => (
                    <TableRow key={track.id}>
                      <TableCell>
                        <p className="font-medium">{track.title}</p>
                        <p className="text-xs text-muted-foreground">{track.genre || 'Áudio'}</p>
                      </TableCell>
                      <TableCell className="hidden sm:table-cell">{track.artist}</TableCell>
                      <TableCell className="hidden md:table-cell">{track.album || '—'}</TableCell>
                      <TableCell className="hidden lg:table-cell">{formatDuration(track.durationSeconds)}</TableCell>
                      <TableCell className="hidden xl:table-cell">{formatDate(track.createdAt)}</TableCell>
                      <TableCell><Badge variant="secondary">Pronto</Badge></TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm" onClick={() => handleDelete(track.id, track.title)}>Remover</Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
