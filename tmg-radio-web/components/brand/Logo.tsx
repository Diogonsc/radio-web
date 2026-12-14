import Link from 'next/link';
import { cn } from '@/lib/utils';

export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center justify-center rounded-xl bg-primary text-primary-foreground',
        className || 'w-9 h-9',
      )}
    >
      <svg viewBox="0 0 24 24" className="w-[55%] h-[55%]" fill="currentColor">
        <rect x="3" y="10" width="2.2" height="8" rx="1.1" />
        <rect x="7.2" y="6" width="2.2" height="12" rx="1.1" />
        <rect x="11.4" y="3" width="2.2" height="15" rx="1.1" />
        <rect x="15.6" y="7" width="2.2" height="11" rx="1.1" />
        <rect x="19.8" y="11" width="2.2" height="7" rx="1.1" />
      </svg>
    </span>
  );
}

export default function Logo({
  href = '/',
  subtitle,
  compact = false,
}: {
  href?: string;
  subtitle?: string;
  compact?: boolean;
}) {
  return (
    <Link href={href} className="flex items-center gap-3 min-w-0">
      <LogoMark />
      {!compact && (
        <span className="min-w-0">
          <span className="block font-display font-semibold text-foreground leading-none">
            TMG Rádio
          </span>
          {subtitle && (
            <span className="block mt-1 text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
              {subtitle}
            </span>
          )}
        </span>
      )}
    </Link>
  );
}
