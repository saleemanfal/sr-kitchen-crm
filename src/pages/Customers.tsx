import { useState } from 'react'
import { FileText, FileUp, MessageCircle, Phone, Plus, Search } from 'lucide-react'
import { useStore } from '../store'
import { Empty, Field, Header, Modal, toast } from '../components/ui'
import QuoteView from '../components/QuoteView'
import { go } from '../router'
import { Q_LABEL, Q_TONE, cleanPhone, fmtDateY, fmtPhone, qTotals, rupee, telLink, uid, waLink, type Customer, type Quote } from '../lib'

export default function Customers() {
  const { customers, quotes, saveCustomer, importCustomers } = useStore()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<Customer | null>(null)
  const [edit, setEdit] = useState<Customer | null>(null)
  const [imp, setImp] = useState(false)
  const bought = (c: Customer) => quotes.filter((x) => x.customerId === c.id && x.status === 'accepted').reduce((a, x) => a + qTotals(x).total, 0)
  const list = customers.filter((c) => !q || [c.name, c.business, c.place].some((x) => x.toLowerCase().includes(q.toLowerCase())) || c.phone.includes(q))
  return (
    <div>
      <Header title="Customers" sub={`${customers.length} customers`} actions={<>
        <button className="btn-light" onClick={() => setImp(true)}><FileUp size={16} /> Import Excel</button>
        <button className="btn-primary" onClick={() => setEdit({ id: uid('c'), name: '', business: '', phone: '', place: '', since: new Date().toISOString().slice(0, 10) })}><Plus size={16} /> Add customer</button>
      </>} />
      <label className="relative mb-4 block sm:w-80"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" /><input className="input pl-9" placeholder="Search shop, name, place, phone" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search customers" /></label>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((c) => (
          <button key={c.id} onClick={() => setOpen(c)} className="card p-3.5 text-left transition hover:border-brand">
            <div className="flex items-start justify-between gap-2"><div className="min-w-0"><div className="truncate font-bold">{c.business}</div><div className="text-sm text-muted">{c.name} · {c.place}</div></div>{c.leadId && <span className="shrink-0 rounded-full bg-ok/15 px-2 py-0.5 text-[11px] font-bold text-ok">New</span>}</div>
            <div className="mt-2 flex justify-between text-xs text-muted"><span>{fmtPhone(c.phone)}</span><span>{bought(c) ? 'Bought ' + rupee(bought(c)) : 'Since ' + fmtDateY(c.since)}</span></div>
          </button>
        ))}
      </div>
      {!list.length && <div className="card"><Empty>No customers match.</Empty></div>}
      {open && <CustomerModal c={open} onClose={() => setOpen(null)} onEdit={() => { setEdit(open); setOpen(null) }} />}
      {edit && (
        <Modal title={edit.business ? 'Edit customer' : 'Add customer'} onClose={() => setEdit(null)}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Shop / business"><input className="input" value={edit.business} onChange={(e) => setEdit({ ...edit, business: e.target.value })} /></Field>
            <Field label="Contact person"><input className="input" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></Field>
            <Field label="Phone"><input className="input" value={edit.phone} onChange={(e) => setEdit({ ...edit, phone: e.target.value })} /></Field>
            <Field label="Place"><input className="input" value={edit.place} onChange={(e) => setEdit({ ...edit, place: e.target.value })} /></Field>
            <Field label="Notes" className="sm:col-span-2"><input className="input" value={edit.notes || ''} onChange={(e) => setEdit({ ...edit, notes: e.target.value })} placeholder="Eg: Has 2 deck ovens from us, service due in March" /></Field>
          </div>
          <div className="mt-5 flex justify-end gap-2"><button className="btn-light" onClick={() => setEdit(null)}>Cancel</button><button className="btn-primary" disabled={!edit.business || cleanPhone(edit.phone).length !== 10} onClick={() => { saveCustomer({ ...edit, phone: cleanPhone(edit.phone) }); setEdit(null); toast('Saved') }}>Save</button></div>
        </Modal>
      )}
      {imp && <ImportModal onClose={() => setImp(false)} onImport={(rows) => { const r = importCustomers(rows); toast(`${r.added} customers added · ${r.skipped} skipped (duplicate or no phone)`); setImp(false) }} />}
    </div>
  )
}

function CustomerModal({ c, onClose, onEdit }: { c: Customer; onClose: () => void; onEdit: () => void }) {
  const { quotes, settings, name } = useStore()
  const [view, setView] = useState<Quote | null>(null)
  const cq = quotes.filter((x) => x.customerId === c.id)
  return (
    <Modal title={c.business} onClose={onClose}>
      <div className="text-sm"><b>{c.name}</b> · {fmtPhone(c.phone)} · {c.place}</div>
      <div className="text-xs text-muted">Customer since {fmtDateY(c.since)}</div>
      {c.notes && <p className="mt-2 rounded-lg bg-sunk px-3 py-2 text-sm">{c.notes}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <a className="btn-wa" href={waLink(c.phone, `Hi ${c.name}, greetings from ${settings.shop}!`)} target="_blank" rel="noreferrer"><MessageCircle size={16} /> WhatsApp</a>
        <a className="btn-light" href={telLink(c.phone)}><Phone size={16} /> Call</a>
        <button className="btn-primary" onClick={() => { onClose(); go('quote-new-' + c.id) }}><FileText size={16} /> New quotation</button>
        <button className="btn-light" onClick={onEdit}>Edit</button>
      </div>
      <h3 className="mb-2 mt-5 font-bold">Quotations & orders</h3>
      {cq.length ? <ul className="space-y-2">{cq.map((q) => <li key={q.id}><button className="flex w-full items-center justify-between gap-2 rounded-lg border border-line p-2.5 text-left hover:bg-sunk/60" onClick={() => setView(q)}><div><div className="text-sm font-bold">{q.no} · {rupee(qTotals(q).total)}</div><div className="text-xs text-muted">{fmtDateY(q.createdAt)} · {name(q.by)}</div></div><span className={`rounded-full px-2 py-0.5 text-xs font-bold ${Q_TONE[q.status]}`}>{Q_LABEL[q.status]}</span></button></li>)}</ul> : <p className="text-sm text-muted">No quotations in the CRM yet.</p>}
      {view && <QuoteView q={view} onClose={() => setView(null)} />}
    </Modal>
  )
}

type XL = { read: (b: ArrayBuffer) => { SheetNames: string[]; Sheets: Record<string, unknown> }; utils: { sheet_to_json: <T>(s: unknown, o: object) => T[] } }
/** Excel reader is loaded from a public CDN only when someone imports a file, so the app stays small. */
function loadXlsx(): Promise<XL> {
  const w = window as unknown as { XLSX?: XL }
  if (w.XLSX) return Promise.resolve(w.XLSX)
  return new Promise((ok, fail) => {
    const s = document.createElement('script')
    s.src = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js'
    s.onload = () => (w.XLSX ? ok(w.XLSX) : fail(new Error('no xlsx')))
    s.onerror = fail
    document.head.appendChild(s)
  })
}

function ImportModal({ onClose, onImport }: { onClose: () => void; onImport: (rows: Omit<Customer, 'id' | 'since'>[]) => void }) {
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const parse = (rows: string[][]) => {
    const body = rows.filter((r) => r.some((x) => String(x || '').trim()))
    const head = body[0].map((h) => String(h).toLowerCase())
    const hasHead = head.some((h) => /name|shop|phone|mobile/.test(h))
    const idx = (re: RegExp, d: number) => { const i = head.findIndex((h) => re.test(h)); return hasHead && i >= 0 ? i : d }
    const [ib, in_, ip, il] = [idx(/shop|business|company/, 0), idx(/contact|person|^name/, 1), idx(/phone|mobile|number/, 2), idx(/place|city|location/, 3)]
    return (hasHead ? body.slice(1) : body).map((r) => ({ business: String(r[ib] || '').trim(), name: String(r[in_] || '').trim(), phone: String(r[ip] || ''), place: String(r[il] || '').trim() }))
  }
  const file = async (f: File) => {
    setBusy(true)
    try { const X = await loadXlsx(); const wb = X.read(await f.arrayBuffer()); onImport(parse(X.utils.sheet_to_json<string[]>(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: false }))) } catch { toast('Could not read this file') } finally { setBusy(false) }
  }
  return (
    <Modal title="Import customers" onClose={onClose}>
      <p className="mb-3 text-sm text-muted">Columns: Shop name, Contact person, Phone, Place. Duplicate phone numbers are skipped.</p>
      <label className="card flex cursor-pointer flex-col items-center gap-1 border-dashed p-6 text-center hover:border-brand"><FileUp className="text-brand" /><b>{busy ? 'Reading…' : 'Choose Excel / CSV file'}</b><input type="file" accept=".xlsx,.xls,.csv" className="sr-only" onChange={(e) => e.target.files?.[0] && file(e.target.files[0])} /></label>
      <div className="mt-3 text-center text-xs text-muted">or paste rows from Excel</div>
      <textarea className="input mt-2 min-h-[90px] font-mono text-xs" value={text} onChange={(e) => setText(e.target.value)} placeholder={'Shop\tContact\tPhone\tPlace\nBread Basket\tRafeeq\t9847011122\tTirur'} aria-label="Paste rows" />
      <div className="mt-3 flex justify-end gap-2"><button className="btn-light" onClick={() => setText('Shop\tContact\tPhone\tPlace\nBread Basket\tRafeeq\t9847011122\tTirur\nHotel Sagar\tUnni\t9847011133\tKannur')}>Fill sample</button><button className="btn-primary" disabled={!text.trim()} onClick={() => onImport(parse(text.split(/\r?\n/).map((l) => l.split(l.includes('\t') ? '\t' : ','))))}>Import</button></div>
    </Modal>
  )
}
