'use client';

import { ScheduleDay } from '@/types';
import { isProgramLive, DAY_SHORT } from '@/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

interface Props {
  schedule: ScheduleDay[];
  todayIndex: number;
}

export default function ScheduleGrid({ schedule, todayIndex }: Props) {
  return (
    <div className="overflow-x-auto">
      <div className="flex gap-1 mb-6 min-w-max">
        {schedule.map(({ dayOfWeek }) => (
          <Button
            key={dayOfWeek}
            size="sm"
            variant={dayOfWeek === todayIndex ? 'default' : 'secondary'}
            onClick={() => document.getElementById(`day-${dayOfWeek}`)?.scrollIntoView({ behavior: 'smooth' })}
          >
            {DAY_SHORT[dayOfWeek]}
          </Button>
        ))}
      </div>

      <div className="space-y-8">
        {schedule.map(({ dayOfWeek, dayName, programs }) => (
          <section key={dayOfWeek} id={`day-${dayOfWeek}`}>
            <div className="flex items-center gap-3 mb-4">
              <h2 className="text-lg font-semibold">{dayName}</h2>
              {dayOfWeek === todayIndex && <Badge>Hoje</Badge>}
            </div>

            {programs.length === 0 ? (
              <p className="text-muted-foreground text-sm py-4">Sem programação cadastrada.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {programs.map((program) => {
                  const live = dayOfWeek === todayIndex && isProgramLive(program.startTime, program.endTime, dayOfWeek);
                  return (
                    <Card key={program.id} className={live ? 'ring-1 ring-primary' : ''}>
                      <CardContent className="relative p-4">
                        {live && <Badge className="absolute top-3 right-3">Ao vivo</Badge>}
                        <div className="flex items-start gap-3">
                          <Avatar>
                            {program.dj?.avatarUrl && <AvatarImage src={program.dj.avatarUrl} alt={program.dj.name} />}
                            <AvatarFallback>{(program.dj?.name || program.title).slice(0, 2).toUpperCase()}</AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <p className="font-semibold truncate">{program.title}</p>
                            {program.dj && <p className="text-xs text-muted-foreground">{program.dj.name}</p>}
                            <p className="text-xs text-muted-foreground mt-1">{program.startTime} – {program.endTime}</p>
                            {program.description && (
                              <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{program.description}</p>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
