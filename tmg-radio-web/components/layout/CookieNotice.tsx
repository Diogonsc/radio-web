'use client';

/**
 * Aviso simples e transparente: hoje o site usa apenas armazenamento local
 * essencial (sessão do painel, volume do player e este aviso). Não há
 * cookies de rastreamento/publicidade — por isso não fingimos um
 * consentimento granular que não existe. Ver /privacidade.
 */
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

const KEY = 'tmg_cookie_notice_ack';

export default function CookieNotice() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      setVisible(!localStorage.getItem(KEY));
    } catch {
      setVisible(false);
    }
  }, []);

  if (!visible) return null;

  const dismiss = () => {
    try {
      localStorage.setItem(KEY, '1');
    } catch { /* sem storage: só fecha nesta visita */ }
    setVisible(false);
  };

  return (
    <div
      role="region"
      aria-label="Aviso de cookies e armazenamento local"
      className="fixed bottom-24 left-4 right-4 sm:left-auto sm:max-w-sm z-50 rounded-xl border bg-card p-4 shadow-lg"
    >
      <p className="text-sm text-muted-foreground">
        Usamos apenas armazenamento local essencial (sessão do painel e volume do
        player), sem cookies de rastreamento. Saiba mais na{' '}
        <Link href="/privacidade" className="text-primary underline underline-offset-4">
          Política de Privacidade
        </Link>
        .
      </p>
      <Button size="sm" className="mt-3" onClick={dismiss} aria-label="Entendi o aviso de cookies">
        Entendi
      </Button>
    </div>
  );
}
