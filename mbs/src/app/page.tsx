import Link from 'next/link'

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-surface">
      {/* Nav */}
      <nav className="border-b border-[var(--border)] bg-surface-2 px-10 flex items-center h-14 sticky top-0 z-50">
        <div className="flex items-center gap-2.5 flex-shrink-0">
          <div className="w-7 h-7 bg-gold rounded-md flex items-center justify-center">
            <svg viewBox="0 0 14 14" fill="none" className="w-3.5 h-3.5">
              <rect x="1" y="1" width="5" height="5" rx="1" fill="white" opacity="0.9"/>
              <rect x="8" y="1" width="5" height="5" rx="1" fill="white" opacity="0.6"/>
              <rect x="1" y="8" width="5" height="5" rx="1" fill="white" opacity="0.6"/>
              <rect x="8" y="8" width="5" height="5" rx="1" fill="white" opacity="0.9"/>
            </svg>
          </div>
          <span className="font-serif text-lg text-ink">
            My Business<span className="text-gold">Suite</span>
          </span>
        </div>
        <div className="flex items-center gap-2 ml-auto">
          <Link href="/login" className="px-4 py-2 text-sm text-ink-2 border border-[var(--border-strong)] rounded-md hover:bg-surface-3 transition-colors">
            Sign In
          </Link>
          <Link href="/register" className="px-4 py-2 text-sm font-medium text-white bg-gold rounded-md hover:opacity-90 transition-opacity">
            Start Free →
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-5xl mx-auto px-10 pt-20 pb-16 flex items-center gap-12">
        <div className="flex-1">
          <p className="text-xs tracking-[0.14em] uppercase text-gold mb-4 flex items-center gap-2">
            <span className="w-5 h-px bg-gold inline-block" />
            Built for Nigerian SMEs
          </p>
          <h1 className="font-serif text-5xl font-light leading-tight text-ink mb-5">
            Run your business<br />
            with <em className="text-gold">one suite.</em>
          </h1>
          <p className="text-[15px] text-ink-2 leading-relaxed mb-7 max-w-md">
            Invoicing, payroll, compliance, CRM, inventory, and investor readiness —
            all connected. The most complete business operations platform for Nigerian entrepreneurs.
          </p>
          <div className="flex gap-3">
            <Link href="/register" className="px-7 py-3 text-sm font-medium text-white bg-gold rounded-lg hover:opacity-90 transition-opacity">
              Start for Free →
            </Link>
            <Link href="#features" className="px-7 py-3 text-sm text-ink-2 border border-[var(--border-strong)] rounded-lg hover:bg-surface-2 transition-colors">
              See Features
            </Link>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="max-w-5xl mx-auto px-10 pb-20">
        <div className="grid grid-cols-3 gap-4">
          {[
            { icon: '📋', title: 'Invoicing & Payments', desc: 'Create invoices with 7.5% VAT, collect via Paystack — card, USSD, bank transfer.' },
            { icon: '✅', title: 'CAC & Tax Compliance', desc: 'Step-by-step CAC registration, VAT, PAYE, CIT filing with deadline alerts.' },
            { icon: '💼', title: 'HR & Payroll', desc: 'Staff records, PAYE auto-calculated, bulk salary to 5,000 accounts via Flutterwave.' },
            { icon: '👥', title: 'CRM & Pipeline', desc: 'Track leads from contact to closed deal. Kanban pipeline with win-rate analytics.' },
            { icon: '🏦', title: 'Loans & Investor Readiness', desc: 'Matched to BOI, NIRSAL, GTBank SME loans. Investor score 0–100 with action plan.' },
            { icon: '✦', title: 'AI Branding Suite', desc: 'Generate logo, brand kit, business card, and letterhead in minutes using Claude AI.' },
          ].map((f) => (
            <div key={f.title} className="bg-surface-2 border border-[var(--border)] rounded-xl p-5 hover:border-[var(--border-strong)] transition-colors">
              <div className="text-2xl mb-3">{f.icon}</div>
              <h3 className="font-serif text-lg font-light text-ink mb-1.5">{f.title}</h3>
              <p className="text-xs text-ink-3 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-ink text-white/40 py-8 px-10">
        <div className="max-w-5xl mx-auto flex justify-between items-center text-xs">
          <span className="font-serif text-white/70">My Business<span className="text-gold">Suite</span></span>
          <span>© 2026 My BusinessSuite Ltd · RC 1204876 · Lagos, Nigeria · Made in Nigeria 🇳🇬</span>
          <div className="flex gap-5">
            <Link href="/privacy" className="hover:text-white/70 transition-colors">Privacy</Link>
            <Link href="/terms" className="hover:text-white/70 transition-colors">Terms</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
