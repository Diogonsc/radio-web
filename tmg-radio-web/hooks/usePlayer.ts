'use client';

import { useState, useEffect, useRef, useCallback } from 'react';

const STREAM_URL =
  process.env.NEXT_PUBLIC_STREAM_URL ||
  'http://localhost:8000/listen/tmg/radio.mp3';

type PlayerState = 'idle' | 'loading' | 'playing' | 'paused' | 'error';

export function usePlayer() {
  const howlRef = useRef<any>(null);
  const [state, setState] = useState<PlayerState>('idle');
  const [volume, setVolumeState] = useState(0.8);
  const [isMuted, setIsMuted] = useState(false);

  // Inicializa Howl só no client
  const initHowl = useCallback(() => {
    if (typeof window === 'undefined') return;

    import('howler').then(({ Howl }) => {
      if (howlRef.current) {
        howlRef.current.unload();
      }

      howlRef.current = new Howl({
        src: [STREAM_URL],
        html5: true,       // obrigatório para streaming
        volume,
        format: ['mp3', 'aac'],
        onload: () => setState('playing'),
        onloaderror: () => setState('error'),
        onplayerror: () => setState('error'),
        onend: () => setState('idle'),
      });
    });
  }, []);

  const play = useCallback(() => {
    if (!howlRef.current) {
      initHowl();
      setState('loading');
      setTimeout(() => {
        howlRef.current?.play();
      }, 300);
      return;
    }
    howlRef.current.play();
    setState('playing');
  }, [initHowl]);

  const pause = useCallback(() => {
    howlRef.current?.pause();
    setState('paused');
  }, []);

  const toggle = useCallback(() => {
    if (state === 'playing') pause();
    else play();
  }, [state, play, pause]);

  const setVolume = useCallback((v: number) => {
    setVolumeState(v);
    setIsMuted(v === 0);
    howlRef.current?.volume(v);
  }, []);

  const toggleMute = useCallback(() => {
    if (isMuted) {
      setVolume(volume || 0.5);
    } else {
      howlRef.current?.volume(0);
      setIsMuted(true);
    }
  }, [isMuted, volume, setVolume]);

  // Cleanup ao desmontar
  useEffect(() => {
    return () => {
      howlRef.current?.unload();
    };
  }, []);

  return {
    state,
    isPlaying: state === 'playing',
    isLoading: state === 'loading',
    isError: state === 'error',
    volume,
    isMuted,
    play,
    pause,
    toggle,
    setVolume,
    toggleMute,
  };
}
