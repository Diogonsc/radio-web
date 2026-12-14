'use client';

/**
 * Player de episódio único e coordenado com a rádio (FE-09):
 * - só um episódio toca por vez (registro global do áudio atual);
 * - tocar episódio pausa a rádio; tocar a rádio pausa o episódio;
 * - cleanup no unmount; erro de áudio tenta as URLs candidatas da API
 *   (lib/config.episodeAudioCandidates) e, esgotadas, mostra retry visível.
 */
import Image from 'next/image';
import { Loader2, Pause, Play, RotateCcw, Rss } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Episode } from '@/types';
import { episodeAudioCandidates, podcastRssUrl } from '@/lib/config';
import { RADIO_PLAY_EVENT, usePlayer } from '@/hooks/usePlayer';
import { formatDuration, formatDate, formatFileSize, albumArtFallback } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

let currentEpisodeAudio: HTMLAudioElement | null = null;

type EpisodeState = 'idle' | 'loading' | 'playing' | 'paused' | 'error';

export default function EpisodeCard({ episode }: { episode: Episode }) {
  const { pause: pauseRadio } = usePlayer();
  const [state, setState] = useState<EpisodeState>('idle');
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const candidateRef = useRef(0);

  const cover = episode.coverImageUrl || albumArtFallback(episode.title, episode.showName);
  const isPlaying = state === 'playing';

  const stop = () => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      if (currentEpisodeAudio === audio) currentEpisodeAudio = null;
    }
    setState((s) => (s === 'playing' || s === 'loading' ? 'paused' : s));
  };

  useEffect(() => {
    const onRadioPlay = () => stop();
    window.addEventListener(RADIO_PLAY_EVENT, onRadioPlay);
    return () => {
      window.removeEventListener(RADIO_PLAY_EVENT, onRadioPlay);
      const audio = audioRef.current;
      if (audio) {
        audio.pause();
        audio.removeAttribute('src');
        if (currentEpisodeAudio === audio) currentEpisodeAudio = null;
        audioRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const start = (candidateIndex: number) => {
    const candidates = episodeAudioCandidates(episode);
    const url = candidates[candidateIndex];
    if (!url) {
      setState('error');
      return;
    }
    candidateRef.current = candidateIndex;
    pauseRadio();
    if (currentEpisodeAudio && currentEpisodeAudio !== audioRef.current) {
      currentEpisodeAudio.pause();
    }
    if (!audioRef.current) {
      const audio = new Audio();
      audio.preload = 'metadata';
      audioRef.current = audio;
      audio.addEventListener('playing', () => setState('playing'));
      audio.addEventListener('waiting', () =>
        setState((s) => (s === 'playing' ? 'loading' : s)),
      );
      audio.addEventListener('pause', () =>
        setState((s) => (s === 'playing' || s === 'loading' ? 'paused' : s)),
      );
      audio.addEventListener('ended', () => setState('idle'));
      audio.addEventListener('error', () => {
        // Tenta a próxima rota candidata antes de declarar erro.
        const next = candidateRef.current + 1;
        if (episodeAudioCandidates(episode)[next]) startRef.current(next);
        else setState('error');
      });
    }
    const audio = audioRef.current;
    currentEpisodeAudio = audio;
    if (audio.src !== url) audio.src = url;
    setState('loading');
    audio.play().catch(() => {
      const next = candidateRef.current + 1;
      if (episodeAudioCandidates(episode)[next]) startRef.current(next);
      else setState('error');
    });
  };
  const startRef = useRef(start);
  startRef.current = start;

  const togglePlay = () => {
    if (isPlaying || state === 'loading') stop();
    else start(candidateRef.current);
  };

  const retry = () => start(0);

  return (
    <Card className="group">
      <CardContent className="flex gap-4 p-4">
        <div className="relative w-20 h-20 rounded-lg overflow-hidden flex-shrink-0 bg-muted">
          <Image
            src={cover}
            alt={episode.title}
            fill
            className="object-cover"
            unoptimized
            onError={(e) => { (e.target as HTMLImageElement).src = albumArtFallback(); }}
          />
          <Button
            size="icon"
            variant="secondary"
            onClick={togglePlay}
            className="absolute inset-0 h-full w-full rounded-none bg-black/50 opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
            aria-label={isPlaying ? `Pausar episódio ${episode.title}` : `Reproduzir episódio ${episode.title}`}
            aria-pressed={isPlaying}
          >
            {state === 'loading' ? (
              <Loader2 className="animate-spin" aria-hidden="true" />
            ) : isPlaying ? (
              <Pause aria-hidden="true" />
            ) : (
              <Play aria-hidden="true" />
            )}
          </Button>
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <Badge variant="secondary">{episode.showName}</Badge>
              {(episode.season || episode.episodeNumber) && (
                <span className="text-xs text-muted-foreground ml-2">
                  {episode.season && `T${episode.season}`}
                  {episode.episodeNumber && `E${episode.episodeNumber}`}
                </span>
              )}
              <h3 className="font-semibold mt-0.5 line-clamp-2 leading-snug">{episode.title}</h3>
              {episode.dj && <p className="text-xs text-muted-foreground mt-0.5">{episode.dj.name}</p>}
            </div>
            {state === 'error' ? (
              <Button size="sm" variant="outline" onClick={retry} aria-label={`Tentar reproduzir ${episode.title} novamente`}>
                <RotateCcw aria-hidden="true" /> Tentar novamente
              </Button>
            ) : (
              <Button
                size="icon"
                variant="outline"
                onClick={togglePlay}
                aria-label={isPlaying ? `Pausar episódio ${episode.title}` : `Reproduzir episódio ${episode.title}`}
                aria-pressed={isPlaying}
              >
                {state === 'loading' ? (
                  <Loader2 className="animate-spin" aria-hidden="true" />
                ) : isPlaying ? (
                  <Pause aria-hidden="true" />
                ) : (
                  <Play aria-hidden="true" />
                )}
              </Button>
            )}
          </div>

          {episode.description && (
            <p className="text-sm text-muted-foreground mt-2 line-clamp-2">{episode.description}</p>
          )}
          {state === 'error' && (
            <p className="text-sm text-destructive mt-2" role="alert">
              Não foi possível carregar o áudio deste episódio.
            </p>
          )}

          <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
            <span>{formatDate(episode.publishedAt)}</span>
            <span aria-hidden="true">·</span>
            <span>{formatDuration(episode.durationSeconds)}</span>
            <span aria-hidden="true">·</span>
            <span>{formatFileSize(episode.fileSizeBytes)}</span>
            <Button asChild size="icon" variant="ghost" className="ml-auto h-7 w-7">
              <a
                href={podcastRssUrl(episode.showName)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Feed RSS de ${episode.showName}`}
              >
                <Rss aria-hidden="true" />
              </a>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
