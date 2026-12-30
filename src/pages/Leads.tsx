import { useMemo, useState } from 'react'
import { MessageCircle, Plus, Search } from 'lucide-react'
import { useStore } from '../store'
import { Empty, Header, SourceIcon, StatusPill, toast } from '../components/ui'
import { LeadForm, useLeadActions } from '../components/LeadBits'
import { go } from '../router'
import { SOURCE_LABEL, STATUS_LABEL, ago, fmtPhone, fmtWhen, isOverdue, isOpen, waiting, type Source, type Status, isBoss } from '../lib'

type F = Status | 'all' | 'late' | 'waiting'

export default function Leads() {
  const { leads, me, staff, name, assign, meId } = useStore()
  const a = useLeadActions()
  const [q, setQ] = useState('')
  const [f, setF] = useState<F>('all')
  const [src, setSrc] = useState<Source | ''>('')
  const [who, setWho] = useState('')
  const [sel, setSel] = useState<string[]>([])
  const [adding, setAdding] = useState(false)
  const mgr = isBoss(me.role)
  const base = leads.filter((l) => mgr || me.role === 'office' || l.assignedTo === me.id)
  const counts = useMemo(() => {
    const c: Record<string, number> = { all: base.length, late: base.filter(isOverdue).length, waiting: base.filter((l) => waiting(l)).length }
    Object.keys(STATUS_LABEL).forEach((s) => (c[s] = base.filter((l) => l.status === s).length))
    return c
  }, [base])
  const list = base
    .filter((l) => (f === 'all' ? true : f === 'late' ? isOverdue(l) : f === 'waiting' ? !!waiting(l) : l.status === f))
    .filter((l) => (!src || l.source === src) && (!who || l.assignedTo === who))
    .filter((l) => { const s = q.trim().toLowerCase(); return !s || [l.name, l.business, l.place, l.interest].some((x) => (x || '').toLowerCase().includes(s)) || l.phone.includes(s) })
    .sort((x, y) => (y.lastContactAt || y.createdAt).localeCompare(x.lastContactAt || x.createdAt))
  const F_LIST: [F, string][] = [['all', 'All'], ['waiting', 'Not replied'], ['late', 'Late follow-up'], ['new', 'New'], ['talking', 'Talking'], ['interested', 'Interested'], ['quote_sent', 'Quotation sent'], ['won', 'Won'], ['lost', 'Lost']]
  const sales = staff.filter((s) => s.role === 'sales' && s.active)
  return (
    <div>
      <Header title={mgr ? 'All leads' : 'My leads'} sub={`${base.length} leads`} actions={<button className="btn-primary" onClick={() => setAdding(true)}><Plus size={16} /> Add lead</button>} />
      <div className="rise mb-5 grid grid-cols-3 gap-2 sm:grid-cols-6 sm:gap-3">
        {([['all', 'Total', 'text-ink'], ['new', 'New', 'text-sr'], ['talking', 'Talking', 'text-[#0369a1]'], ['quote_sent', 'Quotation sent', 'text-violet'], ['won', 'Won', 'text-ok'], ['lost', 'Lost', 'text-bad']] as [F, string, string][]).map(([k, t, c]) => (
          <button key={k} onClick={() => setF(k)} className={`card px-3 py-3 text-left transition hover:shadow-lift ${f === k ? 'ring-2 ring-brand/30' : ''}`}><div className="text-[11px] font-medium text-muted">{t}</div><div className={`num mt-0.5 text-xl font-bold ${c}`}>{counts[k]}</div></button>
        ))}
      </div>
      <div className="scroll-thin -mx-3 mb-3 flex gap-1.5 overflow-x-auto px-3 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">{F_LIST.map(([k, t]) => <button key={k} onClick={() => setF(k)} className={`chip ${f === k ? 'chip-on' : (k === 'late' || k === 'waiting') && counts[k] ? 'text-bad' : ''}`}>{t} <span className="num opacity-70">{counts[k]}</span></button>)}</div>
      <div className="mb-4 grid gap-2 sm:grid-cols-[1fr_auto_auto]">
        <label className="relative"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" /><input className="input pl-9" placeholder="Search name, shop, phone, place, machine" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search leads" /></label>
        <select className="input sm:w-44" value={src} onChange={(e) => setSrc(e.target.value as Source)} aria-label="Source"><option value="">All sources</option>{Object.entries(SOURCE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        {mgr && <select className="input sm:w-40" value={who} onChange={(e) => setWho(e.target.value)} aria-label="Staff"><option value="">All staff</option>{sales.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>}
      </div>
      {mgr && sel.length > 0 && (
        <div className="sticky top-0 z-10 mb-3 flex animate-rise flex-wrap items-center gap-2 rounded-2xl bg-navy p-2.5 text-white shadow-pop">
          <span className="px-2 text-sm font-bold">{sel.length} selected · give to:</span>
          {sales.map((s) => <button key={s.id} className="btn bg-white/10 text-white hover:bg-white/20" onClick={() => { assign(sel, s.id, meId!); toast(`${sel.length} leads given to ${s.name}`); setSel([]) }}>{s.name}</button>)}
          <button className="ml-auto px-2 text-sm underline" onClick={() => setSel([])}>Clear</button>
        </div>
      )}
      <div className="space-y-2.5 md:hidden">
        {list.map((l) => {
          const w = waiting(l)
          return (
            <div key={l.id} className={`card relative overflow-hidden p-3.5 ${isOverdue(l) || w ? 'border-bad/25' : ''}`}>
              {(isOverdue(l) || w) && <span className="absolute inset-y-0 left-0 w-1 bg-bad" />}
              <button className="flex w-full items-start gap-3 text-left" onClick={() => go('lead-' + l.id)}>
                <SourceIcon source={l.source} size={13} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2"><b className="truncate">{l.name}</b><StatusPill status={l.status} /></div>
                  <div className="truncate text-xs text-muted">{fmtPhone(l.phone)}{l.place ? ' · ' + l.place : ''}</div>
                  {l.interest && <div className="mt-1 truncate text-sm">{l.interest}</div>}
                  <div className={`mt-1 text-xs font-semibold ${w || isOverdue(l) ? 'text-bad' : 'text-muted'}`}>{w ? 'Waiting for reply' : l.nextAt && isOpen(l) ? (isOverdue(l) ? 'Late · ' : 'Next: ') + fmtWhen(l.nextAt) : 'Updated ' + ago(l.lastContactAt || l.createdAt)}{mgr ? ' · ' + name(l.assignedTo) : ''}</div>
                </div>
              </button>
              <div className="mt-3 grid grid-cols-2 gap-2"><button className="btn-wa" onClick={() => go('inbox-' + l.id)}><MessageCircle size={15} /> WhatsApp</button><button className="btn-light" onClick={() => a.update(l)}>Update</button></div>
            </div>
          )
        })}
        {!list.length && <div className="card"><Empty>No leads match.</Empty></div>}
      </div>
      <div className="card hidden overflow-x-auto md:block">
        <table className="w-full min-w-[760px]">
          <thead className="border-b border-line bg-sunk/60"><tr>
            {mgr && <th className="th w-8"><input type="checkbox" aria-label="Select all" checked={!!list.length && sel.length === list.length} onChange={(e) => setSel(e.target.checked ? list.map((l) => l.id) : [])} /></th>}
            <th className="th">Lead</th><th className="th">Looking for</th><th className="th">Status</th><th className="th">Next follow-up</th><th className="th">Last update</th>{mgr && <th className="th">Staff</th>}<th className="th" />
          </tr></thead>
          <tbody className="divide-y divide-line">
            {list.map((l) => {
              const w = waiting(l)
              return (
                <tr key={l.id} className={`cursor-pointer hover:bg-sunk/50 ${isOverdue(l) || w ? 'bg-bad/[0.04]' : ''}`} onClick={() => go('lead-' + l.id)}>
                  {mgr && <td className="td" onClick={(e) => e.stopPropagation()}><input type="checkbox" aria-label={`Select ${l.name}`} checked={sel.includes(l.id)} onChange={() => setSel((s) => (s.includes(l.id) ? s.filter((x) => x !== l.id) : [...s, l.id]))} /></td>}
                  <td className="td"><div className="flex items-center gap-2.5"><SourceIcon source={l.source} size={12} /><div><div className="font-bold">{l.name}</div><div className="text-xs text-muted">{l.business ? l.business + ' · ' : ''}{fmtPhone(l.phone)}</div></div></div></td>
                  <td className="td">{l.interest || '—'}</td>
                  <td className="td"><StatusPill status={l.status} /></td>
                  <td className={`td whitespace-nowrap font-semibold ${w || isOverdue(l) ? 'text-bad' : ''}`}>{w ? 'Waiting for reply' : l.nextAt && isOpen(l) ? (isOverdue(l) ? 'Late · ' : '') + fmtWhen(l.nextAt) : '—'}</td>
                  <td className="td text-xs text-muted">{ago(l.lastContactAt || l.createdAt)}</td>
                  {mgr && <td className="td">{name(l.assignedTo)}</td>}
                  <td className="td" onClick={(e) => e.stopPropagation()}><div className="flex justify-end gap-1.5"><button className="btn-wa px-3" onClick={() => go('inbox-' + l.id)} aria-label={`Chat with ${l.name}`}><MessageCircle size={15} /></button><button className="btn-light" onClick={() => a.update(l)}>Update</button></div></td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {!list.length && <Empty>No leads match.</Empty>}
      </div>
      {a.modals}
      {adding && <LeadForm onClose={() => setAdding(false)} />}
    </div>
  )
}
