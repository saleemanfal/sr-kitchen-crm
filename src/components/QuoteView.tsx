import { useState } from 'react'
import { CheckCircle2, Copy, MessageCircle, Pencil, Printer, Truck, XCircle } from 'lucide-react'
import { Modal, toast } from './ui'
import { useStore } from '../store'
import { go } from '../router'
import { Q_LABEL, Q_TONE, inWords, money, qTotals, r2, type Quote } from '../lib'

const fmt = (n: number) => n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const dmy = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).replace(/ /g, '-')

/** The quotation in SR's own printed format (CGST/SGST split, HSN, amount in words, bank details). */
export function QuoteDoc({ q }: { q: Quote }) {
  const { settings } = useStore()
  const t = qTotals(q)
  const ratio = t.sub ? (t.sub - t.disc) / t.sub : 1
  const extra = [q.transport ? ['Transport', q.transport] : null, q.installation ? ['Installation', q.installation] : null].filter(Boolean) as [string, number][]
  const b = settings.bank
  const cell = 'border border-[#9aa3b2] px-1.5 py-1'
  return (
    <div className="quote-doc bg-white p-3 text-[11.5px] leading-snug text-black sm:p-5">
      <div className="border border-[#9aa3b2]">
        <div className="relative border-b border-[#9aa3b2] px-3 py-2 text-center">
          <img src="./logo.jpg" alt="" className="absolute left-2 top-2 h-16 w-16 object-contain sm:h-20 sm:w-20" />
          <div className="px-16 text-[17px] font-extrabold tracking-wide sm:px-20">{settings.shop.toUpperCase()}</div>
          <div className="font-bold">GSTIN : {settings.gstin}</div>
          <div>{settings.address.toUpperCase()}</div>
          <div>PH: +91{settings.phone}</div>
          <div className="mt-1 text-[14px] font-extrabold">QUOTATION</div>
        </div>
        <div className="grid grid-cols-2 border-b border-[#9aa3b2]">
          <div className="border-r border-[#9aa3b2] px-2 py-1.5"><div><b>Quotation No.</b> : {q.no}{q.version > 1 ? ` (Rev ${q.version})` : ''}</div><div><b>Date</b> : {dmy(q.createdAt)}</div><div><b>State</b> : {settings.state || 'Kerala'} &nbsp; <b>State Code</b> : {settings.stateCode || '32'}</div></div>
          <div className="px-2 py-1.5"><div><b>Delivery Date</b> : {q.delivery ? dmy(q.delivery) : ''}</div><div><b>Valid till</b> : {dmy(new Date(new Date(q.createdAt).getTime() + q.validDays * 86400000).toISOString())}</div></div>
        </div>
        <div className="grid grid-cols-2 border-b border-[#9aa3b2]">
          <div className="border-r border-[#9aa3b2] px-2 py-1.5"><div className="text-center font-bold">Details of Receiver | Billed to:</div><div className="font-bold">Customer: {q.to.toUpperCase()}</div>{q.address && <div className="whitespace-pre-line">{q.address}</div>}{q.place && <div>{q.place}</div>}<div className="font-bold">Ph: {q.phone}</div>{q.gstin && <div>GSTIN : {q.gstin}</div>}</div>
          <div className="px-2 py-1.5"><div className="text-center font-bold">Details of Consignee | Shipped to:</div><div className="whitespace-pre-line">{q.shipTo || ''}</div></div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-right">
            <thead><tr className="bg-[#f1f3f6] text-center font-bold"><td className={cell}>No</td><td className={cell + ' w-[30%] text-left'}>Name of Product / Service</td><td className={cell}>HSN Code</td><td className={cell}>Qty</td><td className={cell}>Rate</td><td className={cell}>Gross Amt.</td><td className={cell}>SGST %</td><td className={cell}>SGST Amt</td><td className={cell}>CGST %</td><td className={cell}>CGST Amt</td><td className={cell}>Total</td></tr></thead>
            <tbody>
              {q.items.map((i, k) => {
                const gross = r2(i.qty * i.price * ratio), half = r2(gross * i.gst / 200)
                return <tr key={k}><td className={cell + ' text-center'}>{k + 1}</td><td className={cell + ' text-left font-semibold'}>{i.name.toUpperCase()}</td><td className={cell + ' text-center'}>{i.hsn}</td><td className={cell + ' text-center'}>{i.qty}</td><td className={cell}>{fmt(r2(i.price * (1 + i.gst / 100)))}</td><td className={cell}>{fmt(gross)}</td><td className={cell + ' text-center'}>{i.gst / 2}</td><td className={cell}>{fmt(half)}</td><td className={cell + ' text-center'}>{i.gst / 2}</td><td className={cell}>{fmt(half)}</td><td className={cell}>{fmt(r2(gross + 2 * half))}</td></tr>
              })}
              {extra.map(([n, v], k) => { const half = r2(v * 0.09); return <tr key={n}><td className={cell + ' text-center'}>{q.items.length + k + 1}</td><td className={cell + ' text-left font-semibold'}>{n.toUpperCase()}</td><td className={cell} /><td className={cell + ' text-center'}>1</td><td className={cell}>{fmt(r2(v * 1.18))}</td><td className={cell}>{fmt(v)}</td><td className={cell + ' text-center'}>9</td><td className={cell}>{fmt(half)}</td><td className={cell + ' text-center'}>9</td><td className={cell}>{fmt(half)}</td><td className={cell}>{fmt(r2(v + 2 * half))}</td></tr> })}
              <tr className="font-bold"><td className={cell} colSpan={3}>{t.disc > 0 ? <span className="font-normal">Discount {fmt(t.disc)} applied</span> : ''}</td><td className={cell + ' text-center'}>{t.qty}</td><td className={cell} /><td className={cell}>{fmt(t.taxable)}</td><td className={cell} /><td className={cell}>{fmt(r2(t.gst / 2))}</td><td className={cell} /><td className={cell}>{fmt(r2(t.gst / 2))}</td><td className={cell}>{fmt(t.exact)}</td></tr>
            </tbody>
          </table>
        </div>
        <div className="border-b border-[#9aa3b2] px-2 py-1.5 text-right font-semibold">{inWords(t.total)}</div>
        <div className="grid gap-2 p-2 sm:grid-cols-2">
          <div className="space-y-2">
            {b?.account && <div className="border border-[#9aa3b2] p-1.5"><div className="font-bold">:::: Bank Details ::::</div><div className="grid grid-cols-[90px_1fr]"><b>BANK NAME</b><span>: {b.name.toUpperCase()}</span><b>A/C NO</b><span>: {b.account}</span><b>IFSC</b><span>: {b.ifsc}</span><b>BRANCH</b><span>: {b.branch.toUpperCase()}</span></div></div>}
            {settings.warranty && <div><div className="font-bold">WARRANTY:</div><div>{settings.warranty}</div></div>}
            {(settings.terms || q.notes) && <div className="text-[10.5px]">{settings.terms && <div><b>Terms:</b> {settings.terms}</div>}{q.notes && <div><b>Note:</b> {q.notes}</div>}</div>}
          </div>
          <div>
            <div className="grid grid-cols-2 gap-1 text-[11px]">
              <div className="border border-[#9aa3b2]">{[5, 12, 18, 28].map((g) => <div key={g} className="border-b border-[#9aa3b2] px-1.5 py-0.5 last:border-0">{String(g).padStart(2, '0')}% GST : {fmt(t.byRate[g] || 0)}</div>)}</div>
              <div className="border border-[#9aa3b2]"><div className="border-b border-[#9aa3b2] px-1.5 py-0.5">TOTAL CGST : {fmt(r2(t.gst / 2))}</div><div className="border-b border-[#9aa3b2] px-1.5 py-0.5">TOTAL SGST : {fmt(r2(t.gst / 2))}</div><div className="border-b border-[#9aa3b2] px-1.5 py-0.5">TOTAL GST : {fmt(t.gst)}</div><div className="px-1.5 py-0.5">Round Off : {fmt(t.roundOff)}</div></div>
            </div>
            <div className="mt-2 text-right text-[16px] font-extrabold">Bill Amount : {fmt(t.total)}</div>
            <div className="mt-6 text-right font-bold">For, {settings.shop.toUpperCase()}</div>
            <div className="mt-10 text-right text-[10px] text-[#555]">Authorised signatory</div>
          </div>
        </div>
      </div>
    </div>
  )
}

export function printQuote(q: Quote) {
  const el = document.getElementById('qdoc-' + q.id); if (!el) return
  const css = `<base href="${location.href.split('#')[0].replace(/[^/]*$/, '')}">` + [...document.querySelectorAll('style, link[rel=stylesheet]')].map((n) => n.outerHTML).join('')
  const w = window.open('', '_blank'); if (!w) return toast('Allow pop-ups to print')
  w.document.write(`<html><head><title>Quotation ${q.no} - ${q.to}</title>${css}<style>@page{size:A4;margin:8mm}body{background:#fff}</style></head><body>${el.innerHTML}<script>setTimeout(()=>window.print(),400)</script></body></html>`)
  w.document.close()
}

/** The quotation as the customer sees it, plus send / accept / revise actions. */
export default function QuoteView({ q, onClose }: { q: Quote; onClose: () => void }) {
  const { settings, name, setQuoteStatus, saveQuote, sendMsg, meId, me, leads } = useStore()
  const [busy, setBusy] = useState(false)
  const t = qTotals(q)
  const lead = leads.find((l) => l.id === q.leadId)
  const msg = `Dear ${q.to.split(' – ')[0]},\nThank you for your enquiry. Our quotation No. ${q.no}${q.version > 1 ? ' (revised)' : ''} from ${settings.shop}:\n\n${q.items.map((i) => `• ${i.name} × ${i.qty}`).join('\n')}\n\nBill amount (with GST): ${money(t.total)}\n\nThe full quotation PDF follows. For any questions, reply here or call ${settings.phone}.\n– ${name(q.by)}`
  const send = async () => {
    setBusy(true)
    printQuote(q)
    if (lead) {
      const ok = await sendMsg(lead.id, msg, meId!, q.id)
      if (ok) { await saveQuote(q, meId!, true); toast('Sent from the business WhatsApp. Attach the PDF from the print window in WhatsApp if needed.') }
    } else {
      await saveQuote(q, meId!, true)
      window.open(`https://wa.me/91${q.phone.replace(/\D/g, '').slice(-10)}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener')
    }
    setBusy(false)
  }
  const revise = async () => {
    const copy = await saveQuote({ ...q, id: '', no: '', version: q.version + 1, status: 'draft', createdAt: new Date().toISOString(), by: meId!, order: undefined }, meId!)
    onClose(); go('quote-' + copy.id)
  }
  return (
    <Modal title={`Quotation No. ${q.no}`} onClose={onClose} wide>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${Q_TONE[q.status]}`}>{Q_LABEL[q.status]}</span>
        {q.version > 1 && <span className="rounded-full bg-sunk px-2.5 py-0.5 text-xs font-bold">Version {q.version}</span>}
        <span className="text-xs text-muted">Made by {name(q.by)}</span>
      </div>
      <div id={'qdoc-' + q.id} className="overflow-hidden rounded-xl border border-line"><QuoteDoc q={q} /></div>
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <button className="btn-light" onClick={() => printQuote(q)}><Printer size={15} /> Print / PDF</button>
        {q.status !== 'accepted' && <button className="btn-light" onClick={() => { onClose(); go('quote-' + q.id) }}><Pencil size={15} /> Edit</button>}
        <button className="btn-light" onClick={revise}><Copy size={15} /> Revise</button>
        {(q.status === 'sent' || q.status === 'draft') && me.role !== 'technician' && me.role !== 'freelancer' && <>
          <button className="btn-light text-bad" onClick={() => { setQuoteStatus(q.id, 'rejected', meId!); toast('Marked rejected'); onClose() }}><XCircle size={15} /> Rejected</button>
          <button className="btn bg-ok text-white" onClick={() => { setQuoteStatus(q.id, 'accepted', meId!); toast('Order confirmed 🎉'); onClose() }}><CheckCircle2 size={15} /> Accepted – make order</button>
        </>}
        {q.status === 'accepted' && <button className="btn-primary" onClick={() => { onClose(); go('job-new-' + q.id) }}><Truck size={15} /> Give delivery job</button>}
        <button className="btn-wa" disabled={busy} onClick={send}><MessageCircle size={16} /> Send on WhatsApp</button>
      </div>
    </Modal>
  )
}
