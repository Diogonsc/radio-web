export const RADIO_TIMEZONE = 'America/Sao_Paulo';

/** Dia da semana (0=domingo) e horário HH:MM no fuso da rádio, independente do TZ do servidor. */
export function nowInRadioTimezone(date = new Date()): { dayOfWeek: number; time: string } {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: RADIO_TIMEZONE,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value || '';
  const days: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  return {
    dayOfWeek: days[get('weekday')] ?? date.getDay(),
    time: `${get('hour').padStart(2, '0')}:${get('minute').padStart(2, '0')}`,
  };
}
