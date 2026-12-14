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

// ─── Placeholder de imagem ───────────────────────────────────────────────────
export function albumArtFallback(title?: string, artist?: string): string {
  const text = encodeURIComponent(`${artist || 'TMG'}\n${title || 'Rádio'}`);
  return `https://via.placeholder.com/300/12121C/5360F1?text=${text}`;
}

// ─── Classe condicional (shadcn + Tailwind) ──────────────────────────────────
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
