'use client';

import { Volume2, VolumeX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';

interface Props {
  volume: number;
  isMuted: boolean;
  onVolumeChange: (v: number) => void;
  onToggleMute: () => void;
}

export default function VolumeControl({ volume, isMuted, onVolumeChange, onToggleMute }: Props) {
  const displayVolume = isMuted ? 0 : volume;

  return (
    <div className="hidden sm:flex items-center gap-2 w-36">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={onToggleMute}
        aria-label={isMuted ? 'Ativar som' : 'Silenciar'}
      >
        {displayVolume === 0 ? <VolumeX /> : <Volume2 />}
      </Button>
      <Slider
        value={[displayVolume]}
        min={0}
        max={1}
        step={0.02}
        onValueChange={(v) => onVolumeChange(v[0] ?? 0)}
        aria-label="Volume"
      />
    </div>
  );
}
