import type { Metadata } from 'next';
import { EpisodesResponse } from '@/types';
import EpisodeCard from '@/components/podcast/EpisodeCard';
import Link from 'next/link';
import { Rss } from 'lucide-react';
import { Button } from '@/components/ui/button';

export const metadata: Metadata = { title: 'Podcasts' };
export const revalidate = 120;

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

async function getEpisodes(page = 1, show?: string): Promise<EpisodesResponse> {
  try {
    const params = new URLSearchParams({ page: String(page), limit: '12' });
    if (show) params.set('showName', show);
    const res = await fetch(`${API}/api/podcasts?${params}`);
    if (!res.ok) return { data: [], meta: { total: 0, page: 1, limit: 12, totalPages: 0 } };
    return res.json();
  } catch {
    return { data: [], meta: { total: 0, page: 1, limit: 12, totalPages: 0 } };
  }
}

async function getShows(): Promise<string[]> {
  try {
    const res = await fetch(`${API}/api/podcasts/shows`);
    if (!res.ok) return [];
    return res.json();
  } catch { return []; }
}

interface Props {
  searchParams: { page?: string; show?: string };
}

export default async function PodcastsPage({ searchParams }: Props) {
  const page = Number(searchParams.page) || 1;
  const show = searchParams.show;

  const [{ data: episodes, meta }, shows] = await Promise.all([
    getEpisodes(page, show),
    getShows(),
  ]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-10">
      <div className="flex items-start justify-between mb-8 flex-wrap gap-4">
        <div>
          <h1 className="font-display text-4xl font-semibold mb-2">Podcasts</h1>
          <p className="text-muted-foreground">
            {meta.total} episódio{meta.total !== 1 ? 's' : ''} disponível{meta.total !== 1 ? 'is' : ''}
          </p>
        </div>
        <Button asChild variant="outline">
          <a href="/api/podcasts/rss.xml" target="_blank" rel="noopener noreferrer">
            <Rss /> Feed RSS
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

      {episodes.length === 0 ? (
        <p className="text-center py-20 text-muted-foreground">Nenhum episódio publicado ainda.</p>
      ) : (
        <div className="space-y-4">
          {episodes.map((ep) => <EpisodeCard key={ep.id} episode={ep} />)}
        </div>
      )}

      {meta.totalPages > 1 && (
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
