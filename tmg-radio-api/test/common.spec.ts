import { detectAudioType } from '../src/common/audio-file';
import { encryptSecret, decryptSecret, generateSecurePassword } from '../src/common/crypto';
import { validateEnv } from '../src/common/env';
import { nowInRadioTimezone } from '../src/common/timezone';
import { toAzuraCastDay, toAzuraCastTime } from '../src/sync/sync.service';

describe('detectAudioType (magic bytes)', () => {
  it('reconhece MP3 com ID3', () => {
    expect(detectAudioType(Buffer.from('ID3\x04\x00\x00\x00\x00\x00\x00\x00\x00'))?.kind).toBe('mp3');
  });
  it('reconhece WAV', () => {
    expect(detectAudioType(Buffer.from('RIFF\x24\x00\x00\x00WAVEfmt '))?.kind).toBe('wav');
  });
  it('reconhece M4A (ftyp)', () => {
    expect(detectAudioType(Buffer.from('\x00\x00\x00\x18ftypM4A \x00\x00\x00\x00'))?.kind).toBe('m4a');
  });
  it('rejeita executável disfarçado', () => {
    expect(detectAudioType(Buffer.from('MZ\x90\x00\x03\x00\x00\x00\x04\x00\x00\x00'))).toBeNull();
  });
  it('rejeita script', () => {
    expect(detectAudioType(Buffer.from('#!/bin/sh\nrm -rf /'))).toBeNull();
  });
});

describe('crypto de segredos', () => {
  beforeAll(() => { process.env.JWT_SECRET = 'x'.repeat(40); });
  it('criptografa e descriptografa (AES-GCM)', () => {
    const enc = encryptSecret('senha-do-stream');
    expect(enc.startsWith('enc:v1:')).toBe(true);
    expect(enc).not.toContain('senha-do-stream');
    expect(decryptSecret(enc)).toBe('senha-do-stream');
  });
  it('aceita legado em texto puro na leitura', () => {
    expect(decryptSecret('legado')).toBe('legado');
  });
  it('gera senhas diferentes com CSPRNG', () => {
    expect(generateSecurePassword()).not.toBe(generateSecurePassword());
    expect(generateSecurePassword(20)).toHaveLength(20);
  });
});

describe('validateEnv', () => {
  const base = {
    DATABASE_URL: 'postgresql://u:p@h/db',
    JWT_SECRET: 'a'.repeat(40),
    JWT_REFRESH_SECRET: 'b'.repeat(40),
  };
  it('aceita configuração válida', () => {
    expect(() => validateEnv({ ...base })).not.toThrow();
  });
  it('falha sem segredos', () => {
    expect(() => validateEnv({})).toThrow(/obrigatórias/);
  });
  it('falha com segredo fraco/de exemplo', () => {
    expect(() => validateEnv({ ...base, JWT_SECRET: 'secret' })).toThrow();
  });
  it('falha se os dois segredos forem iguais', () => {
    expect(() => validateEnv({ ...base, JWT_REFRESH_SECRET: base.JWT_SECRET })).toThrow();
  });
  it('em produção exige AzuraCast e chave de criptografia', () => {
    expect(() => validateEnv({ ...base, NODE_ENV: 'production' })).toThrow();
  });
});

describe('fuso America/Sao_Paulo', () => {
  it('converte UTC para horário de São Paulo', () => {
    // 2026-12-14 é segunda-feira; 12:00 UTC = 09:00 em SP (UTC-3)
    const { dayOfWeek, time } = nowInRadioTimezone(new Date('2026-12-14T12:00:00Z'));
    expect(dayOfWeek).toBe(1);
    expect(time).toBe('09:00');
  });
  it('madrugada UTC ainda é noite anterior em SP', () => {
    const { dayOfWeek, time } = nowInRadioTimezone(new Date('2026-12-14T02:00:00Z'));
    expect(dayOfWeek).toBe(0); // domingo 23:00
    expect(time).toBe('23:00');
  });
});

describe('conversões AzuraCast', () => {
  it('dia da semana', () => {
    expect(toAzuraCastDay(0)).toBe(7); // domingo
    expect(toAzuraCastDay(1)).toBe(1); // segunda
    expect(toAzuraCastDay(6)).toBe(6); // sábado
  });
  it('horário HHMM', () => {
    expect(toAzuraCastTime('09:30')).toBe(930);
    expect(toAzuraCastTime('18:00')).toBe(1800);
  });
});
