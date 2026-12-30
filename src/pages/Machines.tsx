import { useState } from 'react'
import { MessageCircle, Plus, ShieldCheck, Wrench, AlarmClock, ShieldAlert, BadgeCheck } from 'lucide-react'
import { useStore } from '../store'
import { Confirm, Empty, Field, Header, Modal, Stat, toast } from '../components/ui'
import { go } from '../router'
import { cleanPhone, dayKey, fmtDateY, fmtPhone, uid, waLink, type Asset } from '../lib'

const daysTo = (d?: string) => (d ? Math.ceil((new Date(d + 'T23:59:59').getTime() - Date.now()) / 86400000) : -9999)
export function cover(a: Asset) {
  const w = daysTo(a.warrantyEnd), m = daysTo(a.amcEnd)
  if (m >= 0) return { label: 'AMC till ' + fmtDateY(a.amcEnd!), tone: 'bg-[#2563eb]/10 text-[#2563eb]', left: m, kind: 'amc' as const }
  if (w >= 0) return { label: 'Warranty till ' + fmtDateY(a.warrantyEnd), tone: w <= 30 ? 'bg-accent/15 text-accent' : 'bg-ok/15 text-ok', left: w, kind: 'warranty' as const }
  return { label: 'No cover (ended ' + fmtDateY(a.amcEnd && a.amcEnd > a.warrantyEnd ? a.amcEnd : a.warrantyEnd) + ')', tone: 'bg-bad/10 text-bad', left: -1, kind: 'none' as const }
}

export default function Machines() {
  const { assets, saveAsset, removeAsset, settings, me } = useStore()
  const [tab, setTab] = useState<'soon' | 'all' | 'none'>('soon')
  const [q, setQ] = useState('')
  const [edit, setEdit] = useState<Asset | null>(null)
  const [del, setDel] = useState<Asset | null>(null)
  const soon = assets.filter((a) => { const c = cover(a); return c.left >= 0 && c.left <= 30 })
  const none = assets.filter((a) => cover(a).kind === 'none')
  const list = (tab === 'soon' ? soon : tab === 'none' ? none : assets)
    .filter((a) => !q || [a.name, a.machine, a.place, a.phone, a.serial].join(' ').toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => cover(a).left - cover(b).left)
  const msg = (a: Asset) => {
    const c = cover(a)
    return `Dear ${a.name},\nThis is ${settings.shop}. ${c.kind === 'none' ? `The warranty for your ${a.machine} has ended.` : `The ${c.kind === 'amc' ? 'AMC' : 'free warranty'} for your ${a.machine} ends on ${c.label.split(' till ')[1]}.`} To keep it running well with regular service and quick repairs, you can take our AMC / extended warranty (support up to 3 years).\nReply to this message or call ${fmtPhone(settings.phone)} for details. Thank you!`
  }
  return (
    <div className="mx-auto max-w-5xl">
      <Header title="Warranty & AMC" sub="Every machine sold, with its warranty. Call customers before cover ends and sell an AMC." actions={<button className="btn-primary" onClick={() => setEdit({ id: uid('m'), name: '', phone: '', machine: '', installedAt: new Date().toISOString(), warrantyEnd: dayKey(new Date(Date.now() + 365 * 86400000)) })}><Plus size={16} /> Add machine</button>} />
      <div className="rise mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={ShieldCheck} label="Under warranty" value={assets.filter((a) => cover(a).kind === 'warranty').length} tone="ok" hint={`${assets.length} machines in total`} onClick={() => setTab('all')} />
        <Stat icon={BadgeCheck} label="Active AMC" value={assets.filter((a) => cover(a).kind === 'amc').length} tone="brand" onClick={() => setTab('all')} />
        <Stat icon={AlarmClock} label="Ending within 30 days" value={soon.length} tone={soon.length ? 'accent' : 'ok'} hint="Good time to offer AMC" onClick={() => setTab('soon')} />
        <Stat icon={ShieldAlert} label="No coverage" value={none.length} tone={none.length ? 'bad' : 'ok'} onClick={() => setTab('none')} />
      </div>
      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        <button className={`chip ${tab === 'soon' ? 'chip-on' : ''}`} onClick={() => setTab('soon')}>Ending soon</button>
        <button className={`chip ${tab === 'none' ? 'chip-on' : ''}`} onClick={() => setTab('none')}>No cover</button>
        <button className={`chip ${tab === 'all' ? 'chip-on' : ''}`} onClick={() => setTab('all')}>All</button>
        <input className="input ml-auto max-w-xs py-1.5" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search machines" />
      </div>
      <section className="card divide-y divide-line">
        {list.map((a) => {
          const c = cover(a)
          return (
            <div key={a.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <ShieldCheck size={20} className="text-brand" />
              <button className="min-w-[210px] flex-1 text-left" onClick={() => setEdit(a)}>
                <div className="font-bold">{a.machine}{a.serial ? <span className="font-normal text-muted"> · S/N {a.serial}</span> : ''}</div>
                <div className="text-sm">{a.name}{a.place ? ' · ' + a.place : ''} <span className="text-muted">· {fmtPhone(a.phone)}</span></div>
                <div className="text-xs text-muted">Installed {fmtDateY(a.installedAt)}</div>
              </button>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${c.tone}`}>{c.label}</span>
              <div className="flex gap-1.5">
                {a.phone && <a className="btn-light px-3" href={waLink(a.phone, msg(a))} target="_blank" rel="noreferrer" aria-label="Offer AMC on WhatsApp"><MessageCircle size={15} /></a>}
                <button className="btn-light px-3" onClick={() => go('job-new-' + (a.customerId || ''))} aria-label="Create service job"><Wrench size={15} /></button>
              </div>
            </div>
          )
        })}
        {!list.length && <Empty>{tab === 'soon' ? 'No warranty or AMC ending in the next 30 days.' : 'No machines here yet. Machines are added automatically when a delivery or installation job of an order is finished, or add one with “Add machine”.'}</Empty>}
      </section>
      {edit && (
        <Modal title={edit.machine ? 'Machine' : 'Add machine'} onClose={() => setEdit(null)}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Machine" className="sm:col-span-2"><input className="input" value={edit.machine} onChange={(e) => setEdit({ ...edit, machine: e.target.value })} /></Field>
            <Field label="Serial number"><input className="input" value={edit.serial || ''} onChange={(e) => setEdit({ ...edit, serial: e.target.value })} /></Field>
            <Field label="Customer / shop"><input className="input" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></Field>
            <Field label="Phone"><input className="input" value={edit.phone} onChange={(e) => setEdit({ ...edit, phone: cleanPhone(e.target.value) })} /></Field>
            <Field label="Place"><input className="input" value={edit.place || ''} onChange={(e) => setEdit({ ...edit, place: e.target.value })} /></Field>
            <Field label="Installed on"><input type="date" className="input" value={dayKey(edit.installedAt)} onChange={(e) => e.target.value && setEdit({ ...edit, installedAt: new Date(e.target.value).toISOString() })} /></Field>
            <Field label="Free warranty till"><input type="date" className="input" value={edit.warrantyEnd} onChange={(e) => setEdit({ ...edit, warrantyEnd: e.target.value })} /></Field>
            <Field label="AMC / extended warranty till" hint="Fill this when the customer takes an AMC"><input type="date" className="input" value={edit.amcEnd || ''} onChange={(e) => setEdit({ ...edit, amcEnd: e.target.value || undefined })} /></Field>
            <Field label="Notes" className="sm:col-span-2"><input className="input" value={edit.notes || ''} onChange={(e) => setEdit({ ...edit, notes: e.target.value })} /></Field>
          </div>
          <div className="mt-5 flex justify-between gap-2">
            {(me.role === 'owner' || me.role === 'manager') && assets.some((x) => x.id === edit.id) ? <button className="btn-light text-bad" onClick={() => { setDel(edit); setEdit(null) }}>Delete</button> : <span />}
            <div className="flex gap-2"><button className="btn-light" onClick={() => setEdit(null)}>Cancel</button><button className="btn-primary" disabled={!edit.machine || !edit.name} onClick={() => { saveAsset(edit); setEdit(null); toast('Saved') }}>Save</button></div>
          </div>
        </Modal>
      )}
      {del && <Confirm text={`Delete ${del.machine} of ${del.name}?`} yes="Delete" danger onClose={() => setDel(null)} onYes={() => { removeAsset(del.id); toast('Deleted') }} />}
    </div>
  )
}
