import { useState } from 'react'
import { Plus, Truck, Wrench, ShieldCheck, Hammer, MapPin, Clock } from 'lucide-react'
import { useStore } from '../store'
import { Avatar, Empty, Header, Stat } from '../components/ui'
import CheckIn from '../components/CheckIn'
import { go } from '../router'
import { JOB_LABEL, JOB_STATUS, JOB_TONE, endOfDay, fmtWhen, isBoss, isToday, type Job, type JobType } from '../lib'

export const JOB_ICON: Record<JobType, typeof Truck> = { delivery: Truck, installation: Hammer, service: Wrench, amc: ShieldCheck }
const ACTIVE = ['assigned', 'onway', 'working']

export function JobCard({ j, showWho = true }: { j: Job; showWho?: boolean }) {
  const { name } = useStore()
  const Icon = JOB_ICON[j.type]
  const late = ACTIVE.includes(j.status) && new Date(j.dueAt).getTime() < Date.now() - 3600000
  return (
    <button onClick={() => go('job-' + j.id)} className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-sunk/60">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand/12 text-brand"><Icon size={18} /></span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1"><b className="truncate">{j.name}</b><span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${JOB_TONE[j.status]}`}>{JOB_STATUS[j.status]}</span></div>
        <div className="truncate text-sm">{JOB_LABEL[j.type]}{j.machine ? ' · ' + j.machine : ''}</div>
        <div className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-muted">
          {j.place && <span className="inline-flex items-center gap-1"><MapPin size={11} />{j.place}</span>}
          <span className={`inline-flex items-center gap-1 ${late ? 'font-bold text-bad' : ''}`}><Clock size={11} />{j.status === 'done' && j.doneAt ? 'Done ' + fmtWhen(j.doneAt) : fmtWhen(j.dueAt)}</span>
          {showWho && <span>{name(j.assignedTo)}</span>}
          <span>#{j.no}</span>
        </div>
      </div>
    </button>
  )
}

export default function Jobs() {
  const { me } = useStore()
  return me.role === 'technician' ? <FieldView /> : <OfficeView />
}

function FieldView() {
    const { me, jobs } = useStore()
    const mine = jobs.filter((j) => j.assignedTo === me.id)
    const now = mine.filter((j) => j.status === 'onway' || j.status === 'working')
    const due = mine.filter((j) => j.status === 'assigned' && new Date(j.dueAt) <= endOfDay()).sort((a, b) => a.dueAt.localeCompare(b.dueAt))
    const later = mine.filter((j) => j.status === 'assigned' && new Date(j.dueAt) > endOfDay()).sort((a, b) => a.dueAt.localeCompare(b.dueAt))
    const done = mine.filter((j) => j.status === 'done').slice(0, 10)
    const block = (t: string, list: Job[], empty?: string) => (
      <section className="card mt-4"><h2 className="border-b border-line px-4 py-2.5 font-bold">{t} <span className="text-muted">{list.length}</span></h2>
        <div className="divide-y divide-line">{list.map((j) => <JobCard key={j.id} j={j} showWho={false} />)}{!list.length && <Empty>{empty || 'Nothing here.'}</Empty>}</div></section>
    )
    return (
      <div className="mx-auto max-w-3xl">
        <Header title="My jobs" sub="Open a job, tap Start trip when you leave, Reached when you arrive, and finish with photos and the customer's signature." />
        <CheckIn compact />
        {now.length > 0 && block('Working now', now)}
        {block('Today', due, 'No jobs for today.')}
        {later.length > 0 && block('Coming up', later)}
        {block('Done recently', done, 'No finished jobs yet.')}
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
        <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="Open jobs" value={open.length} tone="brand" />
          <Stat label="On the way" value={jobs.filter((j) => j.status === 'onway').length} tone="accent" />
          <Stat label="Working at site" value={jobs.filter((j) => j.status === 'working').length} />
          <Stat label="Done today" value={jobs.filter((j) => j.status === 'done' && isToday(j.doneAt)).length} tone="ok" />
        </div>
        <section className="card mb-5">
          <h2 className="border-b border-line px-4 py-2.5 font-bold">Field staff right now</h2>
          <div className="grid gap-px bg-line sm:grid-cols-3">
            {fieldStaff.map((s) => {
              const cur = jobs.find((j) => j.assignedTo === s.id && (j.status === 'working' || j.status === 'onway'))
              const next = jobs.filter((j) => j.assignedTo === s.id && j.status === 'assigned').sort((a, b) => a.dueAt.localeCompare(b.dueAt))[0]
              return (
                <button key={s.id} onClick={() => setWho(who === s.id ? '' : s.id)} className={`flex items-start gap-3 bg-card p-3 text-left ${who === s.id ? 'ring-2 ring-inset ring-brand' : ''}`}>
                  <Avatar name={s.name} size={34} />
                  <div className="min-w-0 text-sm"><b>{s.name}</b>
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
