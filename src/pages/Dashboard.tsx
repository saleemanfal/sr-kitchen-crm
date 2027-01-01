import { useState } from 'react'
import { AlertTriangle, CheckCircle2, ChevronRight, FileText, IndianRupee, MessageCircle, Trophy, UserPlus, Users, Wrench } from 'lucide-react'
import { useStore } from '../store'
import { Avatar, Empty, SourceIcon, Stat } from '../components/ui'
import { go } from '../router'
import { JOB_LABEL, JOB_STATUS, JOB_TONE, SOURCE_LABEL, ago, dayKey, fmtWhen, isBoss, isOverdue, isToday, minsToHrs, qTotals, rupee, waiting, type Source } from '../lib'

const SRC_COLOR: Partial<Record<Source, string>> = { whatsapp_ad: '#16A36A', whatsapp: '#25D366', messenger: '#A334FA', facebook: '#1877F2', instagram: '#E1306C', walkin: '#142C4F', website: '#6D4CD6', referral: '#F59E0B', excel: '#217346' }
const short = (n: number) => (n >= 1e7 ? (n / 1e7).toFixed(1) + 'Cr' : n >= 1e5 ? (n / 1e5).toFixed(1) + 'L' : n >= 1e3 ? Math.round(n / 1e3) + 'k' : String(Math.round(n)))

/** Donut of lead sources (real leads, last 30 days). */
function Donut({ parts }: { parts: { label: string; n: number; color: string }[] }) {
  const total = parts.reduce((a, p) => a + p.n, 0)
  const R = 54, C = 2 * Math.PI * R
  let off = 0
  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row">
      <svg viewBox="0 0 140 140" className="h-40 w-40 shrink-0 -rotate-90" role="img" aria-label="Lead sources chart">
        <circle cx="70" cy="70" r={R} fill="none" stroke="rgb(var(--sunk))" strokeWidth="18" />
        {total > 0 && parts.map((p, i) => {
          const len = (p.n / total) * C
          const el = <circle key={p.label} cx="70" cy="70" r={R} fill="none" stroke={p.color} strokeWidth="18" strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-off} style={{ transition: 'stroke-dasharray .8s ease', animation: `fade .5s ${i * 80}ms both` }} />
          off += len
          return el
        })}
        <text x="70" y="66" textAnchor="middle" transform="rotate(90 70 70)" className="fill-ink text-[22px] font-bold">{total}</text>
        <text x="70" y="84" textAnchor="middle" transform="rotate(90 70 70)" className="fill-muted text-[10px]">leads</text>
      </svg>
      <ul className="w-full space-y-2 text-sm">
        {parts.map((p) => <li key={p.label} className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: p.color }} /><span className="flex-1 truncate">{p.label}</span><b className="num">{p.n}</b><span className="w-10 text-right text-xs text-muted">{total ? Math.round((p.n / total) * 100) : 0}%</span></li>)}
        {!parts.length && <li className="text-muted">No leads in the last 30 days yet.</li>}
      </ul>
    </div>
  )
}

/** Bar chart of orders won (value) per week or month. */
function Bars({ data }: { data: { label: string; value: number; count: number }[] }) {
  const max = Math.max(1, ...data.map((d) => d.value))
  return (
    <div className="flex h-48 items-end gap-2 sm:gap-3">
      {data.map((d, i) => (
        <div key={d.label} className="group flex h-full flex-1 flex-col items-center justify-end gap-1.5">
          <span className="num text-[10px] font-semibold text-muted opacity-0 transition group-hover:opacity-100">{d.value ? '₹' + short(d.value) : ''}</span>
          <div className="relative w-full max-w-[42px] overflow-hidden rounded-t-lg bg-sunk" style={{ height: '100%' }}>
            <div className="absolute inset-x-0 bottom-0 rounded-t-lg bg-gradient-to-t from-brand to-[#2f5d9b]" style={{ height: `${(d.value / max) * 100}%`, transition: 'height .7s cubic-bezier(.2,.8,.2,1)', transitionDelay: `${i * 50}ms` }} />
          </div>
          <span className="text-[10px] text-muted">{d.label}</span>
        </div>
      ))}
    </div>
  )
}

export default function Dashboard() {
  const { leads, quotes, staff, att, jobs, name, me } = useStore()
  const [range, setRange] = useState<'week' | 'month'>('week')
  const month = new Date().toISOString().slice(0, 7)
  const inM = (iso: string) => iso.slice(0, 7) === month
  const newToday = leads.filter((l) => isToday(l.createdAt))
  const notReplied = leads.filter((l) => waiting(l))
  const late = leads.filter((l) => isOverdue(l) && !waiting(l))
  const qM = quotes.filter((q) => inM(q.createdAt) && q.status !== 'draft')
  const accepted = quotes.filter((q) => q.status === 'accepted')
  const won = accepted.filter((q) => inM(q.order?.at || q.createdAt))
  const pending = accepted.filter((q) => q.order).reduce((a, q) => a + Math.max(0, qTotals(q).total - (q.order?.paid || 0)), 0)
  const sales = staff.filter((s) => s.role === 'sales' && s.active)
  const today = dayKey(new Date())
  const people = staff.filter((s) => !isBoss(s.role) && s.role !== 'freelancer' && s.active)
  const present = att.filter((a) => a.date === today && a.in && people.some((p) => p.id === a.staffId)).length
  const openJobs = jobs.filter((j) => ['assigned', 'onway', 'working'].includes(j.status)).sort((a, b) => a.dueAt.localeCompare(b.dueAt))
  const lateJobs = openJobs.filter((j) => new Date(j.dueAt).getTime() < Date.now() - 3600000)
  const hour = new Date().getHours()
  const hello = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  // sales performance: value of orders won per week (last 8) or month (last 6)
  const perf = (() => {
    const out: { label: string; value: number; count: number }[] = []
    if (range === 'week') {
      const start = new Date(); start.setHours(0, 0, 0, 0); start.setDate(start.getDate() - ((start.getDay() + 6) % 7))
      for (let i = 7; i >= 0; i--) {
        const a = new Date(start); a.setDate(a.getDate() - i * 7); const b = new Date(a); b.setDate(b.getDate() + 7)
        const qs = accepted.filter((q) => { const t = new Date(q.order?.at || q.createdAt); return t >= a && t < b })
        out.push({ label: a.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }), value: qs.reduce((s, q) => s + qTotals(q).total, 0), count: qs.length })
      }
    } else {
      for (let i = 5; i >= 0; i--) {
        const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i); const k = d.toISOString().slice(0, 7)
        const qs = accepted.filter((q) => (q.order?.at || q.createdAt).slice(0, 7) === k)
        out.push({ label: d.toLocaleDateString('en-IN', { month: 'short' }), value: qs.reduce((s, q) => s + qTotals(q).total, 0), count: qs.length })
      }
    }
    return out
  })()
  const perfTotal = perf.reduce((a, d) => a + d.value, 0), perfCount = perf.reduce((a, d) => a + d.count, 0)
  const sentInRange = quotes.filter((q) => q.status !== 'draft' && Date.now() - new Date(q.createdAt).getTime() < (range === 'week' ? 56 : 183) * 86400000)
  const convRate = sentInRange.length ? Math.round((sentInRange.filter((q) => q.status === 'accepted').length / sentInRange.length) * 100) : 0

  const recent = leads.filter((l) => Date.now() - new Date(l.createdAt).getTime() < 30 * 86400000)
  const parts = (Object.keys(SOURCE_LABEL) as Source[]).map((s) => ({ label: SOURCE_LABEL[s], n: recent.filter((l) => l.source === s).length, color: SRC_COLOR[s] || '#94a3b8' })).filter((x) => x.n).sort((a, b) => b.n - a.n)

  const speed = (id: string) => {
    const gaps: number[] = []
    leads.filter((l) => l.assignedTo === id).forEach((l) => l.msgs.forEach((m, i) => {
      if (m.from !== 'them' || Date.now() - new Date(m.at).getTime() > 7 * 86400000) return
      const r = l.msgs.slice(i + 1).find((x) => x.from === 'us')
      if (r) gaps.push((new Date(r.at).getTime() - new Date(m.at).getTime()) / 60000)
    }))
    return gaps.length ? Math.round(gaps.reduce((a, b) => a + b, 0) / gaps.length) : null
  }
  const team = sales.map((s) => {
    const mine = leads.filter((l) => l.assignedTo === s.id)
    return {
      s, handled: mine.length, open: mine.filter((l) => ['new', 'talking', 'interested', 'quote_sent'].includes(l.status)).length,
      followups: mine.flatMap((l) => l.activities).filter((a) => a.by === s.id && a.type === 'update' && inM(a.at)).length,
      waiting: mine.filter((l) => waiting(l)).length, late: mine.filter((l) => isOverdue(l)).length,
      quotes: qM.filter((q) => q.by === s.id).length, won: won.filter((q) => q.by === s.id).length, value: won.filter((q) => q.by === s.id).reduce((a, q) => a + qTotals(q).total, 0), speed: speed(s.id),
    }
  })

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-bold tracking-tight sm:text-[28px]">{hello}, {me.name.split(' ')[0]} 👋</h1>
          <p className="mt-1 text-sm text-muted">Here's what's happening at SR Kitchen today · {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        </div>
      </div>

      <div className="rise mb-6 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-6">
        <Stat icon={UserPlus} label="New leads" value={newToday.length} tone="sr" hint="Came in today" onClick={() => go('leads')} />
        <Stat icon={MessageCircle} label="WhatsApp waiting" value={notReplied.length} tone={notReplied.length ? 'bad' : 'ok'} hint={notReplied.length ? 'Customers need a reply' : 'All replied'} onClick={() => go('inbox')} />
        <Stat icon={FileText} label="Quotations sent" value={qM.length} tone="brand" hint={`${rupee(qM.reduce((a, q) => a + qTotals(q).total, 0))} this month`} onClick={() => go('quotes')} />
        <Stat icon={Trophy} label="Orders won" value={won.length} tone="ok" hint={`${rupee(won.reduce((a, q) => a + qTotals(q).total, 0))} this month`} onClick={() => go('quotes')} />
        <Stat icon={IndianRupee} label="Payments pending" value={pending} format={(n) => rupee(n)} tone={pending ? 'accent' : 'ok'} hint="Balance to collect" onClick={() => go('quotes')} />
        <Stat icon={Users} label="Staff present" value={`${present}/${people.length}`} tone="violet" hint="Checked in today" onClick={() => go('attendance')} />
      </div>

      <div className="rise mb-6 grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section className="card p-5">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div><h2 className="font-bold">Sales performance</h2><p className="text-xs text-muted">Value of orders won</p></div>
            <div className="flex rounded-xl bg-sunk p-1 text-xs font-semibold">{(['week', 'month'] as const).map((r) => <button key={r} onClick={() => setRange(r)} className={`rounded-lg px-3 py-1.5 transition ${range === r ? 'bg-card text-ink shadow-soft' : 'text-muted'}`}>{r === 'week' ? 'Weekly' : 'Monthly'}</button>)}</div>
          </div>
          <div className="mb-4 grid grid-cols-3 gap-3">
            <div><div className="text-xs text-muted">Revenue</div><div className="num text-lg font-bold">{rupee(perfTotal)}</div></div>
            <div><div className="text-xs text-muted">Orders won</div><div className="num text-lg font-bold">{perfCount}</div></div>
            <div><div className="text-xs text-muted">Quotes converted</div><div className="num text-lg font-bold">{convRate}%</div></div>
          </div>
          <Bars data={perf} />
        </section>
        <section className="card p-5">
          <h2 className="font-bold">Lead sources</h2><p className="mb-4 text-xs text-muted">Last 30 days</p>
          <Donut parts={parts} />
        </section>
      </div>

      <section className="card rise mb-6 overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-5 py-4"><h2 className="font-bold">Sales team performance</h2><a href="#leads" className="text-sm font-semibold text-brand">All leads →</a></div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px]">
            <thead className="bg-sunk/60"><tr><th className="th pl-5">Staff</th><th className="th">Leads handled</th><th className="th">Open</th><th className="th">Follow-ups (month)</th><th className="th">Not replied</th><th className="th">Avg. reply</th><th className="th">Quotations</th><th className="th">Won</th></tr></thead>
            <tbody className="divide-y divide-line">
              {team.map((r) => (
                <tr key={r.s.id} className="hover:bg-sunk/40">
                  <td className="td pl-5"><div className="flex items-center gap-2.5"><Avatar name={r.s.name} size={32} /><b>{r.s.name}</b></div></td>
                  <td className="td num">{r.handled}</td><td className="td num">{r.open}</td><td className="td num">{r.followups}</td>
                  <td className="td"><span className={`pill ${r.waiting ? 'bg-bad/10 text-bad' : 'bg-ok/10 text-ok'}`}>{r.waiting}</span></td>
                  <td className={`td text-sm ${r.speed !== null && r.speed > 60 ? 'font-semibold text-bad' : ''}`}>{r.speed === null ? '—' : r.speed < 60 ? `${r.speed} min` : minsToHrs(r.speed)}</td>
                  <td className="td num">{r.quotes}</td>
                  <td className="td"><b className="num">{r.won}</b> <span className="text-xs text-muted">{r.value ? rupee(r.value) : ''}</span></td>
                </tr>
              ))}
              {!team.length && <tr><td colSpan={8}><Empty>No sales staff added yet.</Empty></td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <div className="rise grid gap-4 lg:grid-cols-2">
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-5 py-4"><h2 className="flex items-center gap-2 font-bold"><Wrench size={17} className="text-brand" /> Open jobs <span className="pill bg-sunk text-muted">{openJobs.length}</span></h2><a href="#jobs" className="text-sm font-semibold text-brand">All jobs →</a></div>
          <div className="divide-y divide-line">
            {openJobs.slice(0, 6).map((j) => (
              <button key={j.id} onClick={() => go('job-' + j.id)} className="flex w-full items-center gap-3 px-5 py-3 text-left hover:bg-sunk/50">
                <span className="num w-12 shrink-0 text-xs font-semibold text-muted">#{j.no}</span>
                <div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold">{j.name}</div><div className="truncate text-xs text-muted">{JOB_LABEL[j.type]} · {name(j.assignedTo)} · {fmtWhen(j.dueAt)}</div></div>
                <span className={`pill ${JOB_TONE[j.status]}`}>{JOB_STATUS[j.status]}</span>
              </button>
            ))}
            {!openJobs.length && <Empty>No open jobs right now.</Empty>}
          </div>
        </section>
        <section className="card overflow-hidden">
          <div className="flex items-center gap-2 border-b border-line px-5 py-4"><AlertTriangle size={17} className="text-sr" /><h2 className="font-bold">Overdue & waiting</h2></div>
          <div className="divide-y divide-line">
            {notReplied.slice(0, 5).map((l) => (
              <button key={l.id} onClick={() => go('inbox-' + l.id)} className="flex w-full items-center gap-3 px-5 py-3 text-left hover:bg-sunk/50">
                <SourceIcon source={l.source} size={12} /><div className="min-w-0 flex-1"><div className="text-sm font-semibold">{l.name}</div><div className="truncate text-xs text-bad">No reply for {ago(waiting(l)!.at).replace(' ago', '')} · {name(l.assignedTo)}</div></div><span className="pill bg-bad/10 text-bad">Reply</span>
              </button>
            ))}
            {late.slice(0, 5).map((l) => (
              <button key={l.id} onClick={() => go('lead-' + l.id)} className="flex w-full items-center gap-3 px-5 py-3 text-left hover:bg-sunk/50">
                <SourceIcon source={l.source} size={12} /><div className="min-w-0 flex-1"><div className="text-sm font-semibold">{l.name}</div><div className="truncate text-xs text-accent">Follow-up was due {fmtWhen(l.nextAt!)} · {name(l.assignedTo)}</div></div><ChevronRight size={16} className="text-muted" />
              </button>
            ))}
            {lateJobs.slice(0, 4).map((j) => (
              <button key={j.id} onClick={() => go('job-' + j.id)} className="flex w-full items-center gap-3 px-5 py-3 text-left hover:bg-sunk/50">
                <Wrench size={16} className="text-accent" /><div className="min-w-0 flex-1"><div className="text-sm font-semibold">Job #{j.no} · {j.name}</div><div className="truncate text-xs text-accent">Delayed · was due {fmtWhen(j.dueAt)} · {name(j.assignedTo)}</div></div><ChevronRight size={16} className="text-muted" />
              </button>
            ))}
            {!notReplied.length && !late.length && !lateJobs.length && <div className="flex flex-col items-center gap-2 px-4 py-10 text-sm text-muted"><CheckCircle2 className="text-ok" /> Everything is on time.</div>}
          </div>
        </section>
      </div>
    </div>
  )
}
