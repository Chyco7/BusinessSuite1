'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import type { Business } from '@/types'

const navItems = [
  { label: 'Overview',     href: '/dashboard',    section: 'Operations' },
  { label: 'Accounting',   href: '/accounting',   section: 'Operations' },
  { label: 'Invoicing',    href: '/invoices',      section: 'Operations', badge: 'NEW' },
  { label: 'CRM',          href: '/crm',           section: 'Operations' },
  { label: 'HR & Payroll', href: '/payroll',       section: 'Operations' },
  { label: 'Inventory',    href: '/inventory',     section: 'Operations' },
  { label: 'CAC & Reg.',   href: '/compliance/cac',section: 'Compliance' },
  { label: 'Tax & PAYE',   href: '/compliance/paye',section: 'Compliance' },
  { label: 'Documents',    href: '/documents',     section: 'Compliance' },
  { label: 'Bulk Payments',href: '/payments',      section: 'Finance' },
  { label: 'Loans',        href: '/loans',         section: 'Finance' },
  { label: 'AI Branding',  href: '/branding',      section: 'Finance' },
]

const sections = ['Operations', 'Compliance', 'Finance']

export function Sidebar({ business }: { business: Business }) {
  const pathname = usePathname()

  return (
    <aside className="w-[220px] flex-shrink-0 bg-surface-2 border-r border-[var(--border-strong)] flex flex-col overflow-y-auto">
      {/* Logo */}
      <div className="px-5 pt-6 pb-4 border-b border-[var(--border)]">
        <div className="flex items-center gap-2.5 mb-1">
          <div className="w-7 h-7 bg-gold rounded-md flex items-center justify-center flex-shrink-0">
            <svg viewBox="0 0 14 14" fill="none" className="w-3.5 h-3.5">
              <rect x="1" y="1" width="5" height="5" rx="1" fill="white" opacity="0.9"/>
              <rect x="8" y="1" width="5" height="5" rx="1" fill="white" opacity="0.6"/>
              <rect x="1" y="8" width="5" height="5" rx="1" fill="white" opacity="0.6"/>
              <rect x="8" y="8" width="5" height="5" rx="1" fill="white" opacity="0.9"/>
            </svg>
          </div>
          <span className="font-serif text-[17px] text-ink">My Business<span className="text-gold">Suite</span></span>
        </div>
      </div>

      {/* Business card */}
      <div className="mx-3.5 my-3 p-3 bg-surface border border-[var(--border-strong)] rounded-lg">
        <div className="w-8 h-8 bg-gold rounded-full flex items-center justify-center font-serif text-sm text-white mb-2">
          {business.name.slice(0,2).toUpperCase()}
        </div>
        <p className="text-[12px] font-medium text-ink leading-tight">{business.name}</p>
        <p className="text-[10px] text-gold mt-0.5 tracking-wide">
          {business.rc_number ?? 'Business Name'} · {business.plan.toUpperCase()}
        </p>
        {/* Compliance bar */}
        <div className="flex items-center gap-1.5 mt-2">
          <div className="flex-1 h-[3px] bg-surface-3 rounded-full overflow-hidden">
            <div className="h-full bg-gold rounded-full" style={{ width: `${business.compliance_score}%` }} />
          </div>
          <span className="text-[10px] text-gold font-medium">{business.compliance_score}%</span>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-2 pb-4">
        {sections.map(section => (
          <div key={section}>
            <p className="text-[9px] tracking-[0.14em] uppercase text-ink-3 px-2 pt-3 pb-1.5">{section}</p>
            {navItems.filter(i => i.section === section).map(item => {
              const active = pathname === item.href || pathname.startsWith(item.href + '/')
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'flex items-center gap-2 px-2.5 py-2 rounded-md text-[12.5px] mb-0.5 border border-transparent transition-all',
                    active
                      ? 'bg-gold/10 text-gold border-gold/30 font-medium'
                      : 'text-ink-2 hover:bg-surface-3 hover:text-ink'
                  )}
                >
                  <span className={cn('w-1.5 h-1.5 rounded-full flex-shrink-0', active ? 'bg-gold' : 'bg-ink-3/40')} />
                  {item.label}
                  {item.badge && (
                    <span className="ml-auto text-[9px] px-1.5 py-0.5 bg-gold text-white rounded-full">{item.badge}</span>
                  )}
                </Link>
              )
            })}
          </div>
        ))}
      </nav>

      {/* Upgrade CTA */}
      {business.plan === 'free' && (
        <div className="m-4 p-3.5 bg-ink rounded-lg relative overflow-hidden">
          <div className="absolute top-[-15px] right-[-15px] w-12 h-12 bg-gold rounded-full opacity-10" />
          <p className="text-[11px] font-medium text-gold/90 mb-1">Free Plan</p>
          <p className="text-[10px] text-white/40 mb-2.5 leading-relaxed">Upgrade to unlock full suite, payroll & advisor</p>
          <Link href="/billing" className="block text-center text-[10.5px] font-medium bg-gold text-white py-1.5 rounded-md hover:opacity-90 transition-opacity">
            Upgrade to Standard
          </Link>
        </div>
      )}
    </aside>
  )
}
