import type { Metadata } from 'next';
import { EpisodesResponse } from '@/types';
import { API_URL, podcastRssUrl } from '@/lib/config';
import EpisodeCard from '@/components/podcast/EpisodeCard';
import Link from 'next/link';
import { Rss } from 'lucide-react';
import { Button } from '@/components/ui/button';

export const metadata: Metadata = { title: 'Podcasts' };
export const revalidate = 120;

type Result<T> = { data: T; error: boolean };

async function getEpisodes(page = 1, show?: string): Promise<Result<EpisodesResponse>> {
  const empty: EpisodesResponse = { data: [], meta: { total: 0, page: 1, limit: 12, totalPages: 0 } };
  try {
    const params = new URLSearchParams({ page: String(page), limit: '12' });
    if (show) params.set('showName', show);
    const res = await fetch(`${API_URL}/api/podcasts?${params}`);
    if (!res.ok) return { data: empty, error: true };
    return { data: await res.json(), error: false };
  } catch {
    return { data: empty, error: true };
  }
}

async function getShows(): Promise<string[]> {
  try {
    const res = await fetch(`${API_URL}/api/podcasts/shows`);
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

interface Props {
  searchParams: { page?: string; show?: string };
}

export default async function PodcastsPage({ searchParams }: Props) {
  const page = Math.max(1, Number(searchParams.page) || 1);
  const show = searchParams.show;

  const [{ data: { data: episodes, meta }, error }, shows] = await Promise.all([
    getEpisodes(page, show),
    getShows(),
  ]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-10">
      <div className="flex items-start justify-between mb-8 flex-wrap gap-4">
        <div>
          <h1 className="font-display text-4xl font-semibold mb-2">Podcasts</h1>
          <p className="text-muted-foreground">
            {error
              ? 'Não foi possível carregar os episódios agora.'
              : `${meta.total} episódio${meta.total !== 1 ? 's' : ''} disponível${meta.total !== 1 ? 'is' : ''}`}
          </p>
        </div>
        <Button asChild variant="outline">
          <a href={podcastRssUrl(show)} target="_blank" rel="noopener noreferrer">
            <Rss aria-hidden="true" /> Feed RSS
          </a>
        </Button>
      </div>

      {shows.length > 0 && (
        <div className="flex gap-2 flex-wrap mb-8">
          <Button asChild size="sm" variant={!show ? 'default' : 'secondary'}>
            <Link href="/podcasts">Todos</Link>
          </Button>
          {shows.map((s) => (
            <Button key={s} asChild size="sm" variant={show === s ? 'default' : 'secondary'}>
              <Link href={`/podcasts?show=${encodeURIComponent(s)}`}>{s}</Link>
            </Button>
          ))}
        </div>
      )}

      {error ? (
        <div className="text-center py-20" role="alert">
          <p className="text-muted-foreground mb-4">
            Algo deu errado ao buscar os podcasts. Tente novamente em instantes.
          </p>
          <Button asChild variant="outline">
            <Link href={show ? `/podcasts?show=${encodeURIComponent(show)}` : '/podcasts'}>
              Tentar novamente
            </Link>
          </Button>
        </div>
      ) : episodes.length === 0 ? (
        <p className="text-center py-20 text-muted-foreground">Nenhum episódio publicado ainda.</p>
      ) : (
        <div className="space-y-4">
          {episodes.map((ep) => <EpisodeCard key={ep.id} episode={ep} />)}
        </div>
      )}

      {!error && meta.totalPages > 1 && (
        <div className="flex justify-center items-center gap-2 mt-10">
          {page > 1 && (
            <Button asChild variant="outline">
              <Link href={`/podcasts?page=${page - 1}${show ? `&show=${encodeURIComponent(show)}` : ''}`}>← Anterior</Link>
            </Button>
          )}
          <span className="text-sm text-muted-foreground">{page} / {meta.totalPages}</span>
          {page < meta.totalPages && (
            <Button asChild variant="outline">
              <Link href={`/podcasts?page=${page + 1}${show ? `&show=${encodeURIComponent(show)}` : ''}`}>Próxima →</Link>
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
