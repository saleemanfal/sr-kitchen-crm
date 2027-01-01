import { useState, type ReactNode } from 'react'
import { AlarmClock, ChevronRight, MessageCircle, Phone, MessagesSquare, Store, PhoneOff, CheckCircle2, Star, Trophy, ThumbsDown, FileText, ClipboardCheck } from 'lucide-react'
import { Field, Modal, SourceIcon, StatusPill, toast } from './ui'
import { useStore } from '../store'
import { go } from '../router'
import { LOST_REASONS, SOURCE_LABEL, ago, cleanPhone, fmtPhone, fmtWhen, isOverdue, lastNote, telLink, toLocalInput, waiting, type Channel, type Lead, type Source, type Status, isBoss } from '../lib'

const at = (f: (d: Date) => void) => { const d = new Date(); f(d); return d.toISOString() }
const QUICK: [string, () => string][] = [
  ['In 2 hours', () => at((d) => d.setHours(d.getHours() + 2))],
  ['Tomorrow 11 AM', () => at((d) => { d.setDate(d.getDate() + 1); d.setHours(11, 0, 0, 0) })],
  ['In 3 days', () => at((d) => { d.setDate(d.getDate() + 3); d.setHours(11, 0, 0, 0) })],
  ['Next week', () => at((d) => { d.setDate(d.getDate() + 7); d.setHours(11, 0, 0, 0) })],
]

/** After talking to a customer, staff must save what happened and when to follow up. */
export function UpdateModal({ lead, onClose }: { lead: Lead; onClose: () => void }) {
  const { update, meId } = useStore()
  const [channel, setChannel] = useState<Channel>('whatsapp')
  const [status, setStatus] = useState<Status | null>(null)
  const [note, setNote] = useState('')
  const [next, setNext] = useState('')
  const [reason, setReason] = useState('')
  const [err, setErr] = useState('')
  const closed = status === 'won' || status === 'lost'
  const save = () => {
    if (!status) return setErr('Choose where this customer stands now.')
    if (status === 'lost' && !reason) return setErr('Choose why it was lost.')
    if (channel !== 'no_reply' && !note.trim() && !closed) return setErr('Write a short note – what did the customer say?')
    if (!closed && !next) return setErr('Set the next follow-up date and time.')
    update(lead.id, { channel, status, note: note || undefined, nextAt: closed ? undefined : new Date(next).toISOString(), lostReason: reason || undefined }, meId!)
    toast(closed ? 'Saved' : 'Saved · next follow-up ' + fmtWhen(new Date(next).toISOString()))
    onClose()
  }
  const C: [Channel, string, typeof Phone][] = [['whatsapp', 'WhatsApp chat', MessagesSquare], ['call', 'Phone call', Phone], ['visit', 'Shop / site visit', Store], ['no_reply', 'No reply', PhoneOff]]
  const S: [Status, string, typeof Phone][] = [['talking', 'Still talking', MessagesSquare], ['interested', 'Interested', Star], ['quote_sent', 'Quotation sent', FileText], ['won', 'Order confirmed', Trophy], ['lost', 'Lost', ThumbsDown]]
  return (
    <Modal title={`Update – ${lead.name}`} onClose={onClose}>
      <div className="label">1. How did you talk?</div>
      <div className="grid grid-cols-2 gap-2">
        {C.map(([k, t, I]) => <button key={k} onClick={() => { setChannel(k); setErr('') }} className={`btn justify-start border ${channel === k ? 'border-brand bg-brand text-white' : 'border-line bg-card hover:bg-sunk'}`}><I size={16} />{t}</button>)}
      </div>
      <div className="label mt-4">2. Where does the customer stand now?</div>
      <div className="grid grid-cols-2 gap-2">
        {S.map(([k, t, I]) => <button key={k} onClick={() => { setStatus(k); setErr('') }} className={`btn justify-start border ${status === k ? (k === 'lost' ? 'border-bad bg-bad text-white' : k === 'won' ? 'border-ok bg-ok text-white' : 'border-brand bg-brand text-white') : 'border-line bg-card hover:bg-sunk'}`}><I size={16} />{t}</button>)}
      </div>
      {status === 'lost' && <label className="mt-4 block"><span className="label">Why lost?</span><select className="input" value={reason} onChange={(e) => setReason(e.target.value)}><option value="">Choose a reason…</option>{LOST_REASONS.map((r) => <option key={r}>{r}</option>)}</select></label>}
      <label className="mt-4 block"><span className="label">3. Note {channel !== 'no_reply' && !closed ? '(required)' : '(optional)'}</span>
        <textarea className="input min-h-[70px]" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Eg: Wants 2-deck gas oven, will visit shop on Saturday with partner." /></label>
      {!closed && (
        <div className="mt-4">
          <span className="label">Next follow-up (required)</span>
          <div className="mb-2 flex flex-wrap gap-1.5">{QUICK.map(([t, f]) => { const v = toLocalInput(f()); return <button key={t} onClick={() => { setNext(v); setErr('') }} className={`chip ${next === v ? 'chip-on' : ''}`}>{t}</button> })}</div>
          <input type="datetime-local" className="input" value={next} onChange={(e) => setNext(e.target.value)} aria-label="Next follow-up" />
        </div>
      )}
      {err && <p className="mt-3 rounded-lg bg-bad/10 px-3 py-2 text-sm font-semibold text-bad">{err}</p>}
      <div className="mt-5 flex justify-end gap-2"><button className="btn-light" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={save}><CheckCircle2 size={16} /> Save update</button></div>
    </Modal>
  )
}

export function useLeadActions() {
  const [upd, setUpd] = useState<Lead | null>(null)
  return { update: setUpd, modals: upd ? <UpdateModal lead={upd} onClose={() => setUpd(null)} /> : null }
}

export function LeadCard({ lead, a, extra }: { lead: Lead; a: ReturnType<typeof useLeadActions>; extra?: ReactNode }) {
  const { name, me } = useStore()
  const late = isOverdue(lead)
  const w = waiting(lead)
  const note = lastNote(lead)
  const lastMsg = lead.msgs[lead.msgs.length - 1]
  return (
    <div className={`card relative overflow-hidden p-4 transition hover:shadow-lift ${late || w ? 'border-bad/25' : ''}`}>
      {(late || w) && <span className="absolute inset-y-0 left-0 w-1 bg-bad" />}
      <button onClick={() => go('lead-' + lead.id)} className="flex w-full items-start gap-3 text-left">
        <SourceIcon source={lead.source} size={14} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1"><span className="font-bold">{lead.name}</span>{lead.business && <span className="text-sm text-muted">· {lead.business}</span>}<StatusPill status={lead.status} /></div>
          <div className="mt-0.5 truncate text-xs text-muted">{fmtPhone(lead.phone)}{lead.interest ? ' · ' + lead.interest : ''}{lead.place ? ' · ' + lead.place : ''}{isBoss(me.role) ? ' · ' + name(lead.assignedTo) : ''}</div>
          {w ? <div className="mt-1.5 line-clamp-2 text-sm"><b className="text-wa">💬</b> “{w.text}”</div> : note ? <div className="mt-1.5 line-clamp-2 text-sm">“{note}”</div> : lastMsg ? <div className="mt-1.5 line-clamp-1 text-sm text-muted">“{lastMsg.text}”</div> : null}
          <div className="mt-1.5 flex flex-wrap gap-x-3 text-xs font-semibold">
            {w && <span className="text-bad">Waiting for reply · {ago(w.at).replace(' ago', '')}</span>}
            {!w && lead.nextAt && <span className={`inline-flex items-center gap-1 ${late ? 'text-bad' : 'text-violet'}`}><AlarmClock size={13} />{late ? 'Late · was due ' : 'Follow up '}{fmtWhen(lead.nextAt)}</span>}
            {extra}
          </div>
        </div>
        <ChevronRight size={18} className="mt-1 shrink-0 text-muted" />
      </button>
      <div className="mt-3.5 grid grid-cols-3 gap-2 sm:flex">
        {lead.phone ? <a href={telLink(lead.phone)} className="btn-call" aria-label={`Call ${lead.name}`}><Phone size={16} /> Call</a> : <span className="btn-light pointer-events-none opacity-40"><Phone size={16} /> No number</span>}
        <button onClick={() => go('inbox-' + lead.id)} className="btn-wa"><MessageCircle size={16} /> {w ? 'Reply' : lead.channel === 'ig' ? 'Instagram' : lead.channel === 'fb' ? 'Messenger' : 'WhatsApp'}</button>
        <button onClick={() => a.update(lead)} className="btn-light"><ClipboardCheck size={16} /> Update</button>
      </div>
    </div>
  )
}

export function LeadForm({ lead, onClose }: { lead?: Lead; onClose: () => void }) {
  const { staff, me, meId, addLeads, editLead, findByPhone } = useStore()
  const [f, setF] = useState({ name: lead?.name || '', phone: lead?.phone || '', place: lead?.place || '', business: lead?.business || '', interest: lead?.interest || '', source: lead?.source || ('walkin' as Source), assignedTo: lead?.assignedTo || (me.role === 'sales' ? me.id : ''), note: '' })
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })
  const dupe = cleanPhone(f.phone).length === 10 ? findByPhone(f.phone) : undefined
  const isDupe = dupe && dupe.id !== lead?.id
  const ok = f.name.trim() && (cleanPhone(f.phone).length === 10 || (!!lead?.channel && !f.phone.trim())) && !isDupe
  const save = () => {
    if (!ok) return
    if (lead) { editLead(lead.id, { name: f.name, phone: cleanPhone(f.phone), place: f.place, business: f.business, interest: f.interest, source: f.source }, meId!); toast('Saved') }
    else { const r = addLeads([{ ...f, assignedTo: f.assignedTo || undefined, note: f.note || undefined }], meId!); toast('Lead added'); if (r.added[0]) go('lead-' + r.added[0].id) }
    onClose()
  }
  return (
    <Modal title={lead ? 'Edit lead' : 'Add a lead'} onClose={onClose}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Name"><input className="input" value={f.name} onChange={set('name')} autoFocus /></Field>
        <Field label="Phone (WhatsApp)"><input className="input" inputMode="tel" value={f.phone} onChange={set('phone')} /></Field>
        {isDupe && <div className="rounded-lg bg-warn/15 px-3 py-2 text-sm sm:col-span-2">Already in the CRM: <button className="font-bold underline" onClick={() => { onClose(); go('lead-' + dupe!.id) }}>{dupe!.name}</button></div>}
        <Field label="Shop / business name"><input className="input" value={f.business} onChange={set('business')} placeholder="Eg: Royal Bakery" /></Field>
        <Field label="Place"><input className="input" value={f.place} onChange={set('place')} /></Field>
        <Field label="Looking for"><input className="input" value={f.interest} onChange={set('interest')} placeholder="Eg: deck oven, full bakery setup" /></Field>
        <Field label="Where did this lead come from?"><select className="input" value={f.source} onChange={set('source')}>{Object.entries(SOURCE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        {!lead && me.role !== 'sales' && <Field label="Give to"><select className="input" value={f.assignedTo} onChange={set('assignedTo')}><option value="">Auto (next in turn)</option>{staff.filter((s) => s.role === 'sales' && s.active).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>}
        {!lead && <Field label="First note (optional)" className="sm:col-span-2"><input className="input" value={f.note} onChange={set('note')} /></Field>}
      </div>
      <div className="mt-5 flex justify-end gap-2"><button className="btn-light" onClick={onClose}>Cancel</button><button className="btn-primary" disabled={!ok} onClick={save}>{lead ? 'Save' : 'Add lead'}</button></div>
    </Modal>
  )
}
