'use client';

/**
 * Transmissão com dados reais (FE-07): status vem do now-playing (nunca
 * "online" fixo), senha mascarada com revelar/copiar, sem botões mortos
 * nem valores padrão inventados quando a API não responde.
 */
import { useCallback, useEffect, useState } from 'react';
import { Check, Copy, Eye, EyeOff } from 'lucide-react';
import AdminLayout from '@/components/admin/AdminLayout';
import { useAuth } from '@/hooks/useAuth';
import { useNowPlaying } from '@/hooks/useNowPlaying';
import api from '@/lib/api';
import { StreamCredentials } from '@/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

function Field({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-base truncate">{value}</CardTitle>
      </CardHeader>
    </Card>
  );
}

export default function StreamingPage() {
  const { user } = useAuth();
  const { nowPlaying, isLoading: npLoading, isError: npError, retry: retryNowPlaying } = useNowPlaying();
  const [creds, setCreds] = useState<StreamCredentials | null>(null);
  const [credsLoading, setCredsLoading] = useState(true);
  const [credsError, setCredsError] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [copied, setCopied] = useState(false);

  const loadCreds = useCallback(() => {
    if (!user) return;
    setCredsLoading(true);
    setCredsError(false);
    api
      .get(`/api/users/${user.id}/stream-credentials`)
      .then(({ data }) => setCreds(data))
      .catch(() => {
        setCreds(null);
        setCredsError(true);
      })
      .finally(() => setCredsLoading(false));
  }, [user]);

  useEffect(() => {
    loadCreds();
  }, [loadCreds]);

  const copyPassword = async () => {
    if (!creds?.streamPassword) return;
    try {
      await navigator.clipboard.writeText(creds.streamPassword);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const status = npLoading
    ? 'Carregando status…'
    : npError
      ? 'Status indisponível'
      : nowPlaying?.isLive
        ? `Ao vivo${nowPlaying.streamerName ? ` · ${nowPlaying.streamerName}` : ''}`
        : 'No ar (AutoDJ)';

  return (
    <AdminLayout title="Configurações de transmissão" subtitle="Configure o encoder para transmitir ao vivo. Mantenha essas credenciais em segurança.">
      <div className="p-8 space-y-6">
        <Card>
          <CardContent className="p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="font-display text-xl flex items-center gap-2">
                <span
                  className={`w-2.5 h-2.5 rounded-full ${npError ? 'bg-destructive' : nowPlaying ? 'bg-emerald-400' : 'bg-muted-foreground'}`}
                  aria-hidden="true"
                />
                Status da rádio: {status}
              </p>
              <p className="text-sm text-muted-foreground">
                {npError
                  ? 'Não foi possível consultar o now-playing da API.'
                  : nowPlaying
                    ? `${nowPlaying.listeners.toLocaleString('pt-BR')} ouvinte(s) agora · ${nowPlaying.song.title || 'sem informação de faixa'}`
                    : 'Consultando a API…'}
              </p>
            </div>
            {npError && (
              <Button variant="outline" onClick={retryNowPlaying}>Tentar novamente</Button>
            )}
          </CardContent>
        </Card>

        <div>
          <h2 className="font-display text-xl mb-4">Detalhes da conexão</h2>
          {credsLoading ? (
            <p className="text-sm text-muted-foreground">Carregando credenciais…</p>
          ) : credsError || !creds ? (
            <div className="flex items-center gap-3" role="alert">
              <p className="text-sm text-destructive">
                Credenciais de transmissão indisponíveis para o seu usuário.
              </p>
              <Button variant="outline" size="sm" onClick={loadCreds}>Tentar novamente</Button>
            </div>
          ) : (
            <div className="grid md:grid-cols-3 gap-3">
              <Field label="Servidor / hostname" value={creds.server || '—'} />
              <Field label="Porta" value={creds.port ? String(creds.port) : '—'} />
              <Field label="Mount point" value={creds.mountPoint || '—'} />
              <Field label="Usuário" value={creds.streamUsername || '—'} />
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Senha</CardDescription>
                  <div className="flex items-center gap-2">
                    <CardTitle className="text-base truncate">
                      {showPassword ? creds.streamPassword || '—' : '••••••••'}
                    </CardTitle>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 shrink-0"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Ocultar senha de transmissão' : 'Mostrar senha de transmissão'}
                      aria-pressed={showPassword}
                    >
                      {showPassword ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 shrink-0"
                      onClick={copyPassword}
                      aria-label="Copiar senha de transmissão"
                    >
                      {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
                    </Button>
                  </div>
                </CardHeader>
              </Card>
              <Field label="Estação" value={creds.stationName || '—'} />
            </div>
          )}
        </div>

        <Card>
          <CardHeader><CardTitle>Como conectar</CardTitle></CardHeader>
          <CardContent>
            <ol className="space-y-3 text-sm text-muted-foreground list-decimal pl-5">
              <li>Use um encoder compatível com Icecast (por exemplo, BUTT ou Mixxx).</li>
              <li>Informe servidor, porta e mount point exibidos acima.</li>
              <li>Use o usuário e a senha de transmissão da sua conta.</li>
              <li>Inicie a transmissão no encoder e confira o status nesta página.</li>
            </ol>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
