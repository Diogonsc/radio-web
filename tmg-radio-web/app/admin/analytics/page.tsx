'use client';

/**
 * Analytics honesto (FE-05/ST-08): a API só expõe ouvintes AGORA
 * (now-playing). Histórico/picos/dispositivos não existem — "em breve",
 * sem números fictícios apresentados como reais.
 */
import AdminLayout from '@/components/admin/AdminLayout';
import { useNowPlaying } from '@/hooks/useNowPlaying';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function AnalyticsPage() {
  const { nowPlaying, isLoading, isError, retry } = useNowPlaying();

  return (
    <AdminLayout title="Estatísticas de audiência" subtitle="Dados reais disponíveis hoje; histórico em breve.">
      <div className="p-8 space-y-6">
        <div className="grid md:grid-cols-3 gap-4">
          <Card>
            <CardHeader>
              <CardDescription>Ouvintes online agora</CardDescription>
              <CardTitle className="font-display text-3xl">
                {isLoading ? '…' : isError ? '—' : (nowPlaying?.listeners ?? 0).toLocaleString('pt-BR')}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isError ? (
                <Button variant="link" size="sm" className="h-auto p-0" onClick={retry}>
                  Não foi possível carregar — tentar novamente
                </Button>
              ) : (
                <p className="text-xs text-muted-foreground">Atualizado a cada 15s via now-playing da API.</p>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardDescription>Agora tocando</CardDescription>
              <CardTitle className="truncate">
                {isLoading ? 'Carregando…' : isError ? '—' : nowPlaying?.song.title || 'Sem informação'}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground truncate">
                {isError ? 'Now-playing indisponível' : nowPlaying?.song.artist || 'TMG Rádio'}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardDescription>Transmissão</CardDescription>
              <CardTitle>
                {isLoading ? '…' : isError ? 'Sem informação' : nowPlaying?.isLive ? 'Ao vivo' : 'AutoDJ'}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground">
                {nowPlaying?.isLive && nowPlaying.streamerName
                  ? `Apresentando: ${nowPlaying.streamerName}`
                  : 'Status atual da API'}
              </p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Histórico de audiência — em breve</CardTitle>
            <CardDescription>
              Totais por período, picos, horários de maior audiência e dispositivos ainda não
              são coletados pela API. Quando a coleta de snapshots existir, os relatórios
              aparecerão aqui com dados reais — nenhum número é estimado ou simulado nesta tela.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    </AdminLayout>
  );
}
