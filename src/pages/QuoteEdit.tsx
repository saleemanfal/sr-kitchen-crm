import { useState } from 'react'
import { ArrowLeft, Eye, Plus, Save, Trash2 } from 'lucide-react'
import { useStore } from '../store'
import { Field, Header, toast } from '../components/ui'
import QuoteView from '../components/QuoteView'
import { go } from '../router'
import { money, qTotals, rupee, type QItem, type Quote } from '../lib'

/** route: quote-new, quote-new-l123 (from a lead), quote-new-c5 (for a customer) or quote-q1042 (edit) */
export default function QuoteEdit({ param }: { param: string }) {
  const { quotes, leads, customers, products, meId, saveQuote } = useStore()
  const [q, setQ] = useState<Quote>(() => {
    const ex = quotes.find((x) => x.id === param)
    if (ex) return ex
    const id = param.replace('new-', '')
    const l = leads.find((x) => x.id === id)
    const c = customers.find((x) => x.id === id) || (l?.customerId ? customers.find((x) => x.id === l.customerId) : undefined)
    return {
      id: '', no: '', version: 1, leadId: l?.id, customerId: c?.id, to: l ? `${l.name}${l.business ? ' – ' + l.business : ''}` : c ? `${c.name} – ${c.business}` : '',
      phone: l?.phone || c?.phone || '', place: l?.place || c?.place, items: [], discount: 0, transport: 0, installation: 0,
      status: 'draft', createdAt: new Date().toISOString(), by: meId!, validDays: 15,
    }
  })
  const [view, setView] = useState<Quote | null>(null)
  const [pick, setPick] = useState('')
  const t = qTotals(q)
  const setItem = (i: number, p: Partial<QItem>) => setQ({ ...q, items: q.items.map((x, k) => (k === i ? { ...x, ...p } : x)) })
  const add = (pid: string) => {
    const p = products.find((x) => x.id === pid); if (!p) return
    const ex = q.items.findIndex((x) => x.productId === pid)
    if (ex >= 0) setItem(ex, { qty: q.items[ex].qty + 1 })
    else setQ({ ...q, items: [...q.items, { productId: p.id, name: p.name, qty: 1, price: p.price, gst: p.gst, hsn: p.hsn }] })
    setPick('')
  }
  const ok = q.to.trim() && q.phone.replace(/\D/g, '').length >= 10 && q.items.length > 0
  const [busy, setBusy] = useState(false)
  const save = async (preview: boolean) => {
    if (!ok) return toast('Add customer name, phone and at least one item')
    setBusy(true)
    try {
      const s = await saveQuote({ ...q, createdAt: q.status === 'draft' ? new Date().toISOString() : q.createdAt }, meId!)
      setQ(s)
      if (preview) setView(s); else toast('Draft saved · No. ' + s.no)
    } catch { /* message already shown */ } finally { setBusy(false) }
  }
  const cats = [...new Set(products.map((p) => p.category))]

  return (
    <div className="mx-auto max-w-5xl">
      <button onClick={() => (history.length > 1 ? history.back() : go('quotes'))} className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink"><ArrowLeft size={16} /> Back</button>
      <Header title={q.no ? `Quotation No. ${q.no}${q.version > 1 ? ' v' + q.version : ''}` : 'New quotation'} sub="Pick products from the list – CGST, SGST and total are worked out automatically." />
      <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
        <div className="space-y-4">
          <section className="card grid gap-3 p-4 sm:grid-cols-3">
            <Field label="Customer / shop" className="sm:col-span-3"><input className="input" value={q.to} onChange={(e) => setQ({ ...q, to: e.target.value })} placeholder="Eg: Choco Crush India" /></Field>
            <Field label="Phone (WhatsApp)"><input className="input" inputMode="tel" value={q.phone} onChange={(e) => setQ({ ...q, phone: e.target.value })} /></Field>
            <Field label="Place"><input className="input" value={q.place || ''} onChange={(e) => setQ({ ...q, place: e.target.value })} /></Field>
            <Field label="Valid for"><select className="input" value={q.validDays} onChange={(e) => setQ({ ...q, validDays: +e.target.value })}>{[7, 15, 30].map((d) => <option key={d} value={d}>{d} days</option>)}</select></Field>
            <Field label="Billing address" className="sm:col-span-2"><input className="input" value={q.address || ''} onChange={(e) => setQ({ ...q, address: e.target.value })} placeholder="Building, road" /></Field>
            <Field label="Customer GSTIN (optional)"><input className="input" value={q.gstin || ''} onChange={(e) => setQ({ ...q, gstin: e.target.value.toUpperCase() })} /></Field>
            <Field label="Shipped to (if different)" className="sm:col-span-2"><input className="input" value={q.shipTo || ''} onChange={(e) => setQ({ ...q, shipTo: e.target.value })} /></Field>
            <Field label="Delivery date"><input type="date" className="input" value={q.delivery || ''} onChange={(e) => setQ({ ...q, delivery: e.target.value || undefined })} /></Field>
          </section>

          <section className="card">
            <div className="border-b border-line p-3">
              <select className="input" value={pick} onChange={(e) => add(e.target.value)} aria-label="Add a machine">
                <option value="">+ Add a product…</option>
                {cats.map((c) => <optgroup key={c} label={c}>{products.filter((p) => p.category === c).map((p) => <option key={p.id} value={p.id}>{p.name} – {rupee(p.price)}</option>)}</optgroup>)}
              </select>
            </div>
            {q.items.length ? (
              <div className="divide-y divide-line">
                {q.items.map((i, k) => (
                  <div key={k} className="grid grid-cols-[72px_1fr_auto_auto] items-end gap-2 p-3 sm:grid-cols-[1fr_80px_120px_110px_auto] sm:items-center">
                    <div className="col-span-4 sm:col-span-1"><div className="font-semibold">{i.name}</div><div className="text-xs text-muted">HSN {i.hsn} · GST {i.gst}%</div></div>
                    <label className="text-xs text-muted sm:text-[0px]">Qty<input className="input mt-0.5 py-1.5 text-center" type="number" min={1} value={i.qty} onChange={(e) => setItem(k, { qty: Math.max(1, +e.target.value) })} aria-label="Quantity" /></label>
                    <label className="text-xs text-muted sm:text-[0px]">Rate<input className="input mt-0.5 py-1.5 text-right" type="number" value={i.price} onChange={(e) => setItem(k, { price: +e.target.value })} aria-label="Rate" /></label>
                    <div className="num pb-2 text-right font-bold sm:pb-0">{rupee(i.qty * i.price)}</div>
                    <button className="grid h-9 w-9 place-items-center rounded-lg text-muted hover:bg-bad/10 hover:text-bad" onClick={() => setQ({ ...q, items: q.items.filter((_, x) => x !== k) })} aria-label={`Remove ${i.name}`}><Trash2 size={16} /></button>
                  </div>
                ))}
              </div>
            ) : <p className="p-6 text-center text-sm text-muted">No items yet. Add machines from the list above.</p>}
            <button className="m-3 inline-flex items-center gap-1 text-sm font-semibold text-brand" onClick={() => setQ({ ...q, items: [...q.items, { productId: 'custom', name: 'Custom item', qty: 1, price: 0, gst: 18, hsn: '' }] })}><Plus size={15} /> Custom item</button>
          </section>

          <section className="card grid gap-3 p-4 sm:grid-cols-3">
            <Field label="Discount (₹)"><input className="input" type="number" value={q.discount} onChange={(e) => setQ({ ...q, discount: +e.target.value })} /></Field>
            <Field label="Transport (₹)"><input className="input" type="number" value={q.transport} onChange={(e) => setQ({ ...q, transport: +e.target.value })} /></Field>
            <Field label="Installation (₹)"><input className="input" type="number" value={q.installation} onChange={(e) => setQ({ ...q, installation: +e.target.value })} /></Field>
            <Field label="Note on quotation (optional)" className="sm:col-span-3"><input className="input" value={q.notes || ''} onChange={(e) => setQ({ ...q, notes: e.target.value })} placeholder="Eg: Installation and training included" /></Field>
          </section>
        </div>

        <aside className="lg:sticky lg:top-0 lg:self-start">
          <div className="card p-4">
            <h2 className="mb-3 font-num text-lg font-bold">Total</h2>
            <dl className="grid grid-cols-[1fr_auto] gap-y-1.5 text-sm">
              <dt className="text-muted">Items</dt><dd className="text-right">{rupee(t.sub)}</dd>
              {t.disc > 0 && <><dt className="text-muted">Discount</dt><dd className="text-right">− {rupee(t.disc)}</dd></>}
              <dt className="text-muted">Transport + installation</dt><dd className="text-right">{rupee(q.transport + q.installation)}</dd>
              <dt className="text-muted">GST</dt><dd className="text-right">{rupee(t.gst)}</dd>
            </dl>
            <div className="mt-3 flex items-end justify-between border-t border-line pt-3"><span className="font-semibold">Grand total</span><span className="num text-3xl font-bold text-brand">{money(t.total)}</span></div>
            <button className="btn-primary mt-4 w-full" disabled={!ok || busy} onClick={() => save(true)}><Eye size={16} /> Preview & send</button>
            <button className="btn-light mt-2 w-full" disabled={!ok || busy} onClick={() => save(false)}><Save size={16} /> Save draft</button>
          </div>
        </aside>
      </div>
      {view && <QuoteView q={view} onClose={() => { setView(null); go('quotes') }} />}
    </div>
  )
}
