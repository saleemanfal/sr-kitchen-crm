import { Camera, FileSpreadsheet, Footprints, Globe, MessageCircle, UserPlus, Users, X } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import { SOURCE_LABEL, STATUS_LABEL, STATUS_TONE, type Source, type Status } from '../lib'

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto bg-black/45 sm:items-start sm:p-8" onMouseDown={onClose}>
      <div role="dialog" aria-label={title} className={`w-full rounded-t-2xl border border-line bg-card shadow-2xl sm:rounded-xl ${wide ? 'sm:max-w-3xl' : 'sm:max-w-lg'}`} onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-line px-5 py-3">
          <h3 className="font-num text-lg font-bold">{title}</h3>
          <button onClick={onClose} className="grid h-10 w-10 place-items-center rounded-lg text-muted hover:bg-sunk" aria-label="Close"><X size={18} /></button>
        </div>
        <div className="max-h-[80vh] overflow-y-auto p-5 sm:max-h-none">{children}</div>
      </div>
    </div>
  )
}

export function Confirm({ text, yes, onYes, onClose, danger }: { text: string; yes: string; onYes: () => void; onClose: () => void; danger?: boolean }) {
  return (
    <Modal title="Please confirm" onClose={onClose}>
      <p className="text-sm">{text}</p>
      <div className="mt-5 flex justify-end gap-2">
        <button className="btn-light" onClick={onClose}>Cancel</button>
        <button className={danger ? 'btn bg-bad text-white' : 'btn-primary'} onClick={() => { onYes(); onClose() }}>{yes}</button>
      </div>
    </Modal>
  )
}

export function StatusPill({ status }: { status: Status }) {
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold ${STATUS_TONE[status]}`}>{STATUS_LABEL[status]}</span>
}

export function SourceIcon({ source, size = 14 }: { source: Source; size?: number }) {
  const box = (bg: string, icon: ReactNode, fg = '#fff') => <span className="inline-grid shrink-0 place-items-center rounded-full" style={{ width: size + 8, height: size + 8, background: bg, color: fg }} title={SOURCE_LABEL[source]}>{icon}</span>
  switch (source) {
    case 'whatsapp': case 'whatsapp_ad': return box('rgb(var(--wa))', <MessageCircle size={size - 2} />)
    case 'facebook': return box('rgb(var(--fb))', <span style={{ fontSize: size, fontWeight: 800, lineHeight: 1, fontFamily: 'Arial' }}>f</span>)
    case 'instagram': return box('linear-gradient(45deg,#f9a825,#e1306c,#7b2ff7)', <Camera size={size - 2} />)
    case 'excel': return box('#217346', <FileSpreadsheet size={size - 2} />)
    case 'website': return box('rgb(var(--sunk))', <Globe size={size - 2} />, 'rgb(var(--muted))')
    case 'walkin': return box('rgb(var(--sunk))', <Footprints size={size - 2} />, 'rgb(var(--muted))')
    case 'referral': return box('rgb(var(--sunk))', <Users size={size - 2} />, 'rgb(var(--muted))')
    default: return box('rgb(var(--sunk))', <UserPlus size={size - 2} />, 'rgb(var(--muted))')
  }
}
export function SourceTag({ source }: { source: Source }) {
  return <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted"><SourceIcon source={source} size={11} />{SOURCE_LABEL[source]}</span>
}

export function Avatar({ name, size = 32, tone = 'brand' }: { name: string; size?: number; tone?: 'brand' | 'accent' }) {
  return <span className={`grid shrink-0 place-items-center rounded-full font-bold ${tone === 'brand' ? 'bg-brand/15 text-brand' : 'bg-accent/15 text-accent'}`} style={{ width: size, height: size, fontSize: size * 0.42 }}>{name.trim()[0]?.toUpperCase()}</span>
}

export function Logo({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden>
      <rect width="40" height="40" rx="10" fill="rgb(var(--brand))" />
      <text x="20" y="26.5" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="800" fontSize="17" fill="#fff" letterSpacing="-0.5">SR</text>
      <path d="M9 31h22" stroke="rgb(var(--accent))" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  )
}

export function Field({ label, children, className = '', hint }: { label: string; children: ReactNode; className?: string; hint?: string }) {
  return <label className={`block ${className}`}><span className="label">{label}</span>{children}{hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}</label>
}

export function Header({ title, sub, actions }: { title: string; sub?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="font-num text-[28px] font-bold leading-tight tracking-tight sm:text-[32px]">{title}</h1>
        {sub && <p className="mt-1 text-sm text-muted">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

export function Stat({ label, value, hint, tone, onClick }: { label: string; value: ReactNode; hint?: string; tone?: 'bad' | 'ok' | 'accent' | 'brand'; onClick?: () => void }) {
  const c = tone === 'bad' ? 'text-bad' : tone === 'ok' ? 'text-ok' : tone === 'accent' ? 'text-accent' : tone === 'brand' ? 'text-brand' : 'text-ink'
  const Tag = onClick ? 'button' : 'div'
  return (
    <Tag onClick={onClick} className={`card flex flex-col justify-start p-4 text-left ${onClick ? 'transition hover:border-brand' : ''}`}>
      <div className="text-xs font-semibold text-muted">{label}</div>
      <div className={`num mt-1 text-[30px] font-bold leading-none ${c}`}>{value}</div>
      {hint && <div className="mt-1.5 text-xs text-muted">{hint}</div>}
    </Tag>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="px-4 py-8 text-center text-sm text-muted">{children}</div>
}

export function Section({ title, count, tone, children, action }: { title: string; count?: number; tone?: 'bad' | 'brand' | 'accent' | 'violet'; children: ReactNode; action?: ReactNode }) {
  const c = tone === 'bad' ? 'bg-bad text-white' : tone === 'accent' ? 'bg-accent text-white' : tone === 'violet' ? 'bg-violet text-white' : 'bg-brand text-white'
  return (
    <section className="mb-6">
      <div className="mb-2 flex items-center gap-2">
        <h2 className="font-num text-lg font-bold">{title}</h2>
        {count !== undefined && <span className={`num rounded-full px-2 text-sm font-bold ${count ? c : 'bg-sunk text-muted'}`}>{count}</span>}
        <div className="flex-1" />{action}
      </div>
      {children}
    </section>
  )
}

export function toast(msg: string) {
  const el = document.createElement('div')
  el.textContent = msg
  el.setAttribute('role', 'status')
  el.className = 'fixed bottom-5 left-1/2 z-[100] max-w-[90vw] -translate-x-1/2 rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-bg shadow-lg'
  document.body.appendChild(el)
  setTimeout(() => el.remove(), 2800)
}

export function Bar({ value, max, tone = 'brand' }: { value: number; max: number; tone?: 'brand' | 'ok' | 'accent' | 'bad' }) {
  const c = { brand: 'bg-brand', ok: 'bg-ok', accent: 'bg-accent', bad: 'bg-bad' }[tone]
  return <div className="h-2 w-full overflow-hidden rounded-full bg-sunk"><div className={`h-full rounded-full ${c}`} style={{ width: `${max ? Math.min(100, (value / max) * 100) : 0}%` }} /></div>
}
