'use client';

import { Loader2, Pause, Play, RotateCcw } from 'lucide-react';
import { useNowPlaying } from '@/hooks/useNowPlaying';
import { usePlayer } from '@/hooks/usePlayer';
import NowPlaying from './NowPlaying';
import VolumeControl from './VolumeControl';
import { Button } from '@/components/ui/button';

const STATUS_LABEL: Record<string, string> = {
  idle: 'Rádio pausada',
  loading: 'Conectando à rádio…',
  playing: 'Tocando ao vivo',
  paused: 'Rádio pausada',
  reconnecting: 'Conexão instável, reconectando…',
  error: 'Não foi possível conectar à rádio',
};

export default function RadioPlayer() {
  const { nowPlaying, isLoading: npLoading, isError: npError } = useNowPlaying();
  const { state, isPlaying, isLoading, isError, retryCount, toggle, retry, volume, isMuted, setVolume, toggleMute } =
    usePlayer();

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-50 border-t bg-background/95 backdrop-blur-md"
      role="region"
      aria-label="Player da rádio"
    >
      <div className="max-w-7xl mx-auto px-4 h-20 flex items-center gap-4">
        <div className="flex-1 min-w-0">
          {nowPlaying ? (
            <NowPlaying data={nowPlaying} isPlaying={isPlaying} />
          ) : npLoading ? (
            <div className="flex items-center gap-4" aria-label="Carregando informações da rádio">
              <div className="w-14 h-14 rounded-lg bg-muted animate-pulse" />
              <div className="space-y-2">
                <div className="h-3 w-32 bg-muted rounded animate-pulse" />
                <div className="h-3 w-20 bg-muted rounded animate-pulse" />
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              {npError ? 'Informações da rádio indisponíveis no momento.' : 'TMG Rádio'}
            </p>
          )}
        </div>

        <span className="sr-only" role="status" aria-live="polite">
          {STATUS_LABEL[state]}
          {state === 'reconnecting' && retryCount > 0 ? ` (tentativa ${retryCount})` : ''}
        </span>

        {state === 'reconnecting' && (
          <span className="hidden md:block text-xs text-muted-foreground" aria-hidden="true">
            Reconectando{retryCount > 0 ? ` (tentativa ${retryCount})` : ''}…
          </span>
        )}

        {isError ? (
          <div className="flex items-center gap-2">
            <span className="hidden sm:block text-xs text-destructive">Falha na conexão</span>
            <Button
              size="sm"
              variant="outline"
              onClick={retry}
              aria-label="Tentar conectar à rádio novamente"
            >
              <RotateCcw /> Tentar novamente
            </Button>
          </div>
        ) : (
          <Button
            size="icon"
            className="h-12 w-12 rounded-full shrink-0"
            onClick={toggle}
            aria-label={isPlaying ? 'Pausar rádio' : isLoading ? 'Conectando, toque para cancelar' : 'Tocar rádio ao vivo'}
            aria-pressed={isPlaying}
          >
            {isLoading ? (
              <Loader2 className="animate-spin" aria-hidden="true" />
            ) : isPlaying ? (
              <Pause aria-hidden="true" />
            ) : (
              <Play aria-hidden="true" />
            )}
          </Button>
        )}

        <VolumeControl
          volume={volume}
          isMuted={isMuted}
          onVolumeChange={setVolume}
          onToggleMute={toggleMute}
        />
      </div>
    </div>
  );
}
