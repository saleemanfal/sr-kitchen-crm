import { useState } from 'react'
import { CheckCircle2, HandCoins, MinusCircle, Printer, Settings2, Truck, Wallet } from 'lucide-react'
import { useStore } from '../store'
import { Field, Header, Modal, Stat, toast } from '../components/ui'
import { ATT_LABEL, DEFAULT_RULES, ROLE_LABEL, fmtDateY, monthKey, rupee, salaryFor, type Payroll, type Rules, type Staff } from '../lib'

const money = (n: number) => rupee(Math.round(n))

export default function Salary() {
  const { staff, pay, payroll, att, jobs, settings, me } = useStore()
  const [month, setMonth] = useState(monthKey(new Date()))
  const [open, setOpen] = useState<Staff | null>(null)
  const [rules, setRules] = useState(false)
  if (me.role !== 'owner') return <p className="p-6 text-muted">Only the owner can see salaries.</p>
  const people = staff.filter((s) => s.active && s.role !== 'owner' && s.role !== 'freelancer')
  const rows = people.map((s) => {
    const pr = payroll.find((p) => p.id === `${s.id}_${month}`)
    return { s, pr, base: pay[s.id]?.salary || 0, r: salaryFor({ staffId: s.id, month, base: pay[s.id]?.salary || 0, att, jobs, rules: settings.rules, payroll: pr }) }
  })
  const total = rows.reduce((a, x) => a + x.r.final, 0)
  const months = Array.from({ length: 6 }, (_, i) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i); return monthKey(d) })
  const mLabel = (m: string) => new Date(m + '-01').toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })

  return (
    <div className="mx-auto max-w-5xl">
      <Header title="Salary" sub="Worked out from attendance, late marks, leave and trips. Check it, then mark it paid." actions={<button className="btn-light" onClick={() => setRules(true)}><Settings2 size={16} /> Salary rules</button>} />
      <div className="rise mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={Wallet} label="Total payroll" value={total} format={(n) => rupee(n)} tone="brand" hint={mLabel(month)} />
        <Stat icon={HandCoins} label="Advances" value={rows.reduce((a, x) => a + x.r.advance, 0)} format={(n) => rupee(n)} tone="violet" />
        <Stat icon={MinusCircle} label="Deductions" value={Math.round(rows.reduce((a, x) => a + x.r.absentCut + x.r.halfCut + x.r.lateCut + x.r.leaveCut + x.r.deduction, 0))} format={(n) => rupee(n)} tone="bad" hint="Absent, late, half day, other" />
        <Stat icon={Truck} label="Trip allowances" value={rows.reduce((a, x) => a + x.r.tripPay, 0)} format={(n) => rupee(n)} tone="ok" />
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <select className="input w-auto" value={month} onChange={(e) => setMonth(e.target.value)} aria-label="Month">{months.map((m) => <option key={m} value={m}>{mLabel(m)}</option>)}</select>
        <span className="ml-auto text-sm">Total for {mLabel(month)}: <b className="num text-lg">{money(total)}</b></span>
      </div>
      <section className="card overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="bg-sunk/60 text-xs text-muted"><tr><th className="th text-left">Staff</th><th className="th text-right">Monthly</th><th className="th">Worked</th><th className="th">Late</th><th className="th">Half</th><th className="th">Absent</th><th className="th">Leave</th><th className="th text-right">Trips</th><th className="th text-right">Final</th><th className="th" /></tr></thead>
          <tbody className="divide-y divide-line">
            {rows.map(({ s, r, base, pr }) => (
              <tr key={s.id} className="cursor-pointer hover:bg-sunk/40" onClick={() => setOpen(s)}>
                <td className="px-3 py-2.5"><b>{s.name}</b><div className="text-xs text-muted">{ROLE_LABEL[s.role]}</div></td>
                <td className="num px-3 text-right">{base ? money(base) : <span className="text-bad">Set salary</span>}</td>
                <td className="num px-2 text-center">{r.present}/{r.workingDays}</td>
                <td className="num px-2 text-center text-accent">{r.late}</td><td className="num px-2 text-center">{r.half}</td>
                <td className="num px-2 text-center font-bold text-bad">{r.absent}</td><td className="num px-2 text-center">{r.leave}</td>
                <td className="num px-3 text-right">{r.trips.length ? '+' + money(r.tripPay) : '—'}</td>
                <td className="num px-3 text-right text-base font-bold">{money(r.final)}</td>
                <td className="px-3 text-right">{pr?.paidAt ? <span className="rounded-full bg-ok/15 px-2 py-0.5 text-xs font-bold text-ok">Paid</span> : <span className="text-xs font-semibold text-brand">Open</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <p className="mt-2 text-xs text-muted">Days not marked (no check-in, no leave) count as absent. Fix wrong days on the Attendance page.</p>
      {open && <Detail s={open} month={month} onClose={() => setOpen(null)} />}
      {rules && <RulesModal onClose={() => setRules(false)} />}
    </div>
  )
}

function Detail({ s, month, onClose }: { s: Staff; month: string; onClose: () => void }) {
  const { pay, payroll, att, jobs, settings, saveSalary, savePayroll } = useStore()
  const id = `${s.id}_${month}`
  const saved = payroll.find((p) => p.id === id)
  const [base, setBase] = useState(pay[s.id]?.salary || 0)
  const [pr, setPr] = useState<Payroll>(saved || { id, staffId: s.id, month, advance: 0, bonus: 0, deduction: 0 })
  const r = salaryFor({ staffId: s.id, month, base, att, jobs, rules: settings.rules, payroll: pr })
  const mLabel = new Date(month + '-01').toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
  const save = (paid?: boolean) => {
    if (base !== (pay[s.id]?.salary || 0)) saveSalary(s.id, base)
    savePayroll(paid ? { ...pr, paidAt: new Date().toISOString(), paidAmount: r.final } : pr)
    toast(paid ? `Marked paid: ${money(r.final)}` : 'Saved')
    if (paid) setPr({ ...pr, paidAt: new Date().toISOString(), paidAmount: r.final })
  }
  const line = (t: string, v: number, minus = false) => v ? <><dt>{t}</dt><dd className={`text-right ${minus ? 'text-bad' : 'text-ok'}`}>{minus ? '−' : '+'} {money(v)}</dd></> : null
  return (
    <Modal title={`${s.name} – ${mLabel}`} onClose={onClose} wide>
      <div className="grid gap-5 md:grid-cols-2">
        <div className="space-y-3">
          <Field label="Monthly salary (₹)"><input type="number" className="input" value={base || ''} onChange={(e) => setBase(+e.target.value)} /></Field>
          <div className="grid grid-cols-3 gap-2">
            <Field label="Advance taken"><input type="number" className="input" value={pr.advance || ''} onChange={(e) => setPr({ ...pr, advance: +e.target.value })} /></Field>
            <Field label="Bonus / extra"><input type="number" className="input" value={pr.bonus || ''} onChange={(e) => setPr({ ...pr, bonus: +e.target.value })} /></Field>
            <Field label="Other cut"><input type="number" className="input" value={pr.deduction || ''} onChange={(e) => setPr({ ...pr, deduction: +e.target.value })} /></Field>
          </div>
          <Field label="Note"><input className="input" value={pr.note || ''} onChange={(e) => setPr({ ...pr, note: e.target.value })} /></Field>
          <div className="text-xs text-muted">Days: {r.days.filter((d) => d.status !== 'off' && d.status !== 'future' && d.status !== 'before').map((d) => <span key={d.date} className="mr-1 inline-block">{+d.date.slice(8)}:{d.status === 'missing' ? 'A' : d.status === 'holiday' ? 'H' : ATT_LABEL[d.status as keyof typeof ATT_LABEL]?.[0] || ''}</span>)}</div>
        </div>
        <div id="slip" className="rounded-xl border border-line bg-white p-4 text-[13px] text-[#1b2230]">
          <div className="border-b border-[#d7dce5] pb-2 text-center"><img src="./logo-mark.png" alt="" className="mx-auto mb-1 h-12 w-12" style={{ height: 48, width: 48 }} /><div className="font-bold">{settings.shop}</div><div className="text-xs text-[#6b7280]">{settings.address}</div><div className="mt-1 font-bold">Salary slip – {mLabel}</div></div>
          <div className="mt-2 flex justify-between"><span><b>{s.name}</b> · {ROLE_LABEL[s.role]}</span><span>{r.present + r.half * 0.5}/{r.workingDays} days</span></div>
          <dl className="mt-3 grid grid-cols-[1fr_auto] gap-y-1">
            <dt>Monthly salary</dt><dd className="text-right">{money(base)}</dd>
            {r.before > 0 && <><dt className="text-[#6b7280]">Before CRM start ({r.before} days, paid)</dt><dd /></>}
            {line(`Absent ${r.absent} day(s)`, r.absentCut, true)}
            {line(`Half day ${r.half}`, r.halfCut, true)}
            {line(`Late ${r.late} time(s)`, r.lateCut, true)}
            {line(`Leave beyond ${r.R.paidLeaves} paid (${r.unpaidLeave})`, r.leaveCut, true)}
            {line(`Trips over ${r.R.tripKm} km (${r.trips.length})`, r.tripPay)}
            {line('Bonus / extra', r.bonus)}
            {line('Advance taken', r.advance, true)}
            {line('Other cut', r.deduction, true)}
            <dt className="border-t border-[#d7dce5] pt-1.5 text-base font-bold">Salary to pay</dt><dd className="border-t border-[#d7dce5] pt-1.5 text-right text-base font-bold">{money(r.final)}</dd>
          </dl>
          {pr.note && <p className="mt-2 text-xs">Note: {pr.note}</p>}
          {pr.paidAt && <p className="mt-2 text-xs font-bold text-[#15803d]">Paid on {fmtDateY(pr.paidAt)}</p>}
          {r.pending > 0 && <p className="mt-2 text-xs text-[#b45309]">Month not finished – {r.pending} day(s) still to come.</p>}
        </div>
      </div>
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <button className="btn-light" onClick={() => printSlip()}><Printer size={15} /> Print / PDF slip</button>
        <button className="btn-light" onClick={() => save()}>Save</button>
        {!pr.paidAt && <button className="btn bg-ok text-white" disabled={!base} onClick={() => save(true)}><CheckCircle2 size={15} /> Confirm & mark paid</button>}
      </div>
    </Modal>
  )
}

function printSlip() {
  const el = document.getElementById('slip'); if (!el) return
  const w = window.open('', '_blank'); if (!w) return
  w.document.write(`<html><head><base href="${location.href.split('#')[0].replace(/[^/]*$/, '')}"><title>Salary slip</title><style>body{font-family:Arial,sans-serif;padding:24px;max-width:520px;margin:auto}dl{display:grid;grid-template-columns:1fr auto;row-gap:4px}dd{margin:0;text-align:right}.text-center{text-align:center}.font-bold,b{font-weight:700}.border-t{border-top:1px solid #ccc;padding-top:6px}.flex{display:flex;justify-content:space-between}</style></head><body>${el.innerHTML}<script>window.print()</script></body></html>`)
  w.document.close()
}

function RulesModal({ onClose }: { onClose: () => void }) {
  const { settings, saveSettings } = useStore()
  const [r, setR] = useState<Rules>({ ...DEFAULT_RULES, ...(settings.rules || {}) })
  const n = (k: keyof Rules) => ({ value: r[k], onChange: (e: React.ChangeEvent<HTMLInputElement>) => setR({ ...r, [k]: +e.target.value }) })
  return (
    <Modal title="Salary rules" onClose={onClose}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Late: how many late days = half day cut"><input type="number" min={1} className="input" {...n('latesPerHalfDay')} /></Field>
        <Field label="Or fixed cut per late (₹)" hint="If more than 0, this is used instead"><input type="number" className="input" {...n('latePenalty')} /></Field>
        <Field label="Half day if worked less than (hours)"><input type="number" className="input" {...n('halfDayHours')} /></Field>
        <Field label="Paid leave per month (days)"><input type="number" className="input" {...n('paidLeaves')} /></Field>
        <Field label="Trip allowance above (km)"><input type="number" className="input" {...n('tripKm')} /></Field>
        <Field label="Trip allowance amount (₹)"><input type="number" className="input" {...n('tripAmount')} /></Field>
        <Field label="Attendance counted from" hint="Days before this date are paid as present"><input type="date" className="input" value={r.startDate || ''} onChange={(e) => setR({ ...r, startDate: e.target.value || undefined })} /></Field>
        <Field label="Weekly off day"><select className="input" value={r.weekOff} onChange={(e) => setR({ ...r, weekOff: +e.target.value })}>{['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((d, i) => <option key={d} value={i}>{d}</option>)}</select></Field>
      </div>
      <div className="mt-5 flex justify-end gap-2"><button className="btn-light" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={() => { saveSettings({ rules: r }); onClose(); toast('Rules saved') }}>Save</button></div>
    </Modal>
  )
}
