'use client';

import Image from 'next/image';
import { NowPlayingData } from '@/types';
import { albumArtFallback } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';

interface Props {
  data: NowPlayingData;
  isPlaying: boolean;
}

export default function NowPlaying({ data, isPlaying }: Props) {
  const { song, isLive, streamerName, listeners } = data;
  const artSrc = song.art || albumArtFallback(song.title, song.artist);

  return (
    <div className="flex items-center gap-4 min-w-0">
      {/* Capa do álbum */}
      <div className="relative flex-shrink-0 w-14 h-14 rounded-lg overflow-hidden bg-muted">
        <Image
          src={artSrc}
          alt={`${song.title} — ${song.artist}`}
          fill
          className="object-cover"
          onError={(e) => {
            (e.target as HTMLImageElement).src = albumArtFallback();
          }}
          unoptimized
        />
        {/* Equalizador animado quando tocando */}
        {isPlaying && (
          <div className="absolute inset-0 bg-black/40 flex items-end justify-center pb-1.5 gap-[2px]">
            <span className="eq-bar h-3" />
            <span className="eq-bar h-5" />
            <span className="eq-bar h-4" />
            <span className="eq-bar h-2" />
          </div>
        )}
      </div>

      {/* Info */}
      <div className="min-w-0 flex-1">
        {/* Badge ao vivo / AutoDJ */}
        <div className="flex items-center gap-2 mb-1">
          {isLive ? (
            <Badge className="gap-1 uppercase tracking-wider">
              <span className="w-1.5 h-1.5 rounded-full bg-primary-foreground animate-pulse" />
              Ao vivo {streamerName && `· ${streamerName}`}
            </Badge>
          ) : (
            <Badge variant="secondary" className="uppercase tracking-wider">AutoDJ</Badge>
          )}

          {listeners > 0 && (
            <span className="text-[11px] text-muted-foreground flex items-center gap-1">
              <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                <path d="M10 12a4 4 0 100-8 4 4 0 000 8zm-7 7a7 7 0 1114 0H3z" />
              </svg>
              {listeners}
            </span>
          )}
        </div>

        <p className="font-semibold truncate leading-tight">
          {song.title || 'Sem informação'}
        </p>
        <p className="text-sm text-muted-foreground truncate leading-tight">
          {song.artist || 'TMG Rádio'}
        </p>
      </div>
    </div>
  );
}
