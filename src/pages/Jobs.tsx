import { useState } from 'react'
import { Plus, Truck, Wrench, ShieldCheck, Hammer, MapPin, Clock, Phone, PlayCircle, Navigation, CheckCircle2, AlertTriangle, Users } from 'lucide-react'
import { useStore } from '../store'
import { Avatar, Empty, Header, Stat } from '../components/ui'
import CheckIn from '../components/CheckIn'
import { go } from '../router'
import { JOB_LABEL, JOB_STATUS, JOB_TONE, endOfDay, fmtWhen, isBoss, isField, isToday, rupee, type Job, type JobType } from '../lib'

export const JOB_ICON: Record<JobType, typeof Truck> = { delivery: Truck, installation: Hammer, service: Wrench, amc: ShieldCheck }
const ACTIVE = ['assigned', 'onway', 'working']

export function JobCard({ j, showWho = true }: { j: Job; showWho?: boolean }) {
  const { name } = useStore()
  const Icon = JOB_ICON[j.type]
  const late = ACTIVE.includes(j.status) && new Date(j.dueAt).getTime() < Date.now() - 3600000
  return (
    <button onClick={() => go('job-' + j.id)} className="flex w-full items-start gap-3 px-4 py-3.5 text-left transition hover:bg-sunk/60">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-brand to-[#2f5d9b] text-white shadow-soft"><Icon size={19} /></span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1"><b className="truncate">{j.name}</b><span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${JOB_TONE[j.status]}`}>{JOB_STATUS[j.status]}</span></div>
        <div className="truncate text-sm">{JOB_LABEL[j.type]}{j.machine ? ' · ' + j.machine : ''}</div>
        <div className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-muted">
          {j.place && <span className="inline-flex items-center gap-1"><MapPin size={11} />{j.place}</span>}
          <span className={`inline-flex items-center gap-1 ${late ? 'font-bold text-bad' : ''}`}><Clock size={11} />{j.status === 'done' && j.doneAt ? 'Done ' + fmtWhen(j.doneAt) : fmtWhen(j.dueAt)}</span>
          {showWho && <span>{name(j.assignedTo)}</span>}
          {j.fl === 'declined' && <span className="font-semibold text-bad">Declined{j.flNote ? ': ' + j.flNote : ''}</span>}
          {j.fl === 'accepted' && j.status === 'assigned' && <span className="font-semibold text-ok">Accepted{j.flNote ? ': ' + j.flNote : ''}</span>}
          <span>#{j.no}</span>
        </div>
      </div>
    </button>
  )
}

/** Big, one-hand job card for field staff. */
function FieldCard({ j }: { j: Job }) {
  const { me, saveJob } = useStore()
  const [ask, setAsk] = useState<'accepted' | 'declined' | null>(null)
  const [note, setNote] = useState('')
  const needAnswer = me.role === 'freelancer' && j.status === 'assigned' && j.fl !== 'accepted'
  const Icon = JOB_ICON[j.type]
  const next = j.status === 'assigned' ? 'Start trip' : j.status === 'onway' ? 'Reached site' : 'Finish job'
  return (
    <div className="card overflow-hidden">
      <button onClick={() => go('job-' + j.id)} className="flex w-full items-start gap-3 p-4 text-left">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-brand to-[#2f5d9b] text-white"><Icon size={22} /></span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2"><b className="truncate text-[17px]">{j.name}</b><span className={`pill ${JOB_TONE[j.status]}`}>{JOB_STATUS[j.status]}</span></div>
          <div className="text-sm text-muted">{JOB_LABEL[j.type]}{j.machine ? ' · ' + j.machine : ''}</div>
          <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[13px]">
            {j.place && <span className="inline-flex items-center gap-1"><MapPin size={13} className="text-muted" />{j.place}</span>}
            <span className="inline-flex items-center gap-1"><Clock size={13} className="text-muted" />{fmtWhen(j.dueAt)}</span>
          </div>
        </div>
      </button>
      {j.pay?.amount ? <div className="flex items-center justify-between border-t border-line px-4 py-2 text-sm"><span className="text-muted">Your payment for this job</span><b className="num text-ok">{rupee(j.pay.amount)}</b></div> : null}
      {needAnswer ? (
        <div className="border-t border-line bg-sunk/40 p-3">
          {j.fl === 'declined' && <p className="mb-2 text-xs font-semibold text-bad">You declined this job{j.flNote ? ': ' + j.flNote : ''}. You can still accept it.</p>}
          {ask ? (
            <div className="space-y-2">
              <input className="input" autoFocus value={note} onChange={(e) => setNote(e.target.value)} placeholder={ask === 'accepted' ? 'Note (optional), eg: can come tomorrow 10 AM' : 'Reason, eg: busy today'} />
              <div className="grid grid-cols-2 gap-2"><button className="btn-light" onClick={() => setAsk(null)}>Back</button>
                <button className={`btn text-white ${ask === 'accepted' ? 'bg-ok' : 'bg-bad'}`} onClick={() => { saveJob({ ...j, fl: ask, flNote: note.trim() || undefined, flAt: new Date().toISOString() }); setAsk(null); setNote('') }}>{ask === 'accepted' ? 'Accept job' : 'Decline job'}</button></div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2"><button className="btn-light text-bad" onClick={() => setAsk('declined')}>Decline</button><button className="btn bg-ok py-3 text-base text-white" onClick={() => setAsk('accepted')}><CheckCircle2 size={18} /> Accept</button></div>
          )}
        </div>
      ) : (
      <div className="grid grid-cols-[auto_1fr] gap-2 border-t border-line bg-sunk/40 p-3">
        {j.phone ? <a href={'tel:+91' + j.phone} className="btn-light px-4" aria-label={'Call ' + j.name}><Phone size={17} /></a> : <span />}
        <button onClick={() => go('job-' + j.id)} className={`btn py-3 text-base text-white ${j.status === 'working' ? 'bg-ok' : j.status === 'onway' ? 'bg-brand' : 'bg-sr'}`}>{j.status === 'working' ? <CheckCircle2 size={18} /> : j.status === 'onway' ? <Navigation size={18} /> : <PlayCircle size={18} />} {next}</button>
      </div>
      )}
    </div>
  )
}

export default function Jobs() {
  const { me } = useStore()
  return isField(me.role) ? <FieldView /> : <OfficeView />
}

function FieldView() {
    const { me, jobs } = useStore()
    const mine = jobs.filter((j) => j.assignedTo === me.id)
    const now = mine.filter((j) => j.status === 'onway' || j.status === 'working')
    const due = mine.filter((j) => j.status === 'assigned' && new Date(j.dueAt) <= endOfDay()).sort((a, b) => a.dueAt.localeCompare(b.dueAt))
    const later = mine.filter((j) => j.status === 'assigned' && new Date(j.dueAt) > endOfDay()).sort((a, b) => a.dueAt.localeCompare(b.dueAt))
    const done = mine.filter((j) => j.status === 'done').slice(0, 10)
    const block = (t: string, list: Job[], empty?: string, big = false) => (
      <section className="mt-6">
        <h2 className="mb-2.5 flex items-center gap-2 text-base font-bold">{t} <span className="num min-w-[24px] rounded-full bg-sunk px-2 text-center text-xs leading-6 text-muted">{list.length}</span></h2>
        {list.length ? <div className="space-y-3">{list.map((j) => big ? <FieldCard key={j.id} j={j} /> : <div key={j.id} className="card overflow-hidden"><JobCard j={j} showWho={false} /></div>)}</div> : <div className="card"><Empty>{empty || 'Nothing here.'}</Empty></div>}
      </section>
    )
    return (
      <div className="mx-auto max-w-3xl">
        <div className="mb-5"><h1 className="text-[24px] font-bold tracking-tight sm:text-[28px]">Hello, {me.name.split(' ')[0]} 👋</h1><p className="mt-1 text-sm text-muted">{due.length + now.length ? `You have ${due.length + now.length} job${due.length + now.length > 1 ? 's' : ''} today.` : 'No jobs for today yet.'}</p></div>
        <CheckIn compact />
        {now.length > 0 && block('Working now', now, undefined, true)}
        {block("Today's jobs", due, 'No jobs for today.', true)}
        {later.length > 0 && block('Coming up', later)}
        {block('Recently completed', done, 'No finished jobs yet.')}
      </div>
    )
  }

function OfficeView() {
    const { me, jobs, staff } = useStore()
    const [tab, setTab] = useState<'open' | 'done' | 'all'>('open')
    const [who, setWho] = useState('')
    const fieldStaff = staff.filter((s) => s.active && (s.skills?.length || s.role === 'technician'))
    const list = jobs.filter((j) => (tab === 'all' || (tab === 'open' ? ACTIVE.includes(j.status) : j.status === 'done' || j.status === 'cancelled')) && (!who || j.assignedTo === who))
      .sort((a, b) => (tab === 'open' ? a.dueAt.localeCompare(b.dueAt) : (b.doneAt || b.createdAt).localeCompare(a.doneAt || a.createdAt)))
    const open = jobs.filter((j) => ACTIVE.includes(j.status))
    return (
      <div className="mx-auto max-w-5xl">
        <Header title="Delivery & service jobs" sub="Give a job to Sijo, Mustafa or Nasir and follow it live." actions={<button className="btn-primary" onClick={() => go('job-new')}><Plus size={16} /> New job</button>} />
        <div className="rise mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <Stat icon={Wrench} label="Open jobs" value={open.length} tone="brand" />
          <Stat icon={Navigation} label="On the way" value={jobs.filter((j) => j.status === 'onway').length} tone="accent" />
          <Stat icon={Users} label="Working now" value={jobs.filter((j) => j.status === 'working').length} tone="violet" />
          <Stat icon={CheckCircle2} label="Completed today" value={jobs.filter((j) => j.status === 'done' && isToday(j.doneAt)).length} tone="ok" />
          <Stat icon={AlertTriangle} label="Overdue" value={open.filter((j) => new Date(j.dueAt).getTime() < Date.now() - 3600000).length} tone={open.some((j) => new Date(j.dueAt).getTime() < Date.now() - 3600000) ? 'bad' : 'ok'} />
        </div>
        <section className="card mb-6 overflow-hidden">
          <h2 className="flex items-center justify-between border-b border-line px-5 py-4 font-bold">Field staff right now <span className="hidden gap-3 text-[11px] font-medium text-muted sm:flex"><span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-ok" />Available</span><span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-warn" />On the way</span><span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-violet" />At site</span></span></h2>
          <div className="grid gap-px bg-line sm:grid-cols-3">
            {fieldStaff.map((s) => {
              const cur = jobs.find((j) => j.assignedTo === s.id && (j.status === 'working' || j.status === 'onway'))
              const next = jobs.filter((j) => j.assignedTo === s.id && j.status === 'assigned').sort((a, b) => a.dueAt.localeCompare(b.dueAt))[0]
              return (
                <button key={s.id} onClick={() => setWho(who === s.id ? '' : s.id)} className={`flex items-start gap-3 bg-card p-4 text-left transition hover:bg-sunk/50 ${who === s.id ? 'ring-2 ring-inset ring-brand' : ''}`}>
                  <span className="relative"><Avatar name={s.name} size={38} /><span className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full ring-2 ring-white ${cur ? (cur.status === 'working' ? 'bg-violet' : 'bg-warn') : 'bg-ok'}`} /></span>
                  <div className="min-w-0 text-sm"><b>{s.name}</b>{s.role === 'freelancer' && <span className="ml-1.5 rounded bg-violet/10 px-1.5 text-[10px] font-semibold text-violet">Freelancer</span>}
                    {cur ? <div className={`truncate text-xs font-semibold ${cur.status === 'working' ? 'text-violet' : 'text-accent'}`}>{JOB_STATUS[cur.status]} · {cur.name}</div>
                      : next ? <div className="truncate text-xs text-muted">Free · next: {next.name}, {fmtWhen(next.dueAt)}</div> : <div className="text-xs text-ok">Free · no jobs waiting</div>}
                  </div>
                </button>
              )
            })}
          </div>
        </section>
        <div className="mb-3 flex flex-wrap gap-1.5">
          {(['open', 'done', 'all'] as const).map((t) => <button key={t} className={`chip ${tab === t ? 'chip-on' : ''}`} onClick={() => setTab(t)}>{t === 'open' ? 'Open' : t === 'done' ? 'Finished' : 'All'}</button>)}
          {who && <button className="chip chip-on" onClick={() => setWho('')}>Only {staff.find((s) => s.id === who)?.name} ✕</button>}
        </div>
        <section className="card divide-y divide-line">{list.map((j) => <JobCard key={j.id} j={j} />)}{!list.length && <Empty>No jobs here. Tap “New job” to give work to the field staff.</Empty>}</section>
        {isBoss(me.role) && <p className="mt-3 text-xs text-muted">Every job keeps proof: start and finish time, GPS location, photos and the customer's signature.</p>}
      </div>
    )
  }
