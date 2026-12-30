import { useState } from 'react'
import { AlarmClock, FileText, MessageCircle, Plus, Send } from 'lucide-react'
import { useStore } from '../store'
import { Empty, Header, Section, Stat } from '../components/ui'
import { LeadCard, LeadForm, useLeadActions } from '../components/LeadBits'
import CheckIn from '../components/CheckIn'
import { isDueToday, isOverdue, isToday, waiting, isBoss } from '../lib'

export default function Today() {
  const { leads, me, staff, name, quotes } = useStore()
  const a = useLeadActions()
  const [view, setView] = useState(isBoss(me.role) ? 'all' : me.id)
  const [adding, setAdding] = useState(false)
  const mine = leads.filter((l) => view === 'all' || l.assignedTo === view)
  const notReplied = mine.filter((l) => waiting(l)).sort((x, y) => waiting(x)!.at.localeCompare(waiting(y)!.at))
  const late = mine.filter((l) => isOverdue(l) && !waiting(l)).sort((x, y) => x.nextAt!.localeCompare(y.nextAt!))
  const due = mine.filter((l) => isDueToday(l) && !waiting(l)).sort((x, y) => x.nextAt!.localeCompare(y.nextAt!))
  const fresh = mine.filter((l) => l.status === 'new' && !l.lastContactAt && !waiting(l) && !l.nextAt).sort((x, y) => y.createdAt.localeCompare(x.createdAt))
  const replies = mine.flatMap((l) => l.msgs).filter((m) => m.from === 'us' && isToday(m.at) && (view === 'all' || m.by === view)).length
  const qToday = quotes.filter((q) => isToday(q.createdAt) && (view === 'all' || q.by === view)).length
  const hour = new Date().getHours()
  return (
    <div className="mx-auto max-w-4xl">
      <Header title={view === 'all' ? "Today – whole team" : `${hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'}, ${name(view)}`} sub={notReplied.length ? `${notReplied.length} customers are waiting for your reply on WhatsApp.` : 'No customer is waiting for a reply.'} actions={<button className="btn-primary" onClick={() => setAdding(true)}><Plus size={16} /> Add lead</button>} />
      {!isBoss(me.role) && <div className="mb-5"><CheckIn compact /></div>}
      {isBoss(me.role) && (
        <div className="-mt-2 mb-4 flex flex-wrap gap-1.5">
          <button className={`chip ${view === 'all' ? 'chip-on' : ''}`} onClick={() => setView('all')}>Everyone</button>
          {staff.filter((s) => s.role === 'sales' && s.active).map((s) => <button key={s.id} className={`chip ${view === s.id ? 'chip-on' : ''}`} onClick={() => setView(s.id)}>{s.name}</button>)}
        </div>
      )}
      <div className="rise mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat icon={MessageCircle} label="Waiting for reply" value={notReplied.length} tone={notReplied.length ? 'bad' : 'ok'} />
        <Stat icon={AlarmClock} label="Late follow-ups" value={late.length} tone={late.length ? 'bad' : 'ok'} />
        <Stat icon={Send} label="Replies sent today" value={replies} tone="brand" />
        <Stat icon={FileText} label="Quotations today" value={qToday} tone="violet" />
      </div>
      <Section title="Customers waiting for a reply" count={notReplied.length} tone="bad">
        {notReplied.length ? <div className="grid gap-3">{notReplied.map((l) => <LeadCard key={l.id} lead={l} a={a} />)}</div> : <div className="card"><Empty>Everyone has been replied to. 👍</Empty></div>}
      </Section>
      <Section title="Late follow-ups" count={late.length} tone="bad">
        {late.length ? <div className="grid gap-3">{late.map((l) => <LeadCard key={l.id} lead={l} a={a} />)}</div> : <div className="card"><Empty>No late follow-ups.</Empty></div>}
      </Section>
      <Section title="New leads to contact" count={fresh.length} tone="brand">
        {fresh.length ? <div className="grid gap-3">{fresh.map((l) => <LeadCard key={l.id} lead={l} a={a} />)}</div> : <div className="card"><Empty>No new leads waiting for a first call.</Empty></div>}
      </Section>
      <Section title="Follow-ups later today" count={due.length} tone="violet">
        {due.length ? <div className="grid gap-3">{due.map((l) => <LeadCard key={l.id} lead={l} a={a} />)}</div> : <div className="card"><Empty>Nothing else for today.</Empty></div>}
      </Section>
      {a.modals}
      {adding && <LeadForm onClose={() => setAdding(false)} />}
    </div>
  )
}
