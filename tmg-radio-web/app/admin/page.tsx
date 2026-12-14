'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import AdminLayout from '@/components/admin/AdminLayout';
import AreaChart from '@/components/charts/AreaChart';
import { useNowPlaying } from '@/hooks/useNowPlaying';
import api from '@/lib/api';
import { ScheduleEntry, Track } from '@/types';
import { formatDuration } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

const AUDIENCE = [6, 6.2, 6.4, 6.8, 7.2, 8.4, 11, 14, 16.5, 17.2, 17.4, 17.8];

export default function AdminDashboard() {
  const { nowPlaying } = useNowPlaying();
  const [tracks, setTracks] = useState<Track[]>([]);
  const [nextShows, setNextShows] = useState<ScheduleEntry[]>([]);
  const [uptime] = useState('14h 32m 05s');

  useEffect(() => {
    Promise.all([
      api.get('/api/tracks').catch(() => ({ data: [] })),
      api.get('/api/schedule/week').catch(() => ({ data: [] })),
    ]).then(([tr, sch]) => {
      setTracks((Array.isArray(tr.data) ? tr.data : []).slice(0, 4));
      const list: ScheduleEntry[] = Array.isArray(sch.data) ? sch.data : [];
      setNextShows(list.slice(0, 3));
    });
  }, []);

  return (
    <AdminLayout>
      <div className="p-8 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          <Card>
            <CardHeader>
              <CardDescription>Status da transmissão</CardDescription>
              <CardTitle className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                {nowPlaying?.isLive ? 'Ao vivo' : 'No ar'}
              </CardTitle>
            </CardHeader>
            <CardContent><p className="text-xs text-muted-foreground">Uptime: {uptime}</p></CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardDescription>Agora tocando</CardDescription>
              <CardTitle className="truncate">{nowPlaying?.song.title || 'AutoDJ'}</CardTitle>
            </CardHeader>
            <CardContent><p className="text-sm text-muted-foreground truncate">{nowPlaying?.song.artist || 'TMG Rádio'}</p></CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardDescription>Ouvintes online</CardDescription>
              <CardTitle>{(nowPlaying?.listeners || 0).toLocaleString('pt-BR')}</CardTitle>
            </CardHeader>
            <CardContent className="h-8"><AreaChart points={[4, 5, 5, 8, 10, 9, 12, 14]} height={32} /></CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardDescription>Espaço utilizado</CardDescription>
              <CardTitle>4.2 GB <span className="text-sm text-muted-foreground">/ 5.0 GB</span></CardTitle>
            </CardHeader>
            <CardContent>
              <Progress value={84} />
              <p className="text-xs text-muted-foreground mt-2">84% da capacidade</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid xl:grid-cols-[1.6fr_0.8fr] gap-4">
          <Card>
            <CardHeader className="flex-row items-start justify-between space-y-0">
              <div>
                <CardTitle>Audiência (últimas 24h)</CardTitle>
                <CardDescription>Pico de acesso às 19:00 BRT</CardDescription>
              </div>
              <div className="flex gap-2">
                <Badge>24h</Badge>
                <Badge variant="outline">7d</Badge>
              </div>
            </CardHeader>
            <CardContent className="h-56">
              <AreaChart points={AUDIENCE} labels={['00:00', '06:00', '12:00', '18:00', 'Agora']} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle>Próxima programação</CardTitle>
              <Button asChild variant="ghost" size="sm"><Link href="/admin/programacao">↗</Link></Button>
            </CardHeader>
            <CardContent className="space-y-3">
              {(nextShows.length ? nextShows : [
                { id: '1', title: 'Electronic Vibes', startTime: '14:00', endTime: '16:00', dj: { id: '1', name: 'DJ Marcus' }, dayOfWeek: 1, isRecurring: true },
                { id: '2', title: 'Synthwave Sunset', startTime: '16:00', endTime: '18:00', dayOfWeek: 1, isRecurring: true },
                { id: '3', title: 'Talk Show: Tech Today', startTime: '18:00', endTime: '20:00', dj: { id: '2', name: 'Sarah Jenkins' }, dayOfWeek: 1, isRecurring: true },
              ] as ScheduleEntry[]).map((show) => (
                <Card key={show.id}>
                  <CardContent className="p-4">
                    <p className="text-xs text-muted-foreground mb-1">{show.startTime} – {show.endTime}</p>
                    <p className="font-medium">{show.title}</p>
                    <p className="text-sm text-muted-foreground">{show.dj?.name || 'AutoDJ'}</p>
                  </CardContent>
                </Card>
              ))}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle>Músicas recentes</CardTitle>
            <Button asChild variant="link"><Link href="/admin/musicas">Ver histórico →</Link></Button>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Título</TableHead>
                  <TableHead>Artista</TableHead>
                  <TableHead className="text-right">Horário</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tracks.length === 0 ? (
                  <TableRow><TableCell colSpan={3} className="text-center text-muted-foreground">Nenhuma música recente.</TableCell></TableRow>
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
