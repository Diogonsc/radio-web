// Lógica pura de reconexão do player (testável com `node --test`, sem framework).

/** Atraso (ms) antes da tentativa `attempt` (0-based): 1s, 2s, 4s, 8s, 15s, teto 30s. */
export function reconnectDelayMs(attempt, jitterMs = 0) {
  const base = Math.min(1000 * 2 ** Math.max(0, attempt), 30000);
  const capped = attempt >= 4 ? Math.min(base, 30000) : base;
  // Sequência alvo: 1/2/4/8/15/30s — a partir da 5ª tentativa usa 15s, depois teto.
  const delay = attempt === 4 ? 15000 : capped;
  return delay + Math.max(0, jitterMs);
}

/** Acrescenta cache-busting preservando query existente (retorno ao "ao vivo"). */
export function withCacheBust(url, now = Date.now()) {
  if (!url) return url;
  const sep = url.includes('?') ? '&' : '?';
  return `${url}${sep}_t=${now}`;
}

/** true se o stream está travado: pretendia tocar e não avança há `thresholdMs`. */
export function isStalled({ intentPlaying, lastProgressAt, now, thresholdMs = 12000 }) {
  return Boolean(intentPlaying && lastProgressAt && now - lastProgressAt >= thresholdMs);
}
