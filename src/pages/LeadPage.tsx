import { useState } from 'react'
import { AlarmClock, ArrowLeft, ArrowRightLeft, Check, ClipboardCheck, FileText, MessageCircle, NotebookPen, Pencil, Phone, Sparkles, Store, Trophy, UserRound, PhoneOff , Wrench } from 'lucide-react'
import { useStore } from '../store'
import { Avatar, Modal, SourceTag, StatusPill, toast } from '../components/ui'
import { LeadForm, useLeadActions } from '../components/LeadBits'
import QuoteView from '../components/QuoteView'
import { go } from '../router'
import { CHANNEL_LABEL, FLOW, Q_LABEL, Q_TONE, STATUS_LABEL, fmtDateY, fmtPhone, fmtWhen, isOverdue, isOpen, qTotals, rupee, telLink, type Activity, type Quote, isBoss } from '../lib'

export default function LeadPage({ id }: { id: string }) {
  const { leads, quotes, name, me, meId, staff, addNote, assign } = useStore()
  const a = useLeadActions()
  const l = leads.find((x) => x.id === id)
  const [note, setNote] = useState('')
  const [editing, setEditing] = useState(false)
  const [moving, setMoving] = useState(false)
  const [view, setView] = useState<Quote | null>(null)
  if (!l) return <div className="card p-8 text-center">Lead not found. <a className="font-bold text-brand" href="#leads">Back</a></div>
  const step = FLOW.indexOf(l.status)
  const lq = quotes.filter((q) => q.leadId === l.id)
  return (
    <div className="mx-auto max-w-5xl">
      <button onClick={() => (history.length > 1 ? history.back() : go('leads'))} className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink"><ArrowLeft size={16} /> Back</button>
      <div className="card p-4 sm:p-5">
        <div className="flex flex-wrap items-start gap-4">
          <Avatar name={l.name} size={48} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2"><h1 className="font-num text-2xl font-bold">{l.name}</h1><StatusPill status={l.status} /></div>
            <div className="text-sm"><b>{fmtPhone(l.phone)}</b>{l.business ? ' · ' + l.business : ''}{l.place ? ' · ' + l.place : ''}</div>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">{l.interest && <span>Looking for: <b className="text-ink">{l.interest}</b></span>}<SourceTag source={l.source} /><span className="inline-flex items-center gap-1"><UserRound size={14} /> {name(l.assignedTo)}</span></div>
            {l.ad && <div className="mt-1 text-xs text-muted">Ad: {l.ad}</div>}
          </div>
          <div className="flex gap-2">
            <button className="btn-light px-3" onClick={() => setEditing(true)} aria-label="Edit lead"><Pencil size={16} /></button>
            {isBoss(me.role) && <button className="btn-light" onClick={() => setMoving(true)}><ArrowRightLeft size={16} /> Move</button>}
          </div>
        </div>
        <ol className="mt-5 grid grid-cols-5 gap-1">
          {FLOW.map((s, i) => { const done = l.status !== 'lost' && i <= step; return <li key={s} className="min-w-0"><div className={`h-1.5 rounded-full ${done ? (s === 'won' ? 'bg-ok' : 'bg-brand') : 'bg-sunk'}`} /><div className={`mt-1 truncate text-[11px] font-semibold sm:text-xs ${done ? 'text-ink' : 'text-muted'}`}>{STATUS_LABEL[s]}</div></li> })}
        </ol>
        {l.status === 'lost' && <p className="mt-2 rounded-lg bg-bad/10 px-3 py-2 text-sm text-bad"><b>Lost</b>{l.lostReason ? ' – ' + l.lostReason : ''}</p>}
        {isOpen(l) && (
          <div className={`mt-4 flex items-center gap-3 rounded-xl p-3 ${isOverdue(l) ? 'bg-bad/10 text-bad' : 'bg-violet/10 text-violet'}`}>
            <AlarmClock size={20} /><div className="flex-1"><div className="text-xs font-semibold opacity-80">Next follow-up</div><div className="font-bold">{l.nextAt ? (isOverdue(l) ? 'Late – was due ' : '') + fmtWhen(l.nextAt) : 'Not set'}</div></div>
          </div>
        )}
        <div className="mt-4 flex flex-wrap gap-2">
          <button className="btn-wa" onClick={() => go('inbox-' + l.id)}><MessageCircle size={16} /> {l.channel === 'ig' ? 'Instagram' : l.channel === 'fb' ? 'Messenger' : 'WhatsApp'} chat ({l.msgs.length})</button>
          {l.phone && <a className="btn-light" href={telLink(l.phone)}><Phone size={16} /> Call</a>}
          <button className="btn-primary" onClick={() => a.update(l)}><ClipboardCheck size={16} /> Update</button>
          <button className="btn-light" onClick={() => go('quote-new-' + l.id)}><FileText size={16} /> Quotation</button>
          <button className="btn-light" onClick={() => go('job-new-' + l.id)}><Wrench size={16} /> Give job</button>
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_320px]">
        <section>
          <h2 className="mb-2 font-num text-lg font-bold">History</h2>
          <div className="card mb-3 flex gap-2 p-2.5">
            <input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note…" aria-label="Add a note" onKeyDown={(e) => { if (e.key === 'Enter' && note.trim()) { addNote(l.id, note.trim(), meId!); setNote(''); toast('Note added') } }} />
            <button className="btn-primary" disabled={!note.trim()} onClick={() => { addNote(l.id, note.trim(), meId!); setNote(''); toast('Note added') }}>Add</button>
          </div>
          <ol className="relative ml-3 border-l-2 border-line">{l.activities.slice().reverse().map((x) => <Item key={x.id} a={x} who={name(x.by)} />)}</ol>
        </section>
        <aside className="space-y-3">
          <div className="card p-4">
            <h3 className="mb-2 font-bold">Quotations</h3>
            {lq.length ? <ul className="space-y-2">{lq.map((q) => <li key={q.id}><button className="flex w-full items-center justify-between gap-2 rounded-lg border border-line p-2.5 text-left hover:bg-sunk/60" onClick={() => setView(q)}><div><div className="text-sm font-bold">{q.no}{q.version > 1 ? ' v' + q.version : ''}</div><div className="text-xs text-muted">{fmtDateY(q.createdAt)} · {rupee(qTotals(q).total)}</div></div><span className={`rounded-full px-2 py-0.5 text-xs font-bold ${Q_TONE[q.status]}`}>{Q_LABEL[q.status]}</span></button></li>)}</ul> : <p className="text-sm text-muted">No quotation yet.</p>}
          </div>
          <div className="card p-4 text-sm">
            <h3 className="mb-2 font-bold">Summary</h3>
            <dl className="grid grid-cols-[1fr_auto] gap-y-1.5">
              <dt className="text-muted">Came on</dt><dd className="font-semibold">{fmtDateY(l.createdAt)}</dd>
              <dt className="text-muted">Messages</dt><dd className="font-semibold">{l.msgs.length}</dd>
              <dt className="text-muted">Last contact</dt><dd className="font-semibold">{l.lastContactAt ? fmtWhen(l.lastContactAt) : '—'}</dd>
            </dl>
          </div>
        </aside>
      </div>
      {a.modals}
      {editing && <LeadForm lead={l} onClose={() => setEditing(false)} />}
      {view && <QuoteView q={view} onClose={() => setView(null)} />}
      {moving && (
        <Modal title="Give this lead to" onClose={() => setMoving(false)}>
          <div className="grid gap-2">{staff.filter((s) => s.role === 'sales' && s.active).map((s) => <button key={s.id} className={`btn justify-start border ${l.assignedTo === s.id ? 'border-brand bg-brand/10' : 'border-line'}`} onClick={() => { assign([l.id], s.id, meId!); setMoving(false); toast('Moved to ' + s.name) }}><Avatar name={s.name} size={26} />{s.name}{l.assignedTo === s.id && <Check size={16} className="ml-auto" />}</button>)}</div>
        </Modal>
      )}
    </div>
  )
}

function Item({ a, who }: { a: Activity; who: string }) {
  let icon = <NotebookPen size={14} />, tone = 'bg-sunk text-muted', title = 'Note'
  if (a.type === 'update') { icon = a.channel === 'call' ? <Phone size={14} /> : a.channel === 'visit' ? <Store size={14} /> : a.channel === 'no_reply' ? <PhoneOff size={14} /> : <MessageCircle size={14} />; tone = a.channel === 'no_reply' ? 'bg-warn/20 text-[rgb(var(--warn-ink))]' : 'bg-brand text-white'; title = `${CHANNEL_LABEL[a.channel!]}${a.status ? ' → ' + STATUS_LABEL[a.status] : ''}` }
  else if (a.type === 'created') { icon = <Sparkles size={14} />; tone = 'bg-accent text-white'; title = 'Lead came in' }
  else if (a.type === 'assign') { icon = <UserRound size={14} />; title = 'Assigned' }
  else if (a.type === 'quote') { icon = <FileText size={14} />; tone = 'bg-violet text-white'; title = 'Quotation' }
  else if (a.type === 'won') { icon = <Trophy size={14} />; tone = 'bg-ok text-white'; title = 'Order won' }
  else if (a.type === 'edit') { icon = <Pencil size={14} />; title = 'Edited' }
  return (
    <li className="mb-4 ml-5">
      <span className={`absolute -left-[13px] grid h-6 w-6 place-items-center rounded-full ring-4 ring-bg ${tone}`}>{icon}</span>
      <div className="card p-3">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3"><span className="text-sm font-bold">{title}</span><span className="text-xs text-muted">{fmtWhen(a.at)} · {who}</span></div>
        {a.text && <p className="mt-1 text-sm">{a.text}</p>}
        {a.nextAt && <p className="mt-1.5 text-xs font-semibold text-violet">Next follow-up: {fmtWhen(a.nextAt)}</p>}
      </div>
    </li>
  )
}
