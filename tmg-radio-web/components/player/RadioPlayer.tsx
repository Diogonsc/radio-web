'use client';

import { Loader2, Pause, Play } from 'lucide-react';
import { useNowPlaying } from '@/hooks/useNowPlaying';
import { usePlayer } from '@/hooks/usePlayer';
import NowPlaying from './NowPlaying';
import VolumeControl from './VolumeControl';
import { Button } from '@/components/ui/button';

export default function RadioPlayer() {
  const { nowPlaying, isLoading: npLoading } = useNowPlaying();
  const { isPlaying, isLoading, isError, toggle, volume, isMuted, setVolume, toggleMute } = usePlayer();

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 border-t bg-background/96 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 h-20 flex items-center gap-4">
        <div className="flex-1 min-w-0">
          {nowPlaying && !npLoading ? (
            <NowPlaying data={nowPlaying} isPlaying={isPlaying} />
          ) : (
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-lg bg-muted animate-pulse" />
              <div className="space-y-2">
                <div className="h-3 w-32 bg-muted rounded animate-pulse" />
                <div className="h-3 w-20 bg-muted rounded animate-pulse" />
              </div>
            </div>
          )}
        </div>

        <Button
          size="icon"
          className="h-12 w-12 rounded-full"
          onClick={toggle}
          disabled={isError}
          aria-label={isPlaying ? 'Pausar' : 'Tocar rádio'}
        >
          {isLoading ? <Loader2 className="animate-spin" /> : isPlaying ? <Pause /> : <Play />}
        </Button>

        <VolumeControl
          volume={volume}
          isMuted={isMuted}
          onVolumeChange={setVolume}
          onToggleMute={toggleMute}
        />

        {isError && (
          <span className="hidden sm:block text-xs text-destructive">Falha na conexão</span>
        )}
      </div>
    </div>
  );
}
