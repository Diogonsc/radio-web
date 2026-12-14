import useSWR from 'swr';
import { NowPlayingData } from '@/types';
import { NOWPLAYING_URL } from '@/lib/config';

const fetcher = (url: string): Promise<NowPlayingData> =>
  fetch(url).then((r) => {
    if (!r.ok) throw new Error('Falha ao buscar now playing');
    return r.json();
  });

export function useNowPlaying() {
  const { data, error, isLoading, mutate } = useSWR<NowPlayingData>(
    NOWPLAYING_URL,
    fetcher,
    {
      refreshInterval: 15_000,
      revalidateOnFocus: true,
      dedupingInterval: 10_000,
      // Sem fallbackData fictício: quem consome distingue carregando/erro/vazio.
    },
  );

  return {
    nowPlaying: data,
    isError: !!error,
    isLoading: isLoading && !data,
    retry: () => void mutate(),
  };
}
