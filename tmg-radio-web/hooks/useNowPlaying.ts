import useSWR from 'swr';
import { NowPlayingData } from '@/types';

const NOWPLAYING_URL =
  process.env.NEXT_PUBLIC_NOWPLAYING_URL ||
  'http://localhost:3001/api/nowplaying';

const fetcher = (url: string): Promise<NowPlayingData> =>
  fetch(url).then((r) => {
    if (!r.ok) throw new Error('Falha ao buscar now playing');
    return r.json();
  });

export function useNowPlaying() {
  const { data, error, isLoading } = useSWR<NowPlayingData>(
    NOWPLAYING_URL,
    fetcher,
    {
      refreshInterval: 15_000,
      revalidateOnFocus: true,
      dedupingInterval: 10_000,
      fallbackData: {
        song: { title: 'Carregando...', artist: '', album: '', art: '' },
        elapsed: 0,
        duration: 0,
        isLive: false,
        streamerName: '',
        listeners: 0,
        streamUrl: '',
      },
    },
  );

  return {
    nowPlaying: data,
    isError: !!error,
    isLoading,
  };
}
