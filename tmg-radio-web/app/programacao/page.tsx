import type { Metadata } from 'next';
import { ScheduleDay } from '@/types';
import ScheduleGrid from '@/components/schedule/ScheduleGrid';

export const metadata: Metadata = { title: 'Programação' };
export const revalidate = 300;

async function getSchedule(): Promise<ScheduleDay[]> {
  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/api/schedule`,
    );
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

export default async function SchedulePage() {
  const schedule = await getSchedule();
  const todayIndex = new Date().getDay();

  return (
    <div className="max-w-7xl mx-auto px-4 py-10">
      <div className="mb-8">
        <h1 className="font-display text-4xl font-semibold mb-2">Programação</h1>
        <p className="text-muted-foreground">Grade semanal completa dos programas da TMG Rádio.</p>
      </div>

      {schedule.length === 0 ? (
        <p className="text-center py-20 text-muted-foreground">Nenhuma programação cadastrada ainda.</p>
      ) : (
        <ScheduleGrid schedule={schedule} todayIndex={todayIndex} />
      )}
    </div>
  );
}
