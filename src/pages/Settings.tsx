import { useState } from 'react'
import { CheckCircle2, KeyRound, MapPin, Plus, RefreshCw } from 'lucide-react'
import { useStore } from '../store'
import { Field, Header, Modal, SourceIcon, toast } from '../components/ui'
import { getPos } from '../components/media'
import { ROLE_LABEL, SKILL_LABEL, cleanPhone, fmtPhone, mapUrl, rupee, uid, type Product, type Role, type Skill, type Staff } from '../lib'

const newPass = () => 'Sr' + Array.from(crypto.getRandomValues(new Uint8Array(7)), (b) => 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 55]).join('')

export default function SettingsPage() {
  const { settings, saveSettings, staff, products, saveProduct, me } = useStore()
  const [s, setS] = useState(settings)
  const [person, setPerson] = useState<(Staff & { password?: string; isNew?: boolean }) | null>(null)
  const [prod, setProd] = useState<Product | null>(null)
  const [locBusy, setLocBusy] = useState(false)
  const set = (k: keyof typeof s) => (e: { target: { value: string } }) => setS({ ...s, [k]: e.target.value })
  const bank = s.bank || { name: '', account: '', ifsc: '', branch: '' }
  const setBank = (k: keyof typeof bank) => (e: { target: { value: string } }) => setS({ ...s, bank: { ...bank, [k]: e.target.value } })
  const owner = me.role === 'owner'

  const setShop = async () => {
    setLocBusy(true)
    try {
      const p = await getPos()
      if (p.acc > 60) toast(`Location is rough (±${Math.round(p.acc)} m). For best result do this inside the shop near a window.`)
      saveSettings({ shopLat: p.lat, shopLng: p.lng }); setS({ ...s, shopLat: p.lat, shopLng: p.lng })
      toast('Shop location saved')
    } catch (e) { toast((e as Error).message) } finally { setLocBusy(false) }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <Header title="Settings" />
      <section className="card p-4">
        <div className="flex flex-wrap items-center gap-3"><SourceIcon source="whatsapp" size={18} /><div className="flex-1"><h2 className="font-bold">WhatsApp Business number</h2><div className="text-xs text-muted">{fmtPhone(settings.waNumber)} · messages come into the WhatsApp inbox automatically</div></div><span className="inline-flex items-center gap-1 rounded-full bg-ok/15 px-2 py-0.5 text-xs font-bold text-ok"><span className="h-1.5 w-1.5 rounded-full bg-ok" />Connected</span></div>
        <label className="mt-3 inline-flex items-center gap-2 text-sm font-semibold"><input type="checkbox" className="h-5 w-5" checked={settings.autoAssign} onChange={(e) => saveSettings({ autoAssign: e.target.checked })} /> Share new WhatsApp chats between sales staff automatically</label>
      </section>

      <section className="card p-4">
        <div className="flex flex-wrap items-center gap-3"><SourceIcon source="messenger" size={18} /><div className="flex-1"><h2 className="font-bold">Facebook Page</h2><div className="text-xs text-muted">SR Commercial Kichen &amp; Hotel Equipments · Messenger chats come into the inbox automatically</div></div><span className="inline-flex items-center gap-1 rounded-full bg-ok/15 px-2 py-0.5 text-xs font-bold text-ok"><span className="h-1.5 w-1.5 rounded-full bg-ok" />Connected</span></div>
        <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-line pt-3"><SourceIcon source="instagram" size={18} /><div className="flex-1"><h2 className="font-bold">Instagram</h2><div className="text-xs text-muted">@sr_commercial_equipments · Instagram messages come into the inbox automatically</div></div><span className="inline-flex items-center gap-1 rounded-full bg-ok/15 px-2 py-0.5 text-xs font-bold text-ok"><span className="h-1.5 w-1.5 rounded-full bg-ok" />Connected</span></div>
        <p className="mt-3 text-xs text-muted">Replies to Facebook and Instagram chats go from the shop's own Page and Instagram account, within 24 hours of the customer's last message.</p>
      </section>

      <section className="card p-4">
        <h2 className="font-num text-lg font-bold">Attendance</h2>
        <div className="mt-3 flex flex-col gap-3 rounded-2xl bg-sunk/60 p-4 sm:flex-row sm:items-center">
          <MapPin className="hidden shrink-0 text-brand sm:block" />
          <div className="min-w-0 flex-1 text-sm">{settings.shopLat != null ? <>Shop location saved · <a className="font-semibold text-brand underline" href={mapUrl(settings.shopLat, settings.shopLng)} target="_blank" rel="noreferrer">see on map</a></> : <b className="text-bad">Shop location not set – nobody can check in until it is set.</b>}
            <div className="text-xs text-muted">Stand inside the shop and tap the button. Staff can check in only within {settings.radius || 150} m of this point.</div></div>
          <button className="btn-primary w-full sm:w-auto" disabled={locBusy} onClick={setShop}>{locBusy ? <RefreshCw size={16} className="animate-spin" /> : <MapPin size={16} />} Set shop location here</button>
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <Field label="Office starts"><input type="time" className="input" value={s.startTime} onChange={set('startTime')} /></Field>
          <Field label="Late after"><input type="time" className="input" value={s.lateAfter} onChange={set('lateAfter')} /></Field>
          <Field label="Allowed distance from shop (m)"><input type="number" className="input" value={s.radius || 150} onChange={(e) => setS({ ...s, radius: +e.target.value })} /></Field>
        </div>
        <button className="btn-primary mt-4" onClick={() => { saveSettings({ startTime: s.startTime, lateAfter: s.lateAfter, radius: s.radius }); toast('Saved') }}>Save</button>
      </section>

      <section className="card p-4">
        <h2 className="mb-3 font-num text-lg font-bold">Shop details (printed on quotations)</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Shop name" className="sm:col-span-2"><input className="input" value={s.shop} onChange={set('shop')} /></Field>
          <Field label="GSTIN"><input className="input" value={s.gstin} onChange={set('gstin')} /></Field>
          <Field label="Phone"><input className="input" value={s.phone} onChange={set('phone')} /></Field>
          <Field label="Address" className="sm:col-span-2"><input className="input" value={s.address} onChange={set('address')} /></Field>
          <Field label="Bank name"><input className="input" value={bank.name} onChange={setBank('name')} /></Field>
          <Field label="Account number"><input className="input" value={bank.account} onChange={setBank('account')} /></Field>
          <Field label="IFSC"><input className="input" value={bank.ifsc} onChange={setBank('ifsc')} /></Field>
          <Field label="Branch"><input className="input" value={bank.branch} onChange={setBank('branch')} /></Field>
          <Field label="Warranty text" className="sm:col-span-2"><textarea className="input min-h-[70px]" value={s.warranty || ''} onChange={set('warranty')} /></Field>
          <Field label="Other terms (optional)" className="sm:col-span-2" hint="Eg: 50% advance with order. Delivery in 7 days."><textarea className="input min-h-[60px]" value={s.terms} onChange={set('terms')} /></Field>
        </div>
        <button className="btn-primary mt-4" onClick={() => { saveSettings({ shop: s.shop, gstin: s.gstin, phone: s.phone, address: s.address, bank: s.bank, warranty: s.warranty, terms: s.terms }); toast('Saved') }}>Save</button>
      </section>

      <section className="card p-4">
        <div className="mb-3 flex items-center justify-between"><h2 className="font-num text-lg font-bold">Products & price list</h2><button className="btn-light" onClick={() => setProd({ id: uid('p'), name: '', category: 'Kitchen', price: 0, gst: 18, hsn: '', spec: '', warrantyMonths: 12 })}><Plus size={16} /> Add product</button></div>
        <div className="divide-y divide-line">{products.map((p) => <button key={p.id} onClick={() => setProd(p)} className="flex w-full items-center gap-3 py-2 text-left"><div className="min-w-0 flex-1"><div className="truncate font-semibold">{p.name}</div><div className="text-xs text-muted">{p.category} · HSN {p.hsn} · GST {p.gst}%{p.warrantyMonths ? ` · ${p.warrantyMonths} months warranty` : ''}</div></div><b className="num">{rupee(p.price)}</b></button>)}</div>
        <p className="mt-2 text-xs text-muted">Prices are before GST.</p>
      </section>

      <section className="card p-4">
        <div className="mb-3 flex items-center justify-between"><h2 className="font-num text-lg font-bold">Staff & logins</h2><button className="btn-light" onClick={() => setPerson({ id: '', name: '', role: 'sales', phone: '', active: true, skills: [], password: newPass(), isNew: true })}><Plus size={16} /> Add staff</button></div>
        <div className="divide-y divide-line">{staff.map((p) => <button key={p.id} onClick={() => setPerson({ ...p })} className="flex w-full items-center gap-3 py-2.5 text-left"><div className="flex-1"><b>{p.name}</b><div className="text-xs text-muted">{ROLE_LABEL[p.role]} · {fmtPhone(p.phone)}{p.skills?.length ? ' · ' + p.skills.map((k) => SKILL_LABEL[k]).join(', ') : ''}</div></div>{!p.active && <span className="rounded-full bg-sunk px-2 text-xs font-bold text-muted">Off</span>}</button>)}</div>
        <p className="mt-2 text-xs text-muted">Each person signs in with their mobile number and password. {owner ? 'Salaries are set on the Salary page.' : 'Only the owner can add a manager.'}</p>
      </section>

      {prod && (
        <Modal title={prod.name ? 'Edit product' : 'New product'} onClose={() => setProd(null)}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Name" className="sm:col-span-2"><input className="input" value={prod.name} onChange={(e) => setProd({ ...prod, name: e.target.value })} /></Field>
            <Field label="Category"><input className="input" value={prod.category} onChange={(e) => setProd({ ...prod, category: e.target.value })} /></Field>
            <Field label="Price (₹, before GST)"><input className="input" type="number" value={prod.price} onChange={(e) => setProd({ ...prod, price: +e.target.value })} /></Field>
            <Field label="HSN code"><input className="input" value={prod.hsn} onChange={(e) => setProd({ ...prod, hsn: e.target.value })} /></Field>
            <Field label="GST %"><select className="input" value={prod.gst} onChange={(e) => setProd({ ...prod, gst: +e.target.value })}>{[0, 5, 12, 18, 28].map((g) => <option key={g} value={g}>{g}%</option>)}</select></Field>
            <Field label="Free warranty (months)" hint="0 for items without warranty, like cake tins"><input className="input" type="number" value={prod.warrantyMonths ?? 0} onChange={(e) => setProd({ ...prod, warrantyMonths: +e.target.value })} /></Field>
            <Field label="Details (optional)"><input className="input" value={prod.spec} onChange={(e) => setProd({ ...prod, spec: e.target.value })} /></Field>
          </div>
          <div className="mt-5 flex justify-end gap-2"><button className="btn-light" onClick={() => setProd(null)}>Cancel</button><button className="btn-primary" disabled={!prod.name} onClick={() => { saveProduct(prod); setProd(null); toast('Saved') }}>Save</button></div>
        </Modal>
      )}
      {person && <PersonModal p={person} onClose={() => setPerson(null)} />}
    </div>
  )
}

function PersonModal({ p: start, onClose }: { p: Staff & { password?: string; isNew?: boolean }; onClose: () => void }) {
  const { addMember, updateMember, resetPassword, me } = useStore()
  const [p, setP] = useState(start)
  const [busy, setBusy] = useState(false)
  const [shown, setShown] = useState<string | null>(null)
  const roles: Role[] = me.role === 'owner' ? ['owner', 'manager', 'sales', 'office', 'technician', 'freelancer'] : ['sales', 'office', 'technician', 'freelancer']
  const locked = me.role === 'manager' && (start.role === 'owner' || start.role === 'manager') && !start.isNew
  const toggle = (k: Skill) => setP({ ...p, skills: p.skills?.includes(k) ? p.skills.filter((x) => x !== k) : [...(p.skills || []), k] })
  const save = async () => {
    setBusy(true)
    try {
      if (p.isNew) { await addMember({ login: p.phone, name: p.name.trim(), password: p.password!, role: p.role, phone: p.phone, skills: p.skills }); setShown(p.password!) }
      else { await updateMember(p); toast('Saved'); onClose() }
    } catch (e) { toast((e as Error).message) } finally { setBusy(false) }
  }
  const reset = async () => {
    const pw = newPass(); setBusy(true)
    try { await resetPassword(p.id, pw); setShown(pw) } catch (e) { toast((e as Error).message) } finally { setBusy(false) }
  }
  if (shown) return (
    <Modal title="Login details" onClose={onClose}>
      <p className="text-sm">Give these to <b>{p.name}</b>. They can sign in on their phone.</p>
      <div className="mt-3 rounded-xl bg-sunk/60 p-4 font-mono text-sm"><div>Mobile: <b>{p.phone}</b></div><div>Password: <b>{shown}</b></div></div>
      <p className="mt-2 text-xs text-muted">The password is shown only now. If it is lost, reset it here.</p>
      <div className="mt-4 flex justify-end"><button className="btn-primary" onClick={onClose}><CheckCircle2 size={16} /> Done</button></div>
    </Modal>
  )
  return (
    <Modal title={p.isNew ? 'Add staff' : p.name} onClose={onClose}>
      {locked ? <p className="text-sm text-muted">Only the owner can change the owner or a manager.</p> : (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Name"><input className="input" value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} /></Field>
          <Field label="Mobile number (login)"><input className="input" inputMode="tel" disabled={!p.isNew} value={p.phone} onChange={(e) => setP({ ...p, phone: cleanPhone(e.target.value) })} /></Field>
          <Field label="Job"><select className="input" value={p.role} onChange={(e) => setP({ ...p, role: e.target.value as Role })}>{roles.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}</select></Field>
          {!p.isNew && <label className="flex items-center gap-2 self-end pb-2 text-sm font-semibold"><input type="checkbox" className="h-5 w-5" checked={p.active} onChange={(e) => setP({ ...p, active: e.target.checked })} /> Can log in</label>}
          <div className="sm:col-span-2"><span className="label">Field work this person can do</span>
            <div className="flex flex-wrap gap-1.5">{(Object.keys(SKILL_LABEL) as Skill[]).map((k) => <button type="button" key={k} className={`chip ${p.skills?.includes(k) ? 'chip-on' : ''}`} onClick={() => toggle(k)}>{SKILL_LABEL[k]}</button>)}</div>
            <span className="mt-1 block text-xs text-muted">Jobs of these types can be given to them.</span></div>
          {p.isNew && <Field label="Password" hint="Made for you. You will see it once more after saving."><input className="input font-mono" value={p.password} onChange={(e) => setP({ ...p, password: e.target.value })} /></Field>}
        </div>
      )}
      <div className="mt-5 flex flex-wrap justify-between gap-2">
        {!p.isNew && !locked ? <button className="btn-light" disabled={busy} onClick={reset}><KeyRound size={15} /> Reset password</button> : <span />}
        <div className="flex gap-2"><button className="btn-light" onClick={onClose}>Cancel</button>{!locked && <button className="btn-primary" disabled={busy || !p.name.trim() || cleanPhone(p.phone).length !== 10 || (p.isNew && (p.password || '').length < 8)} onClick={save}>{busy ? 'Saving…' : 'Save'}</button>}</div>
      </div>
    </Modal>
  )
}
