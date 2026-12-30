import { useState } from 'react'
import { ArrowLeft, CheckCircle2, Map, MessageCircle, Navigation, Pencil, Phone, PlayCircle, RefreshCw, XCircle } from 'lucide-react'
import { useStore } from '../store'
import { Confirm, Field, Header, Modal, toast } from '../components/ui'
import { PhotoPicker, ProofImg, SignaturePad, getPos } from '../components/media'
import { JOB_ICON } from './Jobs'
import { go } from '../router'
import { JOB_LABEL, JOB_SKILL, JOB_STATUS, JOB_TONE, ROLE_LABEL, cleanPhone, fmtPhone, fmtWhen, isBoss, kmBetween, mapUrl, rupee, telLink, toLocalInput, uid, waLink, type Asset, type Job, type JobType } from '../lib'

/** Reads lat/lng from a Google Maps link or "11.05, 76.07". */
export function parseMap(t: string): { lat: number; lng: number } | null {
  const m = t.match(/(-?\d{1,2}\.\d{3,})\s*,\s*(-?\d{1,3}\.\d{3,})/) || t.match(/@(-?\d{1,2}\.\d+),(-?\d{1,3}\.\d+)/)
  return m ? { lat: +m[1], lng: +m[2] } : null
}

export default function JobPage({ param }: { param: string }) {
  const { jobs } = useStore()
  const ex = jobs.find((j) => j.id === param)
  const [editing, setEditing] = useState(!ex)
  if (!ex && !param.startsWith('new')) return <p className="p-6 text-muted">This job was not found.</p>
  if (editing || !ex) return <JobForm param={param} job={ex} onDone={(id) => { setEditing(false); if (!ex) go('job-' + id) }} />
  return <JobView j={ex} onEdit={() => setEditing(true)} />
}

function JobForm({ param, job, onDone }: { param: string; job?: Job; onDone: (id: string) => void }) {
  const { leads, customers, quotes, staff, me, saveJob, nextJobNo } = useStore()
  const [j, setJ] = useState<Job>(() => {
    if (job) return job
    const ref = param.replace(/^new-?/, '')
    const q = quotes.find((x) => x.id === ref)
    const l = leads.find((x) => x.id === ref || x.id === q?.leadId)
    const c = customers.find((x) => x.id === ref || x.id === q?.customerId || (l?.customerId && x.id === l.customerId))
    const due = new Date(); due.setDate(due.getDate() + 1); due.setHours(10, 0, 0, 0)
    return {
      id: uid('j'), no: 0, type: q ? 'delivery' : 'service', status: 'assigned', name: c?.business || c?.name || l?.name || q?.to || '', phone: c?.phone || l?.phone || cleanPhone(q?.phone || ''),
      place: c?.place || l?.place || q?.place || '', address: q?.address || '', customerId: c?.id, leadId: l?.id, quoteId: q?.id,
      machine: q ? q.items.map((i) => `${i.name} × ${i.qty}`).join(', ') : '', assignedTo: '', by: me.id, createdAt: new Date().toISOString(), dueAt: due.toISOString(),
    }
  })
  const [map, setMap] = useState(j.mapLink || '')
  const set = (p: Partial<Job>) => setJ({ ...j, ...p })
  const able = staff.filter((s) => s.active && (s.skills?.includes(JOB_SKILL[j.type]) || (!s.skills?.length && s.role === 'technician')))
  const others = staff.filter((s) => s.active && !able.includes(s) && s.role !== 'owner')
  const ok = j.name.trim() && j.assignedTo && j.dueAt
  const save = () => {
    const pt = parseMap(map)
    const out: Job = { ...j, no: j.no || nextJobNo(), name: j.name.trim(), phone: cleanPhone(j.phone), mapLink: map.trim() || undefined, siteLat: pt?.lat ?? j.siteLat, siteLng: pt?.lng ?? j.siteLng }
    saveJob(out); toast(job ? 'Job updated' : `Job #${out.no} given to ${staff.find((s) => s.id === out.assignedTo)?.name}`); onDone(out.id)
  }
  return (
    <div className="mx-auto max-w-3xl">
      <button onClick={() => (job ? onDone(job.id) : history.back())} className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink"><ArrowLeft size={16} /> Back</button>
      <Header title={job ? `Edit job #${job.no}` : 'New job'} sub="The person you choose sees it on their phone straight away." />
      <section className="card grid gap-3 p-4 sm:grid-cols-2">
        <Field label="Type of work" className="sm:col-span-2">
          <div className="flex flex-wrap gap-1.5">{(Object.keys(JOB_LABEL) as JobType[]).map((t) => <button type="button" key={t} className={`chip ${j.type === t ? 'chip-on' : ''}`} onClick={() => set({ type: t })}>{JOB_LABEL[t]}</button>)}</div>
        </Field>
        <Field label="Customer / shop name"><input className="input" value={j.name} onChange={(e) => set({ name: e.target.value })} list="cust-names" /></Field>
        <datalist id="cust-names">{customers.map((c) => <option key={c.id} value={c.business || c.name} />)}</datalist>
        <Field label="Customer phone"><input className="input" inputMode="tel" value={j.phone} onChange={(e) => set({ phone: e.target.value })} /></Field>
        <Field label="Place"><input className="input" value={j.place || ''} onChange={(e) => set({ place: e.target.value })} placeholder="Eg: Manjeri" /></Field>
        <Field label="Address / landmark"><input className="input" value={j.address || ''} onChange={(e) => set({ address: e.target.value })} /></Field>
        <Field label="Google Maps location (optional)" className="sm:col-span-2" hint={parseMap(map) ? '✓ Location found – attendance at this site will be checked against it' : 'Paste the location the customer shared on WhatsApp. Helps the driver and checks attendance at the site.'}>
          <input className="input" value={map} onChange={(e) => setMap(e.target.value)} placeholder="https://maps.google.com/?q=11.12,76.12" /></Field>
        <Field label="Machine / items" className="sm:col-span-2"><input className="input" value={j.machine || ''} onChange={(e) => set({ machine: e.target.value })} placeholder="Eg: Planetary Mixer 10 Ltr" /></Field>
        <Field label={j.type === 'service' ? 'Problem told by customer' : 'Notes for the staff'} className="sm:col-span-2"><textarea className="input min-h-[70px]" value={j.problem || ''} onChange={(e) => set({ problem: e.target.value })} /></Field>
        <Field label="Give this job to">
          <select className="input" value={j.assignedTo} onChange={(e) => set({ assignedTo: e.target.value })}>
            <option value="">Choose a person…</option>
            <optgroup label={`Can do ${JOB_LABEL[j.type].toLowerCase()}`}>{able.map((s) => <option key={s.id} value={s.id}>{s.name}{s.role === 'freelancer' ? ' (freelancer)' : ''}</option>)}</optgroup>
            {others.length > 0 && <optgroup label="Others">{others.map((s) => <option key={s.id} value={s.id}>{s.name} – {ROLE_LABEL[s.role]}</option>)}</optgroup>}
          </select></Field>
        <Field label="When"><input type="datetime-local" className="input" value={toLocalInput(j.dueAt)} onChange={(e) => e.target.value && set({ dueAt: new Date(e.target.value).toISOString() })} /></Field>
        {staff.find((x) => x.id === j.assignedTo)?.role === 'freelancer' && <Field label="Freelancer payment for this job (₹)" hint="The agreed amount. Shown to the freelancer and on the Freelancer payments page."><input type="number" className="input" value={j.pay?.amount || ''} onChange={(e) => set({ pay: { ...(j.pay || {}), amount: +e.target.value || 0 } })} /></Field>}
        {(j.type === 'service' || j.type === 'amc') && <Field label="Service charge to collect (₹, optional)"><input type="number" className="input" value={j.charge || ''} onChange={(e) => set({ charge: +e.target.value || undefined })} /></Field>}
      </section>
      <div className="mt-4 flex justify-end gap-2"><button className="btn-primary" disabled={!ok} onClick={save}><CheckCircle2 size={16} /> {job ? 'Save' : 'Give job'}</button></div>
    </div>
  )
}

function JobView({ j, onEdit }: { j: Job; onEdit: () => void }) {
  const { me, name, saveJob, settings, quotes, products, saveAsset, assets, upload } = useStore()
  const boss = isBoss(me.role)
  const mine = j.assignedTo === me.id
  const canAct = mine || boss
  const [busy, setBusy] = useState('')
  const [finish, setFinish] = useState(false)
  const [cancel, setCancel] = useState(false)
  const [km, setKm] = useState<number | null>(null)
  const Icon = JOB_ICON[j.type]

  const step = async (to: 'onway' | 'working') => {
    setBusy(to === 'onway' ? 'Getting location…' : 'Getting location…')
    try {
      const p = await getPos()
      const now = new Date().toISOString()
      if (to === 'onway') saveJob({ ...j, status: 'onway', startedAt: now, startLat: p.lat, startLng: p.lng })
      else {
        const d = settings.shopLat != null && settings.shopLng != null ? Math.round(kmBetween(settings.shopLat, settings.shopLng, p.lat, p.lng) * 1.3) : undefined
        saveJob({ ...j, status: 'working', reachedAt: now, reachLat: p.lat, reachLng: p.lng, km: d, siteLat: j.siteLat ?? p.lat, siteLng: j.siteLng ?? p.lng, startedAt: j.startedAt || now })
      }
      toast(to === 'onway' ? 'Trip started' : 'Reached site – start the work')
    } catch (e) { toast((e as Error).message) } finally { setBusy('') }
  }

  const tl: [string, string | undefined, string?][] = [
    ['Job given by ' + name(j.by), j.createdAt],
    ['Started trip', j.startedAt, mapUrl(j.startLat, j.startLng)],
    [`Reached site${j.km != null ? ` · about ${j.km} km from shop` : ''}`, j.reachedAt, mapUrl(j.reachLat, j.reachLng)],
    ['Finished', j.doneAt, mapUrl(j.doneLat, j.doneLng)],
  ]
  const workMins = j.reachedAt && j.doneAt ? Math.round((new Date(j.doneAt).getTime() - new Date(j.reachedAt).getTime()) / 60000) : 0
  const trip = (j.km || 0) > (settings.rules?.tripKm ?? 100)

  return (
    <div className="mx-auto max-w-3xl">
      <button onClick={() => (history.length > 1 ? history.back() : go('jobs'))} className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink"><ArrowLeft size={16} /> Back</button>
      <div className="card p-4">
        <div className="flex flex-wrap items-start gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-brand to-[#2f5d9b] text-white shadow-soft"><Icon size={22} /></span>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-muted">{JOB_LABEL[j.type]} · Job #{j.no}</div>
            <h1 className="text-2xl font-bold leading-tight tracking-tight">{j.name}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-sm"><span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${JOB_TONE[j.status]}`}>{JOB_STATUS[j.status]}</span><span className="text-muted">{name(j.assignedTo)} · {fmtWhen(j.dueAt)}</span></div>
          </div>
          {boss && j.status !== 'done' && j.status !== 'cancelled' && <button className="btn-light" onClick={onEdit}><Pencil size={15} /> Edit</button>}
        </div>
        <dl className="mt-4 grid gap-x-4 gap-y-2 text-sm sm:grid-cols-2">
          {j.machine && <div className="sm:col-span-2"><dt className="text-xs text-muted">Machine / items</dt><dd className="font-semibold">{j.machine}</dd></div>}
          {j.problem && <div className="sm:col-span-2"><dt className="text-xs text-muted">{j.type === 'service' ? 'Problem' : 'Notes'}</dt><dd>{j.problem}</dd></div>}
          {(j.place || j.address) && <div><dt className="text-xs text-muted">Address</dt><dd>{[j.address, j.place].filter(Boolean).join(', ')}</dd></div>}
          {j.phone && <div><dt className="text-xs text-muted">Phone</dt><dd>{fmtPhone(j.phone)}</dd></div>}
          {j.pay?.amount ? <div><dt className="text-xs text-muted">{me.role === 'freelancer' ? 'Your payment' : 'Freelancer payment'}</dt><dd className="font-semibold text-ok">{rupee(j.pay.amount)}{j.pay.paidAt ? ' · paid ' + fmtWhen(j.pay.paidAt) : ''}</dd></div> : null}
          {j.fl && <div><dt className="text-xs text-muted">Freelancer answer</dt><dd className={j.fl === 'accepted' ? 'font-semibold text-ok' : 'font-semibold text-bad'}>{j.fl === 'accepted' ? 'Accepted' : 'Declined'}{j.flNote ? ' – “' + j.flNote + '”' : ''}</dd></div>}
          {j.charge ? <div><dt className="text-xs text-muted">Charge</dt><dd>{rupee(j.charge)}{j.collected != null ? ` · collected ${rupee(j.collected)}` : ''}</dd></div> : null}
        </dl>
        <div className="mt-4 flex flex-wrap gap-2">
          {j.phone && <a className="btn-light" href={telLink(j.phone)}><Phone size={15} /> Call</a>}
          {j.phone && <a className="btn-light" href={waLink(j.phone, '')} target="_blank" rel="noreferrer"><MessageCircle size={15} /> WhatsApp</a>}
          {(j.siteLat != null || j.mapLink || j.address || j.place) && <a className="btn-light" target="_blank" rel="noreferrer" href={j.siteLat != null ? `https://www.google.com/maps/dir/?api=1&destination=${j.siteLat},${j.siteLng}` : j.mapLink || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([j.address, j.place].filter(Boolean).join(', '))}`}><Navigation size={15} /> Directions</a>}
        </div>
      </div>

      {mine && me.role === 'freelancer' && j.status === 'assigned' && j.fl !== 'accepted' && (
        <div className="card mt-4 p-4">
          <p className="mb-3 text-sm">{j.fl === 'declined' ? <>You declined this job{j.flNote ? ': “' + j.flNote + '”' : ''}. You can still accept it.</> : 'Please accept or decline this job.'}</p>
          <div className="grid grid-cols-2 gap-2">
            {j.fl !== 'declined' && <button className="btn-light text-bad" onClick={() => { const r = prompt('Reason for declining (optional)') ?? ''; saveJob({ ...j, fl: 'declined', flNote: r.trim() || undefined, flAt: new Date().toISOString() }); toast('Job declined') }}>Decline</button>}
            <button className={`btn bg-ok py-3 text-base text-white ${j.fl === 'declined' ? 'col-span-2' : ''}`} onClick={() => { const r = prompt('Note for the office (optional), eg: can come tomorrow 10 AM') ?? ''; saveJob({ ...j, fl: 'accepted', flNote: r.trim() || undefined, flAt: new Date().toISOString() }); toast('Job accepted') }}><CheckCircle2 size={18} /> Accept job</button>
          </div>
        </div>
      )}
      {canAct && j.status !== 'done' && j.status !== 'cancelled' && !(me.role === 'freelancer' && j.fl !== 'accepted') && (() => {
        const steps = [
          { k: 'onway', t: 'Start trip', icon: PlayCircle, at: j.startedAt, color: 'bg-sr', run: () => step('onway') },
          { k: 'working', t: 'Reached site', icon: Map, at: j.reachedAt, color: 'bg-brand', run: () => step('working') },
          { k: 'done', t: 'Finish job', icon: CheckCircle2, at: undefined as string | undefined, color: 'bg-ok', run: () => setFinish(true) },
        ]
        const cur = j.status === 'assigned' ? 0 : j.status === 'onway' ? 1 : 2
        return (
          <div className="card mt-4 p-4">
            <div className="mb-3 flex items-center gap-2">{steps.map((st, i) => <div key={st.k} className={`h-1.5 flex-1 rounded-full transition-colors ${i < cur ? 'bg-ok' : i === cur ? 'bg-brand' : 'bg-line'}`} />)}</div>
            <div className="space-y-2.5">
              {steps.map((st, i) => {
                const done = i < cur, now = i === cur
                return (
                  <button key={st.k} disabled={!now || !!busy} onClick={st.run}
                    className={`flex w-full items-center gap-3 rounded-2xl px-4 text-left transition active:scale-[.99] ${now ? `${st.color} py-4 text-white shadow-lift` : done ? 'border border-ok/30 bg-ok/[.06] py-3 text-ok' : 'border border-line bg-card py-3 text-muted'}`}>
                    <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${now ? 'bg-white/20' : done ? 'bg-ok/15' : 'bg-sunk'}`}>{done ? <CheckCircle2 size={20} /> : busy && now ? <RefreshCw size={20} className="animate-spin" /> : <st.icon size={20} />}</span>
                    <span className="flex-1"><span className={`block font-bold ${now ? 'text-[17px]' : ''}`}>{i + 1}. {st.t}</span><span className={`block text-xs ${now ? 'text-white/80' : ''}`}>{done && st.at ? 'Done at ' + fmtWhen(st.at) : now ? (busy || (i === 2 ? 'Photos, notes and customer signature' : 'Tap when ready – saves time and GPS')) : 'Next step'}</span></span>
                  </button>
                )
              })}
            </div>
            {boss && <button className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-bad" onClick={() => setCancel(true)}><XCircle size={13} /> Cancel this job</button>}
          </div>
        )
      })()}

      <section className="card mt-4 p-4">
        <h2 className="mb-4 text-base font-bold">Proof & timeline</h2>
        <ol className="space-y-2.5 text-sm">
          {tl.map(([t, at, link]) => (
            <li key={t} className={`relative flex gap-3 pb-1 ${at ? '' : 'opacity-45'}`}><span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full ${at ? 'bg-ok text-white' : 'border-2 border-line bg-card'}`}>{at ? <CheckCircle2 size={12} /> : null}</span>
              <div><b>{t}</b><div className="text-xs text-muted">{at ? fmtWhen(at) : 'Not yet'}{link ? <> · <a className="font-semibold text-brand underline" href={link} target="_blank" rel="noreferrer">see location</a></> : null}</div></div></li>
          ))}
          {j.status === 'cancelled' && <li className="font-semibold text-bad">Cancelled{j.cancelReason ? ': ' + j.cancelReason : ''}</li>}
        </ol>
        {workMins > 0 && <p className="mt-3 text-sm">Work time at site: <b>{Math.floor(workMins / 60)}h {workMins % 60}m</b></p>}
        {j.km != null && <p className="mt-1 text-sm">Distance from shop: <b>about {j.km} km</b>{trip ? <span className="ml-2 rounded-full bg-accent/15 px-2 py-0.5 text-xs font-bold text-accent">Trip allowance {rupee(settings.rules?.tripAmount ?? 500)}</span> : null}
          {boss && <button className="ml-2 text-xs font-semibold text-brand" onClick={() => setKm(j.km ?? 0)}>change</button>}</p>}
        {j.work && <div className="mt-3 rounded-lg bg-sunk/60 p-3 text-sm"><div className="text-xs font-semibold text-muted">Work done</div>{j.work}</div>}
        {(j.before?.length || j.after?.length) ? (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {j.before?.length ? <div><div className="label">Before</div><div className="flex flex-wrap gap-2">{j.before.map((p) => <ProofImg key={p} path={p} alt="Before photo" className="h-24 w-24" />)}</div></div> : null}
            {j.after?.length ? <div><div className="label">After</div><div className="flex flex-wrap gap-2">{j.after.map((p) => <ProofImg key={p} path={p} alt="After photo" className="h-24 w-24" />)}</div></div> : null}
          </div>) : null}
        {j.signature && <div className="mt-3"><div className="label">Customer signature{j.signedBy ? ' – ' + j.signedBy : ''}</div><ProofImg path={j.signature} alt="Customer signature" className="h-24 w-56 bg-white object-contain" /></div>}
      </section>

      {finish && <FinishModal j={j} onClose={() => setFinish(false)} onDone={async (patch) => {
        const p = await getPos().catch(() => null)
        const done: Job = { ...j, ...patch, status: 'done', doneAt: new Date().toISOString(), doneLat: p?.lat, doneLng: p?.lng }
        saveJob(done)
        // machines sold get a warranty record automatically
        const q = quotes.find((x) => x.id === j.quoteId)
        if (q && (j.type === 'delivery' || j.type === 'installation') && !assets.some((a) => a.quoteId === q.id)) {
          q.items.forEach((it) => {
            const pr = products.find((x) => x.id === it.productId)
            const months = pr?.warrantyMonths || 0
            if (!months) return
            const end = new Date(done.doneAt!); end.setMonth(end.getMonth() + months)
            for (let n = 0; n < it.qty; n++) {
              const a: Asset = { id: uid('m'), customerId: q.customerId || j.customerId, name: j.name, phone: j.phone, place: j.place, machine: it.name, installedAt: done.doneAt!, warrantyEnd: end.toISOString().slice(0, 10), jobId: j.id, quoteId: q.id }
              saveAsset(a)
            }
          })
        }
        setFinish(false); toast('Job finished ✓')
      }} upload={upload} />}
      {cancel && <Confirm text="Cancel this job?" yes="Cancel job" danger onClose={() => setCancel(false)} onYes={() => { saveJob({ ...j, status: 'cancelled', cancelReason: 'Cancelled by ' + me.name }); toast('Job cancelled') }} />}
      {km != null && (
        <Modal title="Distance from shop (km)" onClose={() => setKm(null)}>
          <input type="number" className="input" value={km} onChange={(e) => setKm(+e.target.value)} />
          <p className="mt-2 text-xs text-muted">Worked out from GPS. Change it if the real road distance was different. Above {settings.rules?.tripKm ?? 100} km the trip allowance is added to salary.</p>
          <div className="mt-4 flex justify-end"><button className="btn-primary" onClick={() => { saveJob({ ...j, km }); setKm(null); toast('Saved') }}>Save</button></div>
        </Modal>
      )}
    </div>
  )
}

function FinishModal({ j, onClose, onDone, upload }: { j: Job; onClose: () => void; onDone: (p: Partial<Job>) => Promise<void>; upload: (b: Blob, f: string) => Promise<string> }) {
  const [before, setBefore] = useState<string[]>(j.before || [])
  const [after, setAfter] = useState<string[]>(j.after || [])
  const [work, setWork] = useState(j.work || '')
  const [who, setWho] = useState('')
  const [sig, setSig] = useState<Blob | null>(null)
  const [noSig, setNoSig] = useState(false)
  const [got, setGot] = useState<number | ''>(j.charge || '')
  const [busy, setBusy] = useState(false)
  const ok = after.length > 0 && work.trim() && (sig || noSig)
  const go = async () => {
    setBusy(true)
    try {
      const signature = sig ? await upload(sig, 'sign/' + j.id) : undefined
      await onDone({ before, after, work: work.trim(), signature, signedBy: noSig ? 'Customer not available to sign' : who.trim() || undefined, collected: got === '' ? undefined : +got })
    } catch (e) { toast((e as Error).message); setBusy(false) }
  }
  return (
    <Modal title={`Finish job #${j.no}`} onClose={() => !busy && onClose()} wide>
      <div className="space-y-4">
        <PhotoPicker label="Photos before work (optional)" value={before} onChange={setBefore} folder={'job/' + j.id} />
        <PhotoPicker label="Photos after work (needed)" value={after} onChange={setAfter} folder={'job/' + j.id} />
        <Field label="What did you do? (needed)"><textarea className="input min-h-[70px]" value={work} onChange={(e) => setWork(e.target.value)} placeholder={j.type === 'delivery' ? 'Eg: Delivered and unloaded, machine checked working' : 'Eg: Changed motor belt, tested 20 minutes'} /></Field>
        {(j.charge || j.type === 'service' || j.type === 'amc') && <Field label="Money collected from customer (₹)"><input type="number" className="input" value={got} onChange={(e) => setGot(e.target.value === '' ? '' : +e.target.value)} /></Field>}
        <div>
          <div className="label">Customer signature</div>
          {!noSig && <><input className="input mb-2" placeholder="Customer name" value={who} onChange={(e) => setWho(e.target.value)} /><SignaturePad onChange={setSig} /></>}
          <label className="mt-2 flex items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5" checked={noSig} onChange={(e) => setNoSig(e.target.checked)} /> Customer not available to sign</label>
        </div>
      </div>
      <button className="btn mt-5 w-full bg-ok text-white" disabled={!ok || busy} onClick={go}>{busy ? <RefreshCw size={16} className="animate-spin" /> : <CheckCircle2 size={16} />} {busy ? 'Saving…' : 'Finish job'}</button>
    </Modal>
  )
}
