import { AlertTriangle, ChevronRight } from 'lucide-react'
import { useStore } from '../store'
import { Avatar, Bar, Empty, Header, SourceIcon, Stat } from '../components/ui'
import { go } from '../router'
import { ATT_LABEL, ATT_TONE, SOURCE_LABEL, ago, dayKey, fmtTime, fmtWhen, isOverdue, isToday, minsToHrs, qTotals, rupee, waiting, type Source, isBoss } from '../lib'

export default function Dashboard() {
  const { leads, quotes, staff, att, name, settings } = useStore()
  const month = new Date().toISOString().slice(0, 7)
  const inM = (iso: string) => iso.slice(0, 7) === month
  const newToday = leads.filter((l) => isToday(l.createdAt))
  const notReplied = leads.filter((l) => waiting(l))
  const late = leads.filter((l) => isOverdue(l) && !waiting(l))
  const qM = quotes.filter((q) => inM(q.createdAt) && q.status !== 'draft')
  const won = quotes.filter((q) => q.status === 'accepted' && inM(q.order?.at || q.createdAt))
  const sales = staff.filter((s) => s.role === 'sales' && s.active)
  const today = dayKey(new Date())
  const people = staff.filter((s) => !isBoss(s.role) && s.active)

  // reply speed: minutes between a customer message and our next reply (last 7 days)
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
      s, open: mine.filter((l) => ['new', 'talking', 'interested', 'quote_sent'].includes(l.status)).length, waiting: mine.filter((l) => waiting(l)).length, late: mine.filter((l) => isOverdue(l)).length,
      replies: mine.flatMap((l) => l.msgs).filter((m) => m.from === 'us' && isToday(m.at)).length, quotes: qM.filter((q) => q.by === s.id).length,
      won: won.filter((q) => q.by === s.id).length, value: won.filter((q) => q.by === s.id).reduce((a, q) => a + qTotals(q).total, 0), speed: speed(s.id),
      att: att.find((a) => a.staffId === s.id && a.date === today),
    }
  })
  const recent = leads.filter((l) => Date.now() - new Date(l.createdAt).getTime() < 30 * 86400000)
  const bySrc = (Object.keys(SOURCE_LABEL) as Source[]).map((s) => ({ s, n: recent.filter((l) => l.source === s).length, w: recent.filter((l) => l.source === s && l.status === 'won').length })).filter((x) => x.n).sort((a, b) => b.n - a.n)
  const byAd = settings.ads.map((ad) => ({ ad, n: recent.filter((l) => l.ad === ad).length, w: recent.filter((l) => l.ad === ad && l.status === 'won').length })).sort((a, b) => b.n - a.n)
  const max = Math.max(1, ...bySrc.map((x) => x.n), ...byAd.map((x) => x.n))

  return (
    <div>
      <Header title="Dashboard" sub={new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })} />
      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Stat label="New leads today" value={newToday.length} tone="accent" onClick={() => go('leads')} />
        <Stat label="Waiting for reply" value={notReplied.length} tone={notReplied.length ? 'bad' : 'ok'} onClick={() => go('inbox')} />
        <Stat label="Late follow-ups" value={late.length} tone={late.length ? 'bad' : 'ok'} onClick={() => go('leads')} />
        <Stat label="Quotations (month)" value={qM.length} tone="brand" hint={rupee(qM.reduce((a, q) => a + qTotals(q).total, 0))} onClick={() => go('quotes')} />
        <Stat label="Orders won (month)" value={won.length} tone="ok" hint={rupee(won.reduce((a, q) => a + qTotals(q).total, 0))} />
        <Stat label="Staff present today" value={`${att.filter((a) => a.date === today && a.in && a.staffId !== 'm1' && people.some((p) => p.id === a.staffId)).length}/${people.length}`} onClick={() => go('attendance')} />
      </div>

      <section className="card mb-5 overflow-x-auto">
        <div className="flex items-center justify-between border-b border-line px-4 py-3"><h2 className="font-num text-lg font-bold">Sales team</h2><a href="#attendance" className="text-sm font-semibold text-brand">Attendance →</a></div>
        <table className="w-full min-w-[860px]">
          <thead className="bg-sunk/60"><tr><th className="th">Staff</th><th className="th">Today</th><th className="th">Open leads</th><th className="th">Not replied</th><th className="th">Late follow-ups</th><th className="th">Avg. reply time</th><th className="th">Replies today</th><th className="th">Quotations (month)</th><th className="th">Won (month)</th></tr></thead>
          <tbody className="divide-y divide-line">
            {team.map((r) => (
              <tr key={r.s.id}>
                <td className="td"><div className="flex items-center gap-2"><Avatar name={r.s.name} size={28} /><b>{r.s.name}</b></div></td>
                <td className="td">{r.att?.in ? <span className={`rounded-full px-2 py-0.5 text-xs ${ATT_TONE[r.att.status]}`}>{ATT_LABEL[r.att.status]} {fmtTime(r.att.in)}</span> : <span className="text-xs font-semibold text-bad">Not in</span>}</td>
                <td className="td num text-base">{r.open}</td>
                <td className={`td num text-base font-bold ${r.waiting ? 'text-bad' : 'text-ok'}`}>{r.waiting}</td>
                <td className={`td num text-base font-bold ${r.late ? 'text-bad' : 'text-ok'}`}>{r.late}</td>
                <td className={`td font-semibold ${r.speed !== null && r.speed > 60 ? 'text-bad' : ''}`}>{r.speed === null ? '—' : r.speed < 60 ? `${r.speed} min` : minsToHrs(r.speed)}</td>
                <td className="td num text-base">{r.replies}</td>
                <td className="td num text-base">{r.quotes}</td>
                <td className="td"><b className="num text-base">{r.won}</b> <span className="text-xs text-muted">{r.value ? rupee(r.value) : ''}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="card">
          <div className="flex items-center gap-2 border-b border-line px-4 py-3"><AlertTriangle size={18} className="text-bad" /><h2 className="font-num text-lg font-bold">Needs your attention</h2></div>
          <div className="divide-y divide-line">
            {notReplied.map((l) => (
              <button key={l.id} onClick={() => go('inbox-' + l.id)} className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-sunk/50">
                <SourceIcon source={l.source} size={12} /><div className="min-w-0 flex-1"><div className="text-sm font-bold">{l.name}{l.business ? ' · ' + l.business : ''}</div><div className="truncate text-xs text-bad">No reply for {ago(waiting(l)!.at).replace(' ago', '')} · {name(l.assignedTo)} · “{waiting(l)!.text}”</div></div><ChevronRight size={16} className="text-muted" />
              </button>
            ))}
            {late.slice(0, 6).map((l) => (
              <button key={l.id} onClick={() => go('lead-' + l.id)} className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-sunk/50">
                <SourceIcon source={l.source} size={12} /><div className="min-w-0 flex-1"><div className="text-sm font-bold">{l.name}{l.business ? ' · ' + l.business : ''}</div><div className="text-xs text-bad">Follow-up was due {fmtWhen(l.nextAt!)} · {name(l.assignedTo)}</div></div><ChevronRight size={16} className="text-muted" />
              </button>
            ))}
            {!notReplied.length && !late.length && <Empty>Everything is on time.</Empty>}
          </div>
        </section>
        <div className="space-y-5">
          <section className="card p-4">
            <h2 className="mb-3 font-num text-lg font-bold">Leads by WhatsApp ad <span className="text-sm font-normal text-muted">(30 days)</span></h2>
            <div className="space-y-2.5">{byAd.map((x) => <div key={x.ad} className="grid grid-cols-[minmax(0,1fr)_110px_auto] items-center gap-3 text-sm"><span className="truncate">{x.ad.replace(' – WhatsApp', '')}</span><Bar value={x.n} max={max} tone="accent" /><span className="w-20 text-right"><b className="num">{x.n}</b> <span className="text-xs text-muted">· {x.w} won</span></span></div>)}</div>
          </section>
          <section className="card p-4">
            <h2 className="mb-3 font-num text-lg font-bold">All lead sources <span className="text-sm font-normal text-muted">(30 days)</span></h2>
            <div className="space-y-2.5">{bySrc.map((x) => <div key={x.s} className="grid grid-cols-[130px_1fr_auto] items-center gap-3 text-sm"><span className="flex items-center gap-2 truncate"><SourceIcon source={x.s} size={11} />{SOURCE_LABEL[x.s]}</span><Bar value={x.n} max={max} /><span className="w-20 text-right"><b className="num">{x.n}</b> <span className="text-xs text-muted">· {x.w} won</span></span></div>)}</div>
          </section>
        </div>
      </div>
    </div>
  )
}
