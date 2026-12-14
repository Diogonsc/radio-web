'use client';

import { useEffect, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { useAuth } from '@/hooks/useAuth';
import api from '@/lib/api';
import { StreamCredentials } from '@/types';
import { Badge } from '@/components/ui/badge';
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
  const [creds, setCreds] = useState<StreamCredentials | null>(null);

  useEffect(() => {
    if (!user) return;
    api.get(`/api/users/${user.id}/stream-credentials`)
      .then(({ data }) => setCreds(data))
      .catch(() => setCreds(null));
  }, [user]);

  return (
    <AdminLayout title="Configurações de transmissão" subtitle="Configure o encoder para transmitir ao vivo. Mantenha essas credenciais em segurança.">
      <div className="p-8 space-y-6">
        <Card>
          <CardContent className="p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="font-display text-xl flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                Status da rádio: online
              </p>
              <p className="text-sm text-muted-foreground">Transmitindo ao vivo no servidor de ingestão.</p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline">Testar conexão</Button>
              <Button variant="destructive">Forçar desconexão</Button>
            </div>
          </CardContent>
        </Card>

        <div>
          <h2 className="font-display text-xl mb-4">Detalhes da conexão</h2>
          <div className="grid md:grid-cols-3 gap-3">
            <Field label="Servidor / hostname" value={creds?.server || 'ingest.tmg.radio'} />
            <Field label="Porta" value={String(creds?.port || 8000)} />
            <Field label="Protocolo" value="Icecast v2" />
            <Field label="Mount point" value={creds?.mountPoint || '/live'} />
            <Field label="Usuário" value={creds?.streamUsername || user?.email || 'source'} />
            <Field label="Senha" value={creds?.streamPassword || '••••••••'} />
          </div>
        </div>

        <Card>
          <CardHeader><CardTitle>Como conectar</CardTitle></CardHeader>
          <CardContent className="grid lg:grid-cols-[1.1fr_0.9fr] gap-8">
            <ol className="space-y-3 text-sm text-muted-foreground list-decimal pl-5">
              <li>Abra o OBS Studio e vá em Configurações → Stream.</li>
              <li>Altere o serviço para Personalizado.</li>
              <li>No servidor, cole o host seguido da porta e do mount point.</li>
              <li>Na chave de stream, cole a senha da fonte.</li>
              <li>Aplique e inicie a transmissão na interface principal.</li>
            </ol>
            <Card className="min-h-[220px] flex items-center justify-center">
              <Badge variant="outline">Prévia do encoder OBS</Badge>
            </Card>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
