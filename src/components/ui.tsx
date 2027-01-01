import { Camera, FileSpreadsheet, Footprints, Globe, MessageCircle, UserPlus, Users, X } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { SOURCE_LABEL, STATUS_LABEL, STATUS_TONE, type Source, type Status } from '../lib'

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  return createPortal(
    <div className="fixed inset-0 z-50 flex animate-fade items-end justify-center overflow-y-auto bg-navy/50 backdrop-blur-[2px] sm:items-start sm:p-8" onMouseDown={onClose}>
      <div role="dialog" aria-label={title} className={`w-full animate-sheet rounded-t-3xl border border-line bg-card shadow-pop sm:animate-pop sm:rounded-2xl ${wide ? 'sm:max-w-3xl' : 'sm:max-w-lg'}`} onMouseDown={(e) => e.stopPropagation()}>
        <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-line sm:hidden" />
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <h3 className="text-lg font-bold">{title}</h3>
          <button onClick={onClose} className="grid h-10 w-10 place-items-center rounded-lg text-muted hover:bg-sunk" aria-label="Close"><X size={18} /></button>
        </div>
        <div className="max-h-[80vh] overflow-y-auto p-5 sm:max-h-none">{children}</div>
      </div>
    </div>,
    document.body,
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
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_TONE[status]}`}>{STATUS_LABEL[status]}</span>
}

export function SourceIcon({ source, size = 14 }: { source: Source; size?: number }) {
  const box = (bg: string, icon: ReactNode, fg = '#fff') => <span className="inline-grid shrink-0 place-items-center rounded-full" style={{ width: size + 8, height: size + 8, background: bg, color: fg }} title={SOURCE_LABEL[source]}>{icon}</span>
  switch (source) {
    case 'whatsapp': case 'whatsapp_ad': return box('rgb(var(--wa))', <MessageCircle size={size - 2} />)
    case 'messenger': return box('linear-gradient(45deg,#0695ff,#a334fa,#ff6968)', <MessageCircle size={size - 2} />)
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
  const n = name.trim().split(/\s+/); const ini = ((n[0]?.[0] || '') + (n[1]?.[0] || '')).toUpperCase()
  return <span className={`grid shrink-0 place-items-center rounded-full font-semibold ring-2 ring-white ${tone === 'brand' ? 'bg-gradient-to-br from-brand to-[#2a4f86] text-white' : 'bg-accent/15 text-accent'}`} style={{ width: size, height: size, fontSize: size * 0.38 }}>{ini || '?'}</span>
}

export function Logo({ size = 40 }: { size?: number }) {
  return <img src="./logo-mark.png" width={size} height={size} alt="" aria-hidden className="shrink-0 rounded-lg bg-white object-contain" style={{ width: size, height: size }} />
}

export function Field({ label, children, className = '', hint }: { label: string; children: ReactNode; className?: string; hint?: string }) {
  return <label className={`block ${className}`}><span className="label">{label}</span>{children}{hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}</label>
}

export function Header({ title, sub, actions }: { title: string; sub?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-[24px] font-bold leading-tight tracking-tight text-ink sm:text-[28px]">{title}</h1>
        {sub && <p className="mt-1 text-sm text-muted">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

/** Number that counts up when it first appears. */
export function CountUp({ value, format = (n: number) => n.toLocaleString('en-IN') }: { value: number; format?: (n: number) => string }) {
  const [v, setV] = useState(0)
  const from = useRef(0)
  useEffect(() => {
    const start = performance.now(), a = from.current, dur = 700
    let raf = 0
    const tick = (t: number) => { const k = Math.min(1, (t - start) / dur); const e = 1 - Math.pow(1 - k, 3); setV(a + (value - a) * e); if (k < 1) raf = requestAnimationFrame(tick); else from.current = value }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value])
  return <>{format(Math.round(v))}</>
}

const TONE: Record<string, { text: string; soft: string }> = {
  bad: { text: 'text-bad', soft: 'bg-bad/10 text-bad' }, ok: { text: 'text-ok', soft: 'bg-ok/10 text-ok' }, accent: { text: 'text-accent', soft: 'bg-warn/15 text-accent' },
  brand: { text: 'text-brand', soft: 'bg-brand/10 text-brand' }, sr: { text: 'text-sr', soft: 'bg-sr/10 text-sr' }, violet: { text: 'text-violet', soft: 'bg-violet/10 text-violet' }, none: { text: 'text-ink', soft: 'bg-sunk text-muted' },
}
export function Stat({ label, value, hint, tone, onClick, icon: Icon, format }: { label: string; value: ReactNode; hint?: string; tone?: 'bad' | 'ok' | 'accent' | 'brand' | 'sr' | 'violet'; onClick?: () => void; icon?: typeof X; format?: (n: number) => string }) {
  const t = TONE[tone || 'none']
  const Tag = onClick ? 'button' : 'div'
  return (
    <Tag onClick={onClick} className={`card group relative flex flex-col justify-start overflow-hidden p-4 text-left sm:p-5 ${onClick ? 'transition hover:-translate-y-0.5 hover:shadow-lift' : ''}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="text-[13px] font-medium text-muted">{label}</div>
        {Icon && <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${t.soft}`}><Icon size={18} /></span>}
      </div>
      <div className={`num mt-1 font-bold leading-none tracking-tight ${(typeof value === 'number' && format ? format(value) : String(value)).length > 7 ? 'text-[22px] sm:text-[24px]' : 'text-[28px] sm:text-[32px]'} ${tone === 'bad' || tone === 'accent' ? t.text : 'text-ink'}`}>{typeof value === 'number' ? <CountUp value={value} format={format} /> : value}</div>
      {hint && <div className="mt-2 text-xs text-muted">{hint}</div>}
    </Tag>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="px-4 py-10 text-center text-sm text-muted"><div className="mx-auto mb-2 grid h-10 w-10 place-items-center rounded-full bg-sunk text-lg">✓</div>{children}</div>
}

export function Section({ title, count, tone, children, action }: { title: string; count?: number; tone?: 'bad' | 'brand' | 'accent' | 'violet'; children: ReactNode; action?: ReactNode }) {
  const c = tone === 'bad' ? 'bg-bad text-white' : tone === 'accent' ? 'bg-accent text-white' : tone === 'violet' ? 'bg-violet text-white' : 'bg-brand text-white'
  return (
    <section className="mb-6">
      <div className="mb-2 flex items-center gap-2">
        <h2 className="text-base font-bold">{title}</h2>
        {count !== undefined && <span className={`num min-w-[24px] rounded-full px-2 text-center text-xs font-bold leading-6 ${count ? c : 'bg-sunk text-muted'}`}>{count}</span>}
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
  el.className = 'fixed bottom-20 left-1/2 z-[100] max-w-[90vw] -translate-x-1/2 animate-rise rounded-xl bg-navy px-4 py-3 text-sm font-medium text-white shadow-pop lg:bottom-6'
  document.body.appendChild(el)
  setTimeout(() => el.remove(), 2800)
}

export function Bar({ value, max, tone = 'brand' }: { value: number; max: number; tone?: 'brand' | 'ok' | 'accent' | 'bad' }) {
  const c = { brand: 'bg-brand', ok: 'bg-ok', accent: 'bg-accent', bad: 'bg-bad' }[tone]
  return <div className="h-2 w-full overflow-hidden rounded-full bg-sunk"><div className={`h-full rounded-full ${c}`} style={{ width: `${max ? Math.min(100, (value / max) * 100) : 0}%` }} /></div>
}
