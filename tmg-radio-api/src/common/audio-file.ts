import { BadRequestException } from '@nestjs/common';
import * as fs from 'fs';

export interface AudioType { ext: string; mime: string; kind: 'mp3' | 'aac' | 'm4a' | 'wav' | 'ogg' | 'flac'; }

/** Detecta o tipo real do áudio pelos magic bytes (não confia no MIME do cliente). */
export function detectAudioType(head: Buffer): AudioType | null {
  if (head.length < 12) return null;
  const ascii = (from: number, to: number) => head.toString('ascii', from, to);
  if (ascii(0, 3) === 'ID3' || (head[0] === 0xff && (head[1] & 0xe0) === 0xe0 && (head[1] & 0x06) !== 0)) {
    // Frame MPEG audio (MP3) ou ADTS (AAC): ADTS tem layer bits 00.
    if (ascii(0, 3) !== 'ID3' && (head[1] & 0x06) === 0) return { ext: '.aac', mime: 'audio/aac', kind: 'aac' };
    return { ext: '.mp3', mime: 'audio/mpeg', kind: 'mp3' };
  }
  if (ascii(4, 8) === 'ftyp') return { ext: '.m4a', mime: 'audio/mp4', kind: 'm4a' };
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WAVE') return { ext: '.wav', mime: 'audio/wav', kind: 'wav' };
  if (ascii(0, 4) === 'OggS') return { ext: '.ogg', mime: 'audio/ogg', kind: 'ogg' };
  if (ascii(0, 4) === 'fLaC') return { ext: '.flac', mime: 'audio/flac', kind: 'flac' };
  return null;
}

export async function detectAudioFile(filePath: string): Promise<AudioType | null> {
  const handle = await fs.promises.open(filePath, 'r');
  try {
    const head = Buffer.alloc(64);
    const { bytesRead } = await handle.read(head, 0, 64, 0);
    return detectAudioType(head.subarray(0, bytesRead));
  } finally {
    await handle.close();
  }
}

export async function assertAudioFile(filePath: string, allowed: AudioType['kind'][]): Promise<AudioType> {
  const type = await detectAudioFile(filePath);
  if (!type || !allowed.includes(type.kind)) {
    throw new BadRequestException(`Arquivo de áudio inválido ou formato não suportado. Formatos aceitos: ${allowed.join(', ').toUpperCase()}.`);
  }
  return type;
}
