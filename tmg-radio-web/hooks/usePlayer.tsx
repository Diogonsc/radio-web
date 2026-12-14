'use client';

/**
 * Player global único (FE-02/FE-03, ST-03/ST-04).
 *
 * - Montado uma vez no layout raiz: navegar entre rotas não desmonta o áudio.
 * - `<audio>` nativo criado sincronamente no gesto de play — sem import
 *   dinâmico nem setTimeout, logo sem a corrida do primeiro play.
 * - Pausa descarta o buffer (remove o src): retomar sempre volta ao "ao vivo".
 * - Erro/stall/ended com intenção de tocar => reconexão automática com
 *   backoff (lib/reconnect.mjs); após MAX_ATTEMPTS, estado de erro com retry manual.
 * - Media Session API (lock screen/fone) quando disponível.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { STREAM_URL, SITE_NAME } from '@/lib/config';
import { reconnectDelayMs, withCacheBust, isStalled } from '@/lib/reconnect.mjs';
import { useNowPlaying } from '@/hooks/useNowPlaying';

export type PlayerState =
  | 'idle'
  | 'loading'
  | 'playing'
  | 'paused'
  | 'reconnecting'
  | 'error';

const MAX_ATTEMPTS = 10;
export const RADIO_PLAY_EVENT = 'tmg:radio-play';

interface PlayerContextType {
  state: PlayerState;
  isPlaying: boolean;
  isLoading: boolean;
  isError: boolean;
  retryCount: number;
  volume: number;
  isMuted: boolean;
  play: () => void;
  pause: () => void;
  toggle: () => void;
  retry: () => void;
  setVolume: (v: number) => void;
  toggleMute: () => void;
}

const PlayerContext = createContext<PlayerContextType | null>(null);

export function PlayerProvider({ children }: { children: ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const intentRef = useRef(false); // usuário quer ouvir (vs. pausou de propósito)
  const attemptRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastProgressRef = useRef(0);
  const volumeRef = useRef(0.8);
  const mutedRef = useRef(false);

  const [state, setState] = useState<PlayerState>('idle');
  const [retryCount, setRetryCount] = useState(0);
  const [volume, setVolumeState] = useState(0.8);
  const [isMuted, setIsMuted] = useState(false);
  const { nowPlaying } = useNowPlaying();

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const startStream = useCallback(() => {
    if (typeof window === 'undefined') return;
    if (!audioRef.current) {
      const audio = new Audio();
      audio.preload = 'none';
      audioRef.current = audio;
      audio.addEventListener('playing', () => {
        attemptRef.current = 0;
        setRetryCount(0);
        lastProgressRef.current = Date.now();
        setState('playing');
      });
      audio.addEventListener('timeupdate', () => {
        lastProgressRef.current = Date.now();
      });
      audio.addEventListener('waiting', () => {
        if (intentRef.current) setState((s) => (s === 'playing' ? 'reconnecting' : s));
      });
      const onFailure = () => {
        if (intentRef.current) scheduleReconnectRef.current();
      };
      audio.addEventListener('error', onFailure);
      audio.addEventListener('ended', onFailure); // live não deveria "terminar"
      audio.addEventListener('stalled', () => {
        lastProgressRef.current = Math.min(lastProgressRef.current || Date.now(), Date.now() - 6000);
      });
    }
    const audio = audioRef.current;
    audio.volume = mutedRef.current ? 0 : volumeRef.current;
    // Src novo com cache-bust a cada (re)conexão: nunca toca buffer atrasado.
    audio.src = withCacheBust(STREAM_URL);
    setState(attemptRef.current > 0 ? 'reconnecting' : 'loading');
    lastProgressRef.current = Date.now();
    audio.load();
    const promise = audio.play();
    if (promise) {
      promise.catch((err: DOMException) => {
        if (!intentRef.current) return; // pausou no meio: AbortError esperado
        if (err?.name === 'NotAllowedError') {
          intentRef.current = false;
          setState('error'); // autoplay bloqueado: exige novo gesto (retry visível)
          return;
        }
        scheduleReconnectRef.current();
      });
    }
  }, []);

  const scheduleReconnect = useCallback(() => {
    if (!intentRef.current) return;
    clearTimer();
    if (attemptRef.current >= MAX_ATTEMPTS) {
      setState('error');
      return;
    }
    const attempt = attemptRef.current;
    attemptRef.current += 1;
    setRetryCount(attemptRef.current);
    setState('reconnecting');
    const jitter = Math.floor(Math.random() * 500);
    timerRef.current = setTimeout(() => {
      if (intentRef.current) startStream();
    }, reconnectDelayMs(attempt, jitter));
  }, [clearTimer, startStream]);

  // Permite aos listeners do <audio> chamarem a versão atual sem recriar o elemento.
  const scheduleReconnectRef = useRef(scheduleReconnect);
  scheduleReconnectRef.current = scheduleReconnect;

  const play = useCallback(() => {
    intentRef.current = true;
    attemptRef.current = 0;
    setRetryCount(0);
    clearTimer();
    // Coordenação com podcast: episódio tocando deve pausar (FE-09).
    window.dispatchEvent(new CustomEvent(RADIO_PLAY_EVENT));
    startStream();
  }, [clearTimer, startStream]);

  const pause = useCallback(() => {
    intentRef.current = false;
    clearTimer();
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute('src'); // descarta buffer: retomar = voltar ao ao vivo
      audio.load();
    }
    setState('paused');
  }, [clearTimer]);

  const toggle = useCallback(() => {
    if (intentRef.current && state !== 'error') pause();
    else play();
  }, [state, pause, play]);

  const retry = useCallback(() => play(), [play]);

  const setVolume = useCallback((v: number) => {
    const clamped = Math.min(1, Math.max(0, v));
    volumeRef.current = clamped;
    mutedRef.current = clamped === 0;
    setVolumeState(clamped);
    setIsMuted(clamped === 0);
    if (audioRef.current) audioRef.current.volume = clamped;
    try {
      localStorage.setItem('tmg_player_volume', String(clamped));
    } catch { /* storage indisponível: volume só na sessão */ }
  }, []);

  const toggleMute = useCallback(() => {
    if (mutedRef.current) {
      mutedRef.current = false;
      setIsMuted(false);
      if (audioRef.current) audioRef.current.volume = volumeRef.current || 0.5;
      if (!volumeRef.current) setVolume(0.5);
    } else {
      mutedRef.current = true;
      setIsMuted(true);
      if (audioRef.current) audioRef.current.volume = 0;
    }
  }, [setVolume]);

  // Volume persistido + reconexão ao voltar a rede + watchdog de stall.
  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem('tmg_player_volume'));
      if (saved > 0 && saved <= 1) {
        volumeRef.current = saved;
        setVolumeState(saved);
      }
    } catch { /* idem */ }

    const onOnline = () => {
      if (intentRef.current) {
        clearTimer();
        startStream();
      }
    };
    window.addEventListener('online', onOnline);

    const watchdog = setInterval(() => {
      if (
        isStalled({
          intentPlaying: intentRef.current,
          lastProgressAt: lastProgressRef.current,
          now: Date.now(),
        }) &&
        audioRef.current &&
        !audioRef.current.paused
      ) {
        scheduleReconnectRef.current();
      }
    }, 4000);

    return () => {
      window.removeEventListener('online', onOnline);
      clearInterval(watchdog);
    };
  }, [clearTimer, startStream]);

  // Media Session: metadados do now-playing + controles do sistema.
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    const song = nowPlaying?.song;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: song?.title || SITE_NAME,
        artist: song?.artist || SITE_NAME,
        album: song?.album || undefined,
        artwork: song?.art ? [{ src: song.art }] : [],
      });
      navigator.mediaSession.playbackState =
        state === 'playing' ? 'playing' : state === 'paused' || state === 'idle' ? 'paused' : 'none';
      navigator.mediaSession.setActionHandler('play', () => play());
      navigator.mediaSession.setActionHandler('pause', () => pause());
      navigator.mediaSession.setActionHandler('stop', () => pause());
    } catch { /* Media Session parcial no navegador: player segue sem ela */ }
  }, [nowPlaying, state, play, pause]);

  // Só desmonta com a raiz do app (navegação interna não passa por aqui).
  useEffect(
    () => () => {
      clearTimer();
      audioRef.current?.pause();
      audioRef.current?.removeAttribute('src');
    },
    [clearTimer],
  );

  return (
    <PlayerContext.Provider
      value={{
        state,
        isPlaying: state === 'playing',
        isLoading: state === 'loading' || state === 'reconnecting',
        isError: state === 'error',
        retryCount,
        volume,
        isMuted,
        play,
        pause,
        toggle,
        retry,
        setVolume,
        toggleMute,
      }}
    >
      {children}
    </PlayerContext.Provider>
  );
}

export function usePlayer(): PlayerContextType {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error('usePlayer deve ser usado dentro de <PlayerProvider>');
  return ctx;
}
