import { useState } from 'react'
import { CheckCircle2, HandCoins, Hourglass, Wrench } from 'lucide-react'
import { useStore } from '../store'
import { Avatar, Empty, Header, Stat, toast } from '../components/ui'
import { go } from '../router'
import { JOB_LABEL, fmtWhen, monthKey, rupee } from '../lib'

/** Owner: what each freelancer has earned from finished jobs, and what is still to pay. */
export default function FlPay() {
  const { staff, jobs, saveJob, me } = useStore()
  const [month, setMonth] = useState('')
  if (me.role !== 'owner') return <p className="p-6 text-muted">Only the owner can see freelancer payments.</p>
  const fls = staff.filter((s) => s.role === 'freelancer')
  const done = jobs.filter((j) => j.status === 'done' && fls.some((f) => f.id === j.assignedTo) && (!month || (j.doneAt || '').startsWith(month)))
  const owed = done.filter((j) => !j.pay?.paidAt).reduce((a, j) => a + (j.pay?.amount || 0), 0)
  const paid = done.filter((j) => j.pay?.paidAt).reduce((a, j) => a + (j.pay?.amount || 0), 0)
  const months = Array.from({ length: 6 }, (_, i) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i); return monthKey(d) })
  const pay = (ids: string[]) => { ids.forEach((id) => { const j = jobs.find((x) => x.id === id)!; saveJob({ ...j, pay: { amount: j.pay?.amount || 0, paidAt: new Date().toISOString(), paidBy: me.id } }) }); toast('Marked paid') }

  return (
    <div className="mx-auto max-w-4xl">
      <Header title="Freelancer payments" sub="Finished jobs by freelancers and the agreed amount for each." actions={
        <select className="input w-auto" value={month} onChange={(e) => setMonth(e.target.value)} aria-label="Month"><option value="">All time</option>{months.map((m) => <option key={m} value={m}>{new Date(m + '-01').toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</option>)}</select>} />
      <div className="rise mb-6 grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat icon={Hourglass} label="To pay" value={owed} format={(n) => rupee(n)} tone={owed ? 'accent' : 'ok'} />
        <Stat icon={HandCoins} label="Paid" value={paid} format={(n) => rupee(n)} tone="ok" />
        <Stat icon={Wrench} label="Jobs finished" value={done.length} tone="brand" />
      </div>
      <div className="space-y-4">
        {fls.map((f) => {
          const mine = done.filter((j) => j.assignedTo === f.id).sort((a, b) => (b.doneAt || '').localeCompare(a.doneAt || ''))
          const due = mine.filter((j) => !j.pay?.paidAt)
          const dueAmt = due.reduce((a, j) => a + (j.pay?.amount || 0), 0)
          const open = jobs.filter((j) => j.assignedTo === f.id && ['assigned', 'onway', 'working'].includes(j.status)).length
          return (
            <section key={f.id} className="card overflow-hidden">
              <div className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-4">
                <Avatar name={f.name} size={38} />
                <div className="min-w-0 flex-1"><b>{f.name}</b>{!f.active && <span className="ml-2 text-xs text-muted">(login off)</span>}<div className="text-xs text-muted">{mine.length} finished · {open} open job{open === 1 ? '' : 's'}</div></div>
                <div className="text-right"><div className="text-xs text-muted">To pay</div><div className={`num text-lg font-bold ${dueAmt ? 'text-accent' : 'text-ok'}`}>{rupee(dueAmt)}</div></div>
                {due.length > 0 && <button className="btn bg-ok text-white" onClick={() => pay(due.map((j) => j.id))}><CheckCircle2 size={16} /> Pay all</button>}
              </div>
              <div className="divide-y divide-line">
                {mine.map((j) => (
                  <div key={j.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                    <button className="min-w-0 flex-1 text-left" onClick={() => go('job-' + j.id)}><div className="truncate text-sm font-semibold">#{j.no} · {j.name}</div><div className="text-xs text-muted">{JOB_LABEL[j.type]} · done {fmtWhen(j.doneAt!)}</div></button>
                    <b className="num">{j.pay?.amount ? rupee(j.pay.amount) : <span className="text-xs font-normal text-bad">No amount set</span>}</b>
                    {j.pay?.paidAt ? <span className="pill bg-ok/10 text-ok">Paid {fmtWhen(j.pay.paidAt)}</span> : <button className="btn-light min-h-[34px] px-3 text-xs" onClick={() => pay([j.id])}>Mark paid</button>}
                  </div>
                ))}
                {!mine.length && <Empty>No finished jobs yet.</Empty>}
              </div>
            </section>
          )
        })}
        {!fls.length && <div className="card"><Empty>No freelancers yet. Add one in Settings → Staff & logins, with job type “Freelancer”.</Empty></div>}
      </div>
    </div>
  )
}
