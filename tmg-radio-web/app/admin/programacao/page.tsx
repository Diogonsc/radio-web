'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import AdminLayout from '@/components/admin/AdminLayout';
import api from '@/lib/api';
import { ScheduleEntry } from '@/types';
import { DAY_SHORT } from '@/lib/utils';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';

export default function ProgramacaoAdminPage() {
  const [schedules, setSchedules] = useState<ScheduleEntry[]>([]);
  const [selected, setSelected] = useState<ScheduleEntry | null>(null);
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const { data } = await api.get('/api/schedule/week');
      setSchedules(Array.isArray(data) ? data : []);
    } catch { setError('Erro ao carregar programação'); }
  };

  useEffect(() => { load(); }, []);

  const remove = async (item: ScheduleEntry) => {
    if (!confirm(`Remover "${item.title}"?`)) return;
    try {
      await api.delete(`/api/schedule/${item.id}`);
      setSelected(null);
      load();
    } catch { setError('Erro ao remover'); }
  };

  const hours = Array.from(new Set([
    '08:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00', '22:00',
    ...schedules.map((s) => `${s.startTime.slice(0, 2)}:00`),
  ])).sort();

  return (
    <AdminLayout title="Calendário de programação" subtitle="Organize a grade semanal da rádio.">
      <div className="p-8 relative">
        {error && <Alert variant="destructive" className="mb-4"><AlertDescription>{error}</AlertDescription></Alert>}

        <Card className="overflow-hidden">
          <div className="grid grid-cols-8 border-b text-xs text-muted-foreground">
            <div className="p-3" />
            {DAY_SHORT.map((d) => <div key={d} className="p-3 text-center">{d}</div>)}
          </div>
          {hours.map((hour) => (
            <div key={hour} className="grid grid-cols-8 border-b min-h-[92px]">
              <div className="p-3 text-xs text-muted-foreground">{hour}</div>
              {DAY_SHORT.map((_, day) => {
                const items = schedules.filter((s) => s.dayOfWeek === day && s.startTime.startsWith(hour.slice(0, 2)));
                return (
                  <div key={`${hour}-${day}`} className="p-2 space-y-1">
                    {items.map((item) => (
                      <Button key={item.id} variant="secondary" className="w-full h-auto flex-col items-start py-2" onClick={() => setSelected(item)}>
                        <span className="truncate w-full text-left">{item.title}</span>
                        <span className="text-[10px] text-muted-foreground">{item.startTime}–{item.endTime}</span>
                      </Button>
                    ))}
                  </div>
                );
              })}
            </div>
          ))}
        </Card>

        <Button asChild size="icon" className="fixed bottom-8 right-8 h-14 w-14 rounded-full shadow-glow">
          <Link href="/admin/programacao/novo"><Plus /></Link>
        </Button>

        <Dialog open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{selected?.title}</DialogTitle>
            </DialogHeader>
            <p className="text-sm text-muted-foreground">{selected?.description || 'Programa da grade semanal.'}</p>
            <div className="grid grid-cols-2 gap-3">
              <Card><CardContent className="p-3"><p className="text-[11px] text-muted-foreground uppercase">Horário</p><p className="text-sm">{selected?.startTime} – {selected?.endTime}</p></CardContent></Card>
              <Card><CardContent className="p-3"><p className="text-[11px] text-muted-foreground uppercase">DJ</p><p className="text-sm">{selected?.dj?.name || 'AutoDJ'}</p></CardContent></Card>
            </div>
            <DialogFooter>
              {selected && <Button variant="outline" onClick={() => remove(selected)}>Excluir</Button>}
              <Button asChild><Link href="/admin/programacao/novo">Editar</Link></Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
}
