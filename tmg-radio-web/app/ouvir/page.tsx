'use client';

import Link from 'next/link';
import { Heart, Loader2, Pause, Play, SkipBack, SkipForward, Volume2 } from 'lucide-react';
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
  const { nowPlaying } = useNowPlaying();
  const { isPlaying, isLoading, toggle, volume, isMuted, setVolume, toggleMute } = usePlayer();

  const song = nowPlaying?.song;
  const elapsed = nowPlaying?.elapsed || 0;
  const duration = nowPlaying?.duration || 0;
  const progress = duration > 0 ? Math.min(100, (elapsed / duration) * 100) : 35;
  const displayVolume = isMuted ? 0 : volume;

  return (
    <div className="min-h-screen relative overflow-hidden bg-background">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,hsla(var(--primary),0.22),transparent_55%)]" />
      <div className="relative z-10 max-w-5xl mx-auto px-6 py-8 min-h-screen flex flex-col">
        <header className="flex items-center justify-between mb-16">
          <Logo />
          <Badge variant="secondary" className="gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse-live" />
            AO VIVO · {nowPlaying?.listeners || 0} ouvintes
          </Badge>
        </header>

        <div className="flex-1 flex items-center justify-center">
          <Card className="w-full max-w-3xl">
            <CardContent className="p-6 sm:p-8 grid sm:grid-cols-[220px_1fr] gap-8 items-center">
              <div className="aspect-square rounded-2xl overflow-hidden bg-gradient-to-br from-primary/40 via-secondary/40 to-background relative">
                {song?.art ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={song.art} alt="" className="absolute inset-0 w-full h-full object-cover" />
                ) : (
                  <div className="absolute inset-0 flex items-end justify-center pb-6">
                    <p className="text-[10px] tracking-[0.35em] text-primary-foreground/80">TMG RÁDIO</p>
                  </div>
                )}
              </div>

              <div>
                <h1 className="font-display text-3xl font-semibold mb-1">{song?.title || 'TMG Rádio ao vivo'}</h1>
                <p className="text-muted-foreground mb-8">{song?.artist || 'AutoDJ'}</p>

                <div className="mb-6">
                  <Progress value={progress} />
                  <div className="flex justify-between text-xs text-muted-foreground mt-2">
                    <span>{formatDuration(elapsed)}</span>
                    <span>-{formatDuration(Math.max(0, duration - elapsed))}</span>
                  </div>
                </div>

                <div className="flex items-center justify-center gap-4 mb-8">
                  <Button variant="ghost" size="icon" disabled aria-label="Anterior"><SkipBack /></Button>
                  <Button size="icon" className="h-16 w-16 rounded-full" onClick={toggle} aria-label={isPlaying ? 'Pausar' : 'Tocar'}>
                    {isLoading ? <Loader2 className="animate-spin" /> : isPlaying ? <Pause /> : <Play />}
                  </Button>
                  <Button variant="ghost" size="icon" disabled aria-label="Próxima"><SkipForward /></Button>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <Button variant="ghost" size="icon" aria-label="Favoritar"><Heart /></Button>
                  <div className="flex items-center gap-3 w-40">
                    <Button variant="ghost" size="icon" onClick={toggleMute} aria-label="Volume"><Volume2 /></Button>
                    <Slider value={[displayVolume]} min={0} max={1} step={0.02} onValueChange={(v) => setVolume(v[0] ?? 0)} />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="text-center mt-12 pb-6">
          <p className="text-[11px] tracking-[0.25em] text-muted-foreground mb-4">COMPARTILHE ESTE STREAM</p>
          <div className="flex justify-center gap-2">
            {['Copiar', 'WhatsApp', 'X'].map((label) => (
              <Button
                key={label}
                variant="outline"
                size="icon"
                className="rounded-full"
                onClick={() => navigator.clipboard?.writeText(window.location.href)}
                title={label}
              >
                {label[0]}
              </Button>
            ))}
          </div>
          <Button asChild variant="link" className="mt-8">
            <Link href="/">Voltar para o site</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
