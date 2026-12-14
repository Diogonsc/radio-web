'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Check, Link2, Loader2, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { useNowPlaying } from '@/hooks/useNowPlaying';
import { usePlayer } from '@/hooks/usePlayer';
import { formatDuration } from '@/lib/utils';
import Logo from '@/components/brand/Logo';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Slider } from '@/components/ui/slider';

export default function ListenPage() {
  const { nowPlaying, isLoading: npLoading, isError: npError, retry: retryNowPlaying } = useNowPlaying();
  const { state, isPlaying, isLoading, isError, retryCount, toggle, retry, volume, isMuted, setVolume, toggleMute } =
    usePlayer();
  const [copied, setCopied] = useState(false);

  const song = nowPlaying?.song;
  const elapsed = nowPlaying?.elapsed || 0;
  const duration = nowPlaying?.duration || 0;
  // Sem duração conhecida, progresso 0 — nunca um percentual inventado.
  const progress = duration > 0 ? Math.min(100, (elapsed / duration) * 100) : 0;
  const displayVolume = isMuted ? 0 : volume;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden bg-background">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,hsla(var(--primary),0.22),transparent_55%)]" />
      <div className="relative z-10 max-w-5xl mx-auto px-6 py-8 min-h-screen flex flex-col">
        <header className="flex items-center justify-between mb-16">
          <Logo />
          <Badge variant="secondary" className="gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse-live" />
            {nowPlaying
              ? `${nowPlaying.isLive ? 'AO VIVO' : 'NO AR'} · ${nowPlaying.listeners.toLocaleString('pt-BR')} ouvintes`
              : npError
                ? 'Status indisponível'
                : 'Carregando…'}
          </Badge>
        </header>

        <div className="flex-1 flex items-center justify-center">
          <Card className="w-full max-w-3xl">
            <CardContent className="p-6 sm:p-8 grid sm:grid-cols-[220px_1fr] gap-8 items-center">
              <div className="aspect-square rounded-2xl overflow-hidden bg-gradient-to-br from-primary/40 via-secondary/40 to-background relative">
                {song?.art ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={song.art} alt={song.title ? `Capa de ${song.title}` : ''} className="absolute inset-0 w-full h-full object-cover" />
                ) : (
                  <div className="absolute inset-0 flex items-end justify-center pb-6">
                    <p className="text-[10px] tracking-[0.35em] text-primary-foreground/80">TMG RÁDIO</p>
                  </div>
                )}
              </div>

              <div>
                <h1 className="font-display text-3xl font-semibold mb-1">
                  {npLoading ? 'Carregando…' : npError ? 'TMG Rádio ao vivo' : song?.title || 'TMG Rádio ao vivo'}
                </h1>
                <p className="text-muted-foreground mb-2">
                  {npError
                    ? 'Não foi possível carregar as informações da transmissão.'
                    : song?.artist || (nowPlaying?.isLive ? nowPlaying.streamerName || 'Ao vivo' : 'AutoDJ')}
                </p>
                {npError && (
                  <Button variant="link" size="sm" className="h-auto p-0 mb-4" onClick={retryNowPlaying}>
                    Tentar carregar novamente
                  </Button>
                )}

                <div className="mb-6 mt-4">
                  <Progress value={progress} aria-label="Progresso da faixa atual" />
                  <div className="flex justify-between text-xs text-muted-foreground mt-2">
                    <span>{duration > 0 ? formatDuration(elapsed) : '—'}</span>
                    <span>{duration > 0 ? `-${formatDuration(Math.max(0, duration - elapsed))}` : '—'}</span>
                  </div>
                </div>

                <p className="sr-only" role="status" aria-live="polite">
                  {state === 'playing'
                    ? 'Tocando ao vivo'
                    : state === 'reconnecting'
                      ? `Conexão instável, reconectando (tentativa ${retryCount})`
                      : state === 'error'
                        ? 'Não foi possível conectar à rádio'
                        : state === 'loading'
                          ? 'Conectando à rádio'
                          : 'Rádio pausada'}
                </p>
                {state === 'reconnecting' && (
                  <p className="text-center text-sm text-muted-foreground mb-4" aria-hidden="true">
                    Reconectando{retryCount > 0 ? ` (tentativa ${retryCount})` : ''}…
                  </p>
                )}

                <div className="flex items-center justify-center gap-4 mb-8">
                  {isError ? (
                    <Button size="lg" variant="outline" onClick={retry} aria-label="Tentar conectar à rádio novamente">
                      <RotateCcw /> Tentar novamente
                    </Button>
                  ) : (
                    <Button
                      size="icon"
                      className="h-16 w-16 rounded-full"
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
                </div>

                <div className="flex items-center justify-between gap-4">
                  <Button variant="outline" size="sm" onClick={copyLink} aria-label="Copiar link desta transmissão">
                    {copied ? <Check aria-hidden="true" /> : <Link2 aria-hidden="true" />}
                    {copied ? 'Link copiado' : 'Compartilhar'}
                  </Button>
                  <div className="flex items-center gap-3 w-40">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={toggleMute}
                      aria-label={isMuted ? 'Ativar som' : 'Silenciar'}
                    >
                      {isMuted || displayVolume === 0 ? <VolumeX aria-hidden="true" /> : <Volume2 aria-hidden="true" />}
                    </Button>
                    <Slider
                      value={[displayVolume]}
                      min={0}
                      max={1}
                      step={0.02}
                      onValueChange={(v) => setVolume(v[0] ?? 0)}
                      aria-label="Volume"
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="text-center mt-12 pb-6">
          <Button asChild variant="link">
            <Link href="/">Voltar para o site</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
