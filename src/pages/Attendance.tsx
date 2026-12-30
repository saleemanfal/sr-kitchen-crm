import { useState } from 'react'
import { CalendarPlus, Check, MapPin, X, UserCheck, Clock, UserX, CalendarOff } from 'lucide-react'
import { useStore } from '../store'
import { Avatar, Empty, Field, Header, Modal, Stat, toast } from '../components/ui'
import CheckIn from '../components/CheckIn'
import { ProofImg } from '../components/media'
import { ATT_LABEL, ATT_SHORT, ATT_TONE, ROLE_LABEL, attSummary, dayKey, fmtDate, fmtTime, hoursWorked, isBoss, mapUrl, minsToHrs, type Att } from '../lib'

const STATES: Att['status'][] = ['present', 'late', 'half', 'absent', 'leave', 'holiday']

export default function Attendance() {
  const { me } = useStore()
  return isBoss(me.role) ? <ManagerView /> : <StaffView />
}

function useMonth(offset: number) {
  const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + offset)
  const days: Date[] = []
  const m = d.getMonth()
  for (const x = new Date(d); x.getMonth() === m; x.setDate(x.getDate() + 1)) days.push(new Date(x))
  return { label: d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }), days, key: dayKey(d).slice(0, 7) }
}

function ManagerView() {
  const { staff, att, leaves, name, setAtt, decideLeave, settings, me } = useStore()
  const [off, setOff] = useState(0)
  const [cell, setCell] = useState<{ staffId: string; date: string } | null>(null)
  const M = useMonth(off)
  const people = staff.filter((s) => s.active && s.role !== 'owner' && s.role !== 'freelancer')
  const today = dayKey(new Date())
  const tAtt = people.map((p) => ({ p, a: att.find((x) => x.staffId === p.id && x.date === today) }))
  const inNow = tAtt.filter((x) => x.a?.in).length
  const lateNow = tAtt.filter((x) => x.a?.status === 'late').length
  const pend = leaves.filter((l) => l.status === 'pending')
  
  return (
    <div>
      <Header title="Attendance & leave" sub={`${people.length} staff · office time ${settings.startTime} · late after ${settings.lateAfter}`} />
      <div className="rise mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={UserCheck} label="Checked in today" value={`${inNow}/${people.length}`} tone="ok" />
        <Stat icon={Clock} label="Late today" value={lateNow} tone={lateNow ? 'accent' : 'ok'} />
        <Stat icon={UserX} label="Not checked in" value={people.length - inNow - tAtt.filter((x) => x.a?.status === 'leave').length} tone={people.length - inNow ? 'bad' : 'ok'} />
        <Stat icon={CalendarOff} label="Leave requests" value={pend.length} tone={pend.length ? 'accent' : 'ok'} hint="Waiting for you" />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <section className="card">
          <h2 className="border-b border-line px-4 py-3 font-num text-lg font-bold">Today</h2>
          <div className="divide-y divide-line">
            {tAtt.map(({ p, a }) => (
              <div key={p.id} className="flex items-center gap-3 px-4 py-2.5">
                {a?.selfie ? <ProofImg path={a.selfie} alt={'Selfie of ' + p.name} className="h-10 w-10 rounded-full" /> : <Avatar name={p.name} size={34} />}
                <div className="min-w-0 flex-1"><div className="font-bold">{p.name}{p.id === me.id ? ' (you)' : ''}</div><div className="truncate text-xs text-muted">{ROLE_LABEL[p.role]}</div></div>
                {a?.in ? (
                  <div className="text-right text-sm">
                    <div><b>{fmtTime(a.in)}</b>{a.out ? ` – ${fmtTime(a.out)}` : ''} <span className={`ml-1 rounded-full px-2 py-0.5 text-xs ${ATT_TONE[a.status]}`}>{ATT_LABEL[a.status]}</span></div>
                    <div className="inline-flex items-center gap-1 text-xs text-muted"><MapPin size={11} />{a.lat != null ? <a className="underline" href={mapUrl(a.lat, a.lng)} target="_blank" rel="noreferrer">{a.place}</a> : a.place} · {minsToHrs(hoursWorked(a) * 60)}</div>
                  </div>
                ) : a?.status === 'leave' ? <span className={`rounded-full px-2 py-0.5 text-xs ${ATT_TONE.leave}`}>On leave</span> : <span className="text-sm font-semibold text-bad">Not checked in</span>}
              </div>
            ))}
          </div>
        </section>
        <section className="card">
          <h2 className="border-b border-line px-4 py-3 font-num text-lg font-bold">Leave requests</h2>
          <div className="divide-y divide-line">
            {leaves.slice(0, 8).map((l) => (
              <div key={l.id} className="px-4 py-3">
                <div className="flex items-start justify-between gap-2">
                  <div><b>{name(l.staffId)}</b> <span className="text-xs text-muted">· {l.type === 'sick' ? 'Sick' : 'Casual'}</span><div className="text-sm">{fmtDate(l.from)}{l.to !== l.from ? ' – ' + fmtDate(l.to) : ''} · {l.reason}</div></div>
                  {l.status === 'pending' ? (
                    <div className="flex gap-1.5">
                      <button className="grid h-9 w-9 place-items-center rounded-lg bg-ok text-white" onClick={() => { decideLeave(l.id, 'approved'); toast('Leave approved') }} aria-label="Approve"><Check size={16} /></button>
                      <button className="grid h-9 w-9 place-items-center rounded-lg bg-bad/10 text-bad" onClick={() => { decideLeave(l.id, 'rejected'); toast('Leave rejected') }} aria-label="Reject"><X size={16} /></button>
                    </div>
                  ) : <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${l.status === 'approved' ? 'bg-ok/15 text-ok' : 'bg-bad/10 text-bad'}`}>{l.status === 'approved' ? 'Approved' : 'Rejected'}</span>}
                </div>
              </div>
            ))}
            {!leaves.length && <Empty>No leave requests.</Empty>}
          </div>
        </section>
      </div>

      <section className="card mt-5 overflow-x-auto">
        <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3">
          <h2 className="flex-1 font-num text-lg font-bold">Monthly register – {M.label}</h2>
          <button className="chip" onClick={() => setOff(off - 1)}>← Previous</button>
          <button className="chip" disabled={off >= 0} onClick={() => setOff(off + 1)}>Next →</button>
        </div>
        <table className="w-full min-w-[980px] text-center text-xs">
          <thead className="bg-sunk/60"><tr><th className="th sticky left-0 bg-sunk text-left">Staff</th>{M.days.map((d) => <th key={+d} className={`px-0.5 py-1.5 font-semibold ${d.getDay() === (settings.rules?.weekOff ?? 0) ? 'text-muted' : ''} ${dayKey(d) === today ? 'text-brand' : ''}`}>{d.getDate()}</th>)}<th className="th">P</th><th className="th">Late</th><th className="th">Half</th><th className="th">Abs</th><th className="th">Leave</th></tr></thead>
          <tbody className="divide-y divide-line">
            {people.map((p) => {
              const mine = att.filter((a) => a.staffId === p.id && a.date.startsWith(M.key))
              const s = attSummary(mine)
              return (
                <tr key={p.id}>
                  <td className="sticky left-0 bg-card px-3 py-2 text-left text-sm font-bold">{p.name}</td>
                  {M.days.map((d) => {
                    const k = dayKey(d), a = mine.find((x) => x.date === k)
                    const future = k > today
                    return <td key={k} className="px-0.5 py-1.5"><button disabled={future} onClick={() => setCell({ staffId: p.id, date: k })} className={`grid h-6 w-full min-w-[22px] place-items-center rounded text-[10px] font-bold ${a ? ATT_TONE[a.status] : future ? '' : 'bg-sunk text-muted'}`} title={a ? ATT_LABEL[a.status] + (a.in ? ' · in ' + fmtTime(a.in) : '') : ''}>{a ? ATT_SHORT[a.status] : future ? '' : '·'}</button></td>
                  })}
                  <td className="num px-2 font-bold">{s.present}</td><td className="num px-2 font-bold text-accent">{s.late}</td><td className="num px-2">{s.half}</td><td className="num px-2 font-bold text-bad">{s.absent}</td><td className="num px-2">{s.leave}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
        <p className="px-4 py-2 text-xs text-muted">Tap any day to correct it (your name is saved with the change). Salary is worked out on the Salary page. P present · L late · H half day · A absent · LV leave.</p>
      </section>
      {cell && (
        <Modal title={`${name(cell.staffId)} – ${fmtDate(cell.date)}`} onClose={() => setCell(null)}>
          <div className="grid grid-cols-2 gap-2">{STATES.map((st) => <button key={st} className={`btn ${ATT_TONE[st]}`} onClick={() => { setAtt(cell.staffId, cell.date, st); setCell(null); toast('Attendance corrected') }}>{ATT_LABEL[st]}</button>)}</div>
        </Modal>
      )}
    </div>
  )
}

function StaffView() {
  const { me, att, leaves, requestLeave } = useStore()
  const M = useMonth(0)
  const mine = att.filter((a) => a.staffId === me.id && a.date.startsWith(M.key))
  const s = attSummary(mine)
  const [asking, setAsking] = useState(false)
  const [f, setF] = useState({ from: dayKey(new Date(Date.now() + 86400000)), to: dayKey(new Date(Date.now() + 86400000)), reason: '', type: 'casual' as 'casual' | 'sick' })
  const first = M.days[0].getDay()
  return (
    <div className="mx-auto max-w-3xl">
      <Header title="My attendance" actions={<button className="btn-light" onClick={() => setAsking(true)}><CalendarPlus size={16} /> Ask for leave</button>} />
      <CheckIn />
      <div className="my-5 grid grid-cols-3 gap-3 sm:grid-cols-5">
        <Stat label="Present" value={s.present} tone="ok" /><Stat label="Late" value={s.late} tone="accent" /><Stat label="Half day" value={s.half} /><Stat label="Absent" value={s.absent} tone={s.absent ? 'bad' : undefined} /><Stat label="Leave" value={s.leave} />
      </div>
      <section className="card p-4">
        <h2 className="mb-3 font-num text-lg font-bold">{M.label}</h2>
        <div className="grid grid-cols-7 gap-1.5 text-center text-xs">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => <div key={d} className="font-semibold text-muted">{d}</div>)}
          {Array.from({ length: first }, (_, i) => <div key={'e' + i} />)}
          {M.days.map((d) => { const a = mine.find((x) => x.date === dayKey(d)); return <div key={+d} className={`rounded-lg py-2 ${a ? ATT_TONE[a.status] : 'bg-sunk/60 text-muted'}`}><div className="font-bold">{d.getDate()}</div><div className="text-[10px]">{a?.in ? fmtTime(a.in) : a ? ATT_SHORT[a.status] : ''}</div></div> })}
        </div>
      </section>
      <section className="card mt-5">
        <h2 className="border-b border-line px-4 py-3 font-num text-lg font-bold">My leave requests</h2>
        {leaves.filter((l) => l.staffId === me.id).map((l) => <div key={l.id} className="flex items-center justify-between border-b border-line px-4 py-2.5 text-sm last:border-0"><span>{fmtDate(l.from)}{l.to !== l.from ? ' – ' + fmtDate(l.to) : ''} · {l.reason}</span><span className={`rounded-full px-2 py-0.5 text-xs font-bold ${l.status === 'approved' ? 'bg-ok/15 text-ok' : l.status === 'rejected' ? 'bg-bad/10 text-bad' : 'bg-accent/15 text-accent'}`}>{l.status === 'pending' ? 'Waiting' : l.status === 'approved' ? 'Approved' : 'Rejected'}</span></div>)}
        {!leaves.some((l) => l.staffId === me.id) && <Empty>No leave requests.</Empty>}
      </section>
      {asking && (
        <Modal title="Ask for leave" onClose={() => setAsking(false)}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="From"><input type="date" className="input" value={f.from} onChange={(e) => setF({ ...f, from: e.target.value, to: e.target.value > f.to ? e.target.value : f.to })} /></Field>
            <Field label="To"><input type="date" className="input" value={f.to} min={f.from} onChange={(e) => setF({ ...f, to: e.target.value })} /></Field>
            <Field label="Type"><select className="input" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value as 'casual' | 'sick' })}><option value="casual">Casual leave</option><option value="sick">Sick leave</option></select></Field>
            <Field label="Reason"><input className="input" value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} /></Field>
          </div>
          <div className="mt-5 flex justify-end gap-2"><button className="btn-light" onClick={() => setAsking(false)}>Cancel</button><button className="btn-primary" disabled={!f.reason.trim()} onClick={() => { requestLeave({ staffId: me.id, ...f }); setAsking(false); toast('Leave request sent to the manager') }}>Send request</button></div>
        </Modal>
      )}
    </div>
  )
}
