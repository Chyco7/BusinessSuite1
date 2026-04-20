import { cn } from '@/lib/utils'

interface KpiCardProps {
  label:    string
  value:    string
  delta?:   string
  deltaUp?: boolean
  accent?:  boolean
  className?: string
}

export function KpiCard({ label, value, delta, deltaUp, accent, className }: KpiCardProps) {
  return (
    <div className={cn(
      'bg-surface-2 border rounded-xl p-4 relative overflow-hidden transition-colors hover:border-[var(--border-strong)] cursor-pointer group',
      accent ? 'border-gold/30' : 'border-[var(--border)]',
      className
    )}>
      <div className="absolute top-0 left-0 right-0 h-0.5 bg-gold opacity-0 group-hover:opacity-100 transition-opacity" />
      <p className="text-[10px] tracking-[0.1em] uppercase text-ink-3 mb-2.5">{label}</p>
      <p className={cn('font-serif text-[26px] font-light leading-none mb-1.5', accent ? 'text-gold' : 'text-ink')}>
        {value}
      </p>
      {delta && (
        <p className={cn('text-[11px] flex items-center gap-1', deltaUp ? 'text-green-700' : 'text-red-700')}>
          {deltaUp ? '↑' : '↓'} {delta}
        </p>
      )}
    </div>
  )
}
