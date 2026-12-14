import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

// ─── Formatar duração em segundos → mm:ss ou hh:mm:ss ───────────────────────
export function formatDuration(seconds: number): string {
  if (!seconds || isNaN(seconds)) return '0:00';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${m}:${String(s).padStart(2, '0')}`;
}

// ─── Formatar data pt-BR ─────────────────────────────────────────────────────
export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('pt-BR', {
    day: '2-digit', month: 'short', year: 'numeric',
  });
}

// ─── Formatar tamanho de arquivo ─────────────────────────────────────────────
export function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// ─── Dias da semana ───────────────────────────────────────────────────────────
export const DAY_NAMES = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
export const DAY_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

// ─── Horário atual como string HH:MM ─────────────────────────────────────────
export function currentTimeString(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

// ─── Verifica se um programa está no ar agora ────────────────────────────────
export function isProgramLive(startTime: string, endTime: string, dayOfWeek: number): boolean {
  const now = new Date();
  if (now.getDay() !== dayOfWeek) return false;
  const current = currentTimeString();
  return current >= startTime && current < endTime;
}

// ─── Placeholder de imagem (SVG local, sem serviço externo) ─────────────────
export function albumArtFallback(title?: string, artist?: string): string {
  const escapeXml = (v: string) =>
    v.replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[c] as string));
  const line1 = escapeXml((artist || 'TMG').slice(0, 24));
  const line2 = escapeXml((title || 'Rádio').slice(0, 24));
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300">` +
    `<rect width="300" height="300" fill="#12121C"/>` +
    `<text x="150" y="140" fill="#8B93FF" font-family="sans-serif" font-size="20" text-anchor="middle">${line1}</text>` +
    `<text x="150" y="172" fill="#E5E7EB" font-family="sans-serif" font-size="16" text-anchor="middle">${line2}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

// ─── Classe condicional (shadcn + Tailwind) ──────────────────────────────────
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
