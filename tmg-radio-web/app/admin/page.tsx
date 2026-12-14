'use client';

/**
 * Dashboard só com dados reais da API (FE-05): now-playing/ouvintes,
 * músicas e grade. Sem uptime/disco/audiência fictícios; erro ≠ vazio.
 */
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import AdminLayout from '@/components/admin/AdminLayout';
import { useNowPlaying } from '@/hooks/useNowPlaying';
import api from '@/lib/api';
import { ScheduleEntry, Track } from '@/types';
import { formatDuration } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

export default function AdminDashboard() {
  const { nowPlaying, isLoading: npLoading, isError: npError, retry: retryNowPlaying } = useNowPlaying();
  const [tracks, setTracks] = useState<Track[]>([]);
  const [nextShows, setNextShows] = useState<ScheduleEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setError(false);
    Promise.allSettled([api.get('/api/tracks'), api.get('/api/schedule/week')])
      .then(([tr, sch]) => {
        if (tr.status === 'fulfilled') {
          setTracks((Array.isArray(tr.value.data) ? tr.value.data : []).slice(0, 4));
        }
        if (sch.status === 'fulfilled') {
          const list: ScheduleEntry[] = Array.isArray(sch.value.data) ? sch.value.data : [];
          setNextShows(list.slice(0, 3));
        }
        if (tr.status === 'rejected' || sch.status === 'rejected') setError(true);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <AdminLayout>
      <div className="p-8 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader>
              <CardDescription>Status da transmissão</CardDescription>
              <CardTitle className="flex items-center gap-2">
                <span
                  className={`w-2 h-2 rounded-full ${npError ? 'bg-destructive' : nowPlaying ? 'bg-emerald-400' : 'bg-muted-foreground'}`}
                  aria-hidden="true"
                />
                {npLoading
                  ? 'Carregando…'
                  : npError
                    ? 'Sem informação'
                    : nowPlaying?.isLive
                      ? 'Ao vivo'
                      : 'No ar (AutoDJ)'}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {npError ? (
                <Button variant="link" size="sm" className="h-auto p-0" onClick={retryNowPlaying}>
                  Tentar novamente
                </Button>
              ) : (
                <p className="text-xs text-muted-foreground">
                  {nowPlaying?.isLive && nowPlaying.streamerName
                    ? `Apresentando: ${nowPlaying.streamerName}`
                    : 'Fonte: now-playing da API'}
                </p>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardDescription>Agora tocando</CardDescription>
              <CardTitle className="truncate">
                {npLoading ? 'Carregando…' : npError ? '—' : nowPlaying?.song.title || 'Sem informação'}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground truncate">
                {npError ? 'Now-playing indisponível' : nowPlaying?.song.artist || 'TMG Rádio'}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardDescription>Ouvintes online agora</CardDescription>
              <CardTitle>
                {npLoading ? '…' : npError ? '—' : (nowPlaying?.listeners ?? 0).toLocaleString('pt-BR')}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground">
                Contagem atual da API. Histórico de audiência: em breve (ver Estatísticas).
              </p>
            </CardContent>
          </Card>
        </div>

        {error && (
          <div className="flex items-center gap-3 text-sm" role="alert">
            <p className="text-destructive">Parte dos dados do painel não carregou.</p>
            <Button variant="outline" size="sm" onClick={load}>Tentar novamente</Button>
          </div>
        )}

        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle>Programação cadastrada</CardTitle>
            <Button asChild variant="ghost" size="sm">
              <Link href="/admin/programacao" aria-label="Abrir grade de programação">↗</Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {loading ? (
              <p className="text-sm text-muted-foreground">Carregando programação…</p>
            ) : nextShows.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {error ? 'Não foi possível carregar a programação.' : 'Nenhum programa cadastrado ainda.'}
              </p>
            ) : (
              nextShows.map((show) => (
                <Card key={show.id}>
                  <CardContent className="p-4">
                    <p className="text-xs text-muted-foreground mb-1">{show.startTime} – {show.endTime}</p>
                    <p className="font-medium">{show.title}</p>
                    <p className="text-sm text-muted-foreground">{show.dj?.name || 'AutoDJ'}</p>
                  </CardContent>
                </Card>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle>Músicas recentes</CardTitle>
            <Button asChild variant="link"><Link href="/admin/musicas">Ver biblioteca →</Link></Button>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Título</TableHead>
                  <TableHead>Artista</TableHead>
                  <TableHead className="text-right">Duração</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow><TableCell colSpan={3} className="text-center text-muted-foreground">Carregando…</TableCell></TableRow>
                ) : tracks.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center text-muted-foreground">
                      {error ? 'Não foi possível carregar as músicas.' : 'Nenhuma música cadastrada ainda.'}
                    </TableCell>
                  </TableRow>
                ) : tracks.map((track) => (
                  <TableRow key={track.id}>
                    <TableCell className="font-medium">{track.title}</TableCell>
                    <TableCell>{track.artist}</TableCell>
                    <TableCell className="text-right text-muted-foreground">{formatDuration(track.durationSeconds)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
