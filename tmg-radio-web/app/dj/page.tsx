'use client';

import { useEffect, useState } from 'react';
import { Copy, Eye, EyeOff, ExternalLink, Upload } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';
import { StreamCredentials } from '@/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function DJPage() {
  const { user, isLoading, logout } = useAuth();
  const router = useRouter();
  const [creds, setCreds] = useState<StreamCredentials | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [loadingCreds, setLoadingCreds] = useState(false);

  useEffect(() => {
    if (!isLoading && !user) router.push('/admin/login');
  }, [user, isLoading, router]);

  useEffect(() => {
    if (!user) return;
    setLoadingCreds(true);
    api.get(`/api/users/${user.id}/stream-credentials`)
      .then(({ data }) => setCreds(data))
      .catch(() => null)
      .finally(() => setLoadingCreds(false));
  }, [user]);

  if (isLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-10 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Olá, {user.name}!</h1>
          <p className="text-muted-foreground text-sm mt-1">Área do DJ · {user.role}</p>
        </div>
        <Button variant="ghost" onClick={logout}>Sair</Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Configuração do OBS Studio</CardTitle>
          <CardDescription>
            Use estas credenciais para configurar o Stream no OBS: Settings → Stream → Custom
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loadingCreds ? (
            <div className="space-y-3">{[...Array(4)].map((_, i) => <div key={i} className="h-10 rounded-lg bg-muted animate-pulse" />)}</div>
          ) : creds ? (
            <div className="space-y-3">
              {[
                { label: 'Servidor', value: creds.server },
                { label: 'Mount Point / Stream Key', value: creds.mountPoint },
                { label: 'Usuário', value: creds.streamUsername },
                { label: 'Porta', value: String(creds.port) },
              ].map(({ label, value }) => (
                <Card key={label}>
                  <CardContent className="flex items-center gap-3 p-3">
                    <div className="flex-1">
                      <p className="text-xs text-muted-foreground mb-0.5">{label}</p>
                      <p className="text-sm font-mono">{value || '—'}</p>
                    </div>
                    <Button size="icon" variant="ghost" onClick={() => navigator.clipboard.writeText(value || '')} title="Copiar">
                      <Copy />
                    </Button>
                  </CardContent>
                </Card>
              ))}
              <Card>
                <CardContent className="flex items-center gap-3 p-3">
                  <div className="flex-1">
                    <p className="text-xs text-muted-foreground mb-0.5">Senha de Stream</p>
                    <p className="text-sm font-mono">{showPassword ? creds.streamPassword : '••••••••••••••••'}</p>
                  </div>
                  <Button size="icon" variant="ghost" onClick={() => setShowPassword(!showPassword)}>
                    {showPassword ? <EyeOff /> : <Eye />}
                  </Button>
                  <Button size="icon" variant="ghost" onClick={() => navigator.clipboard.writeText(creds.streamPassword || '')}>
                    <Copy />
                  </Button>
                </CardContent>
              </Card>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Credenciais não disponíveis. Contate o administrador.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Links úteis</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          <Button asChild variant="ghost" className="w-full justify-start">
            <Link href="/"><ExternalLink /> Ver site ao vivo</Link>
          </Button>
          <Button asChild variant="ghost" className="w-full justify-start">
            <Link href="/admin/podcasts"><Upload /> Publicar episódio</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
