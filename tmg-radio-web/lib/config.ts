// Fonte única de configuração pública (FE-10).
// NEXT_PUBLIC_* são embutidas no build do Next: em Docker, passe como build args.
// Default alinhado ao .env.example (API em 3002; o código antigo divergia p/ 3001).
const trimSlash = (url: string) => url.replace(/\/+$/, '');

export const API_URL = trimSlash(
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3002',
);

export const STREAM_URL =
  process.env.NEXT_PUBLIC_STREAM_URL ||
  'http://localhost:8000/listen/tmg/radio.mp3';

export const NOWPLAYING_URL =
  process.env.NEXT_PUBLIC_NOWPLAYING_URL || `${API_URL}/api/nowplaying`;

export const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME || 'TMG Rádio Web';

/** RSS de podcasts servido pela API (prefixo /api). */
export function podcastRssUrl(show?: string): string {
  const base = `${API_URL}/api/podcasts/rss.xml`;
  return show ? `${base}?show=${encodeURIComponent(show)}` : base;
}

/**
 * Candidatas (em ordem) para o áudio de um episódio publicado.
 *
 * Contrato atual conhecido: a API grava `audioUrl = SITE_URL/podcasts/audio/<arquivo>`
 * e passa a servir o arquivo ela mesma. Como a rota exata está sendo entregue
 * pela frente de backend, consumimos de forma defensiva:
 *  1. `${API}/api/podcasts/audio/<arquivo>`  (rota esperada, prefixo /api)
 *  2. `${API}/podcasts/audio/<arquivo>`      (sem prefixo)
 *  3. `${API}/api/podcasts/<id>/audio`       (por id do episódio)
 *  4. a `audioUrl` original, se absoluta e diferente das anteriores
 * O player tenta a próxima candidata em caso de erro de carregamento.
 */
export function episodeAudioCandidates(episode: {
  id: string;
  audioUrl?: string | null;
}): string[] {
  const candidates: string[] = [];
  const push = (url?: string | null) => {
    if (url && !candidates.includes(url)) candidates.push(url);
  };

  const raw = episode.audioUrl?.trim();
  const filename = raw
    ? decodeURIComponent(raw.split(/[?#]/)[0].split('/').filter(Boolean).pop() || '')
    : '';

  if (filename) {
    push(`${API_URL}/api/podcasts/audio/${encodeURIComponent(filename)}`);
    push(`${API_URL}/podcasts/audio/${encodeURIComponent(filename)}`);
  }
  if (episode.id) push(`${API_URL}/api/podcasts/${encodeURIComponent(episode.id)}/audio`);

  if (raw) {
    if (/^https?:\/\//i.test(raw)) push(raw);
    else push(`${API_URL}/${raw.replace(/^\/+/, '')}`);
  }
  return candidates;
}
