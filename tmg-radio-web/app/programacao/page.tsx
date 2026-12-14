import type { Metadata } from 'next';
import Link from 'next/link';
import { ScheduleDay } from '@/types';
import { API_URL } from '@/lib/config';
import ScheduleGrid from '@/components/schedule/ScheduleGrid';
import { Button } from '@/components/ui/button';

export const metadata: Metadata = { title: 'Programação' };
export const revalidate = 300;

async function getSchedule(): Promise<{ data: ScheduleDay[]; error: boolean }> {
  try {
    const res = await fetch(`${API_URL}/api/schedule`);
    if (!res.ok) return { data: [], error: true };
    const data = await res.json();
    return { data: Array.isArray(data) ? data : [], error: false };
  } catch {
    return { data: [], error: true };
  }
}

export default async function SchedulePage() {
  const { data: schedule, error } = await getSchedule();
  const todayIndex = new Date().getDay();
  const hasPrograms = schedule.some((day) => day.programs?.length > 0);

  return (
    <div className="max-w-7xl mx-auto px-4 py-10">
      <div className="mb-8">
        <h1 className="font-display text-4xl font-semibold mb-2">Programação</h1>
        <p className="text-muted-foreground">Grade semanal completa dos programas da TMG Rádio.</p>
      </div>

      {error ? (
        <div className="text-center py-20" role="alert">
          <p className="text-muted-foreground mb-4">
            Não foi possível carregar a programação agora. Tente novamente em instantes.
          </p>
          <Button asChild variant="outline">
            <Link href="/programacao">Tentar novamente</Link>
          </Button>
        </div>
      ) : !hasPrograms ? (
        <p className="text-center py-20 text-muted-foreground">Nenhuma programação cadastrada ainda.</p>
      ) : (
        <ScheduleGrid schedule={schedule} todayIndex={todayIndex} />
      )}
    </div>
  );
}
