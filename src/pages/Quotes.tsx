import { useState } from 'react'
import { MessageCircle, Plus, Search, Wallet, FileText, Hourglass, Trophy, IndianRupee } from 'lucide-react'
import { useStore } from '../store'
import { Bar, Empty, Field, Header, Modal, Stat, toast } from '../components/ui'
import QuoteView from '../components/QuoteView'
import { go } from '../router'
import { Q_LABEL, Q_TONE, fmtDate, qTotals, rupee, waLink, type Quote, type QStatus } from '../lib'

const DEL = { ordered: 'Ordered', dispatched: 'Dispatched', installed: 'Installed' } as const

export default function Quotes() {
  const { quotes, name, me, setOrder, settings } = useStore()
  const [tab, setTab] = useState<'quotes' | 'orders'>(location.hash.includes('orders') ? 'orders' : 'quotes')
  const [f, setF] = useState<QStatus | 'all'>('all')
  const [q, setQ] = useState('')
  const [view, setView] = useState<Quote | null>(null)
  const [paying, setPaying] = useState<Quote | null>(null)
  const mine = quotes.filter((x) => me.role !== 'sales' || x.by === me.id)
  const month = new Date().toISOString().slice(0, 7)
  const sentM = mine.filter((x) => x.createdAt.slice(0, 7) === month && x.status !== 'draft')
  const acc = mine.filter((x) => x.status === 'accepted')
  const orders = acc.filter((x) => x.order)
  const pending = orders.reduce((a, o) => a + qTotals(o).total - o.order!.paid, 0)
  const list = mine.filter((x) => f === 'all' || x.status === f).filter((x) => !q || x.to.toLowerCase().includes(q.toLowerCase()) || x.no.toLowerCase().includes(q.toLowerCase())).sort((a, b) => b.createdAt.localeCompare(a.createdAt))

  return (
    <div>
      <Header title="Quotations & orders" actions={<button className="btn-primary" onClick={() => go('quote-new')}><Plus size={16} /> New quotation</button>} />
      <div className="rise mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={FileText} label="Quotations sent (month)" value={sentM.length} tone="brand" hint={rupee(sentM.reduce((a, x) => a + qTotals(x).total, 0))} />
        <Stat icon={Hourglass} label="Waiting for answer" value={mine.filter((x) => x.status === 'sent').length} tone="accent" onClick={() => { setTab('quotes'); setF('sent') }} />
        <Stat icon={Trophy} label="Orders won" value={acc.length} tone="ok" hint={rupee(acc.reduce((a, x) => a + qTotals(x).total, 0))} onClick={() => setTab('orders')} />
        <Stat icon={IndianRupee} label="Payment pending" value={pending} format={(n) => rupee(n)} tone={pending ? 'bad' : 'ok'} onClick={() => setTab('orders')} />
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-lg border border-line bg-card p-1">
          <button className={`rounded-md px-3 py-1.5 text-sm font-bold ${tab === 'quotes' ? 'bg-brand text-white' : 'text-muted'}`} onClick={() => setTab('quotes')}>Quotations</button>
          <button className={`rounded-md px-3 py-1.5 text-sm font-bold ${tab === 'orders' ? 'bg-brand text-white' : 'text-muted'}`} onClick={() => setTab('orders')}>Orders ({orders.length})</button>
        </div>
        {tab === 'quotes' && (['all', 'draft', 'sent', 'accepted', 'rejected'] as const).map((k) => <button key={k} className={`chip ${f === k ? 'chip-on' : ''}`} onClick={() => setF(k)}>{k === 'all' ? 'All' : Q_LABEL[k]}</button>)}
        <label className="relative ml-auto w-full sm:w-60"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" /><input className="input pl-9" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search quotations" /></label>
      </div>

      {tab === 'quotes' ? (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[680px]">
            <thead className="border-b border-line bg-sunk/60"><tr><th className="th">Quotation</th><th className="th">Customer</th><th className="th">Items</th><th className="th text-right">Total</th><th className="th">Status</th><th className="th">By</th></tr></thead>
            <tbody className="divide-y divide-line">
              {list.map((x) => (
                <tr key={x.id} className="cursor-pointer hover:bg-sunk/50" onClick={() => setView(x)}>
                  <td className="td"><b>{x.no}</b>{x.version > 1 && <span className="ml-1 text-xs text-muted">v{x.version}</span>}<div className="text-xs text-muted">{fmtDate(x.createdAt)}</div></td>
                  <td className="td">{x.to}</td>
                  <td className="td max-w-[260px] truncate text-sm text-muted">{x.items.map((i) => i.name.split(' – ')[0]).join(', ')}</td>
                  <td className="td num text-right font-bold">{rupee(qTotals(x).total)}</td>
                  <td className="td"><span className={`rounded-full px-2 py-0.5 text-xs font-bold ${Q_TONE[x.status]}`}>{Q_LABEL[x.status]}</span></td>
                  <td className="td text-sm">{name(x.by)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!list.length && <Empty>No quotations here.</Empty>}
        </div>
      ) : (
        <div className="grid gap-3">
          {orders.filter((x) => !q || x.to.toLowerCase().includes(q.toLowerCase())).map((o) => {
            const tot = qTotals(o).total, bal = tot - o.order!.paid
            return (
              <div key={o.id} className="card flex flex-wrap items-center gap-4 p-4">
                <button className="min-w-[200px] flex-1 text-left" onClick={() => setView(o)}><div className="font-bold">{o.to}</div><div className="text-xs text-muted">{o.no} · {o.items.map((i) => i.name.split(' – ')[0]).join(', ')}</div></button>
                <div className="w-full sm:w-48"><div className="mb-1 flex justify-between text-xs"><span className="text-muted">Paid {rupee(o.order!.paid)}</span><b>{rupee(tot)}</b></div><Bar value={o.order!.paid} max={tot} tone={bal ? 'brand' : 'ok'} />{bal > 0 && <div className="mt-1 text-xs font-semibold text-bad">Balance {rupee(bal)}</div>}</div>
                <select className="input w-40" value={o.order!.delivery} onChange={(e) => { setOrder(o.id, { delivery: e.target.value as keyof typeof DEL }); toast('Delivery updated') }} aria-label="Delivery status">{Object.entries(DEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
                {bal > 0 && <div className="flex gap-2">
                  <a className="btn-wa px-3" href={waLink(o.phone, `Dear ${o.to.split(' – ')[0]}, a balance of ${rupee(bal)} is pending for order ${o.no} from ${settings.shop}. UPI: ${settings.upi}. Thank you!`)} target="_blank" rel="noreferrer" aria-label="Send payment reminder"><MessageCircle size={16} /></a>
                  <button className="btn-light" onClick={() => setPaying(o)}><Wallet size={16} /> Payment</button>
                </div>}
              </div>
            )
          })}
          {!orders.length && <div className="card"><Empty>No orders yet.</Empty></div>}
        </div>
      )}
      {view && <QuoteView q={view} onClose={() => setView(null)} />}
      {paying && <PayModal o={paying} onClose={() => setPaying(null)} />}
    </div>
  )
}

function PayModal({ o, onClose }: { o: Quote; onClose: () => void }) {
  const { setOrder } = useStore()
  const bal = qTotals(o).total - o.order!.paid
  const [amt, setAmt] = useState(bal)
  return (
    <Modal title={`Payment – ${o.to}`} onClose={onClose}>
      <p className="mb-3 text-sm">Balance: <b>{rupee(bal)}</b></p>
      <Field label="Amount received (₹)"><input className="input" type="number" value={amt} onChange={(e) => setAmt(+e.target.value)} /></Field>
      <div className="mt-5 flex justify-end gap-2"><button className="btn-light" onClick={onClose}>Cancel</button><button className="btn-primary" disabled={amt <= 0} onClick={() => { setOrder(o.id, { paid: o.order!.paid + amt }); toast(rupee(amt) + ' recorded'); onClose() }}>Save</button></div>
    </Modal>
  )
}
