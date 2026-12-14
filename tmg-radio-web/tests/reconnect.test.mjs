import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reconnectDelayMs, withCacheBust, isStalled } from '../lib/reconnect.mjs';

test('backoff: 1/2/4/8/15s com teto de 30s', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 20].map((a) => reconnectDelayMs(a)),
    [1000, 2000, 4000, 8000, 15000, 30000, 30000, 30000]);
});

test('backoff aceita jitter positivo e ignora negativo', () => {
  assert.equal(reconnectDelayMs(0, 250), 1250);
  assert.equal(reconnectDelayMs(0, -500), 1000);
});

test('cache-bust preserva query existente', () => {
  assert.equal(withCacheBust('https://x/radio.mp3', 42), 'https://x/radio.mp3?_t=42');
  assert.equal(withCacheBust('https://x/radio.mp3?a=1', 42), 'https://x/radio.mp3?a=1&_t=42');
  assert.equal(withCacheBust('', 42), '');
});

test('stall só quando pretendia tocar e passou do limiar', () => {
  assert.equal(isStalled({ intentPlaying: true, lastProgressAt: 1000, now: 13000 }), true);
  assert.equal(isStalled({ intentPlaying: true, lastProgressAt: 1000, now: 5000 }), false);
  assert.equal(isStalled({ intentPlaying: false, lastProgressAt: 1000, now: 99000 }), false);
  assert.equal(isStalled({ intentPlaying: true, lastProgressAt: 0, now: 99000 }), false);
});
