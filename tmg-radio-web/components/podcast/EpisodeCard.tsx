'use client';

import Image from 'next/image';
import { Pause, Play, Rss } from 'lucide-react';
import { useState } from 'react';
import { Episode } from '@/types';
import { formatDuration, formatDate, formatFileSize, albumArtFallback } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

interface Props {
  episode: Episode;
}

export default function EpisodeCard({ episode }: Props) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [audio, setAudio] = useState<HTMLAudioElement | null>(null);

  const cover = episode.coverImageUrl || albumArtFallback(episode.title, episode.showName);

  const togglePlay = () => {
    if (!audio) {
      const a = new Audio(episode.audioUrl);
      a.onended = () => setIsPlaying(false);
      a.play();
      setAudio(a);
      setIsPlaying(true);
    } else if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      audio.play();
      setIsPlaying(true);
    }
  };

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
            className="absolute inset-0 h-full w-full rounded-none bg-black/50 opacity-0 group-hover:opacity-100"
            aria-label={isPlaying ? 'Pausar' : 'Reproduzir episódio'}
          >
            {isPlaying ? <Pause /> : <Play />}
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
            <Button size="icon" variant="outline" onClick={togglePlay} aria-label={isPlaying ? 'Pausar' : 'Reproduzir'}>
              {isPlaying ? <Pause /> : <Play />}
            </Button>
          </div>

          {episode.description && (
            <p className="text-sm text-muted-foreground mt-2 line-clamp-2">{episode.description}</p>
          )}

          <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
            <span>{formatDate(episode.publishedAt)}</span>
            <span>·</span>
            <span>{formatDuration(episode.durationSeconds)}</span>
            <span>·</span>
            <span>{formatFileSize(episode.fileSizeBytes)}</span>
            <Button asChild size="icon" variant="ghost" className="ml-auto h-7 w-7">
              <a
                href={`/api/podcasts/rss.xml?show=${encodeURIComponent(episode.showName)}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Feed RSS"
              >
                <Rss />
              </a>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
