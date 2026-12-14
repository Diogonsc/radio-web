'use client';

/** Card "agora tocando" da home com dados reais da API (sem mock). */
import { Loader2, Pause, Play, RotateCcw } from 'lucide-react';
import { useNowPlaying } from '@/hooks/useNowPlaying';
import { usePlayer } from '@/hooks/usePlayer';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function HomeNowPlaying() {
  const { nowPlaying, isLoading, isError, retry: retryNowPlaying } = useNowPlaying();
  const { state, isPlaying, isLoading: playerLoading, isError: playerError, toggle, retry } = usePlayer();
  const song = nowPlaying?.song;

  return (
    <Card className="shadow-glow">
      <CardHeader className="flex-row items-start justify-between space-y-0">
        <div className="min-w-0">
          <CardDescription>Agora tocando</CardDescription>
          <CardTitle className="font-display text-lg mt-1 truncate">
            {isLoading
              ? 'Carregando…'
              : isError
                ? 'Informação indisponível'
                : song?.title || 'TMG Rádio ao vivo'}
          </CardTitle>
          <p className="text-sm text-muted-foreground truncate">
            {isError
              ? 'Não foi possível falar com a rádio agora.'
              : song?.artist || (nowPlaying?.isLive ? nowPlaying.streamerName || 'Ao vivo' : 'AutoDJ')}
          </p>
        </div>
        {nowPlaying && (
          <Badge variant="secondary">
            {nowPlaying.listeners.toLocaleString('pt-BR')} ouvinte{nowPlaying.listeners === 1 ? '' : 's'}
          </Badge>
        )}
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-3">
          {playerError ? (
            <Button variant="outline" onClick={retry} aria-label="Tentar conectar à rádio novamente">
              <RotateCcw /> Tentar novamente
            </Button>
          ) : (
            <Button
              onClick={toggle}
              aria-label={isPlaying ? 'Pausar rádio' : 'Ouvir rádio ao vivo'}
              aria-pressed={isPlaying}
            >
              {playerLoading ? (
                <Loader2 className="animate-spin" aria-hidden="true" />
              ) : isPlaying ? (
                <Pause aria-hidden="true" />
              ) : (
                <Play aria-hidden="true" />
              )}
              {state === 'reconnecting' ? 'Reconectando…' : isPlaying ? 'Pausar' : 'Ouvir agora'}
            </Button>
          )}
          {isError && (
            <Button variant="ghost" size="sm" onClick={retryNowPlaying}>
              Atualizar informações
            </Button>
          )}
          {nowPlaying && (
            <span className="text-xs text-muted-foreground">
              {nowPlaying.isLive ? 'Transmissão ao vivo' : 'AutoDJ'}
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
