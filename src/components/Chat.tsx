import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Camera, Copy, Download, FileText, Image as ImageIcon, MapPin, Paperclip, Reply, Smile, User, X, ExternalLink, Phone, Navigation } from 'lucide-react'
import { WaMedia, waBlobUrl } from './media'
import { useStore } from '../store'
import { Modal, toast } from './ui'
import { fmtPhone, mapUrl, telLink, type Msg } from '../lib'

export const REACTIONS = ['👍', '❤️', '😂', '😮', '🙏', '👏']
const EMOJI = '😀 😁 😂 🤣 😊 😍 😘 😎 🤔 😅 😇 🙂 😉 😌 😢 😭 😡 😮 🙏 👍 👎 👌 👏 🙌 🤝 💪 ✌️ 👋 ☝️ ✅ ❌ ⭐ 🔥 💯 🎉 ❤️ 💙 💚 📞 📍 📷 📄 💰 🚚 🔧 🛠️ ⏰ 📅 ☕ 🍰 🍞 🍕 🍳 🥘 ❄️ ⚡ 🏪'.split(' ')

const KIND_LABEL = /^(📷 Photo|🎤 Voice message|🎬 Video|Sticker)$/
const linkify = (t: string): ReactNode[] => t.split(/(https?:\/\/[^\s]+)/g).map((p, i) => i % 2 ? <a key={i} href={p} target="_blank" rel="noreferrer" className="break-all text-[#027eb5] underline">{p}</a> : p)
const kb = (n: number) => n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'

/** A short one-line description of a message, for reply quotes and the chat list. */
export const preview = (m: Msg) => m.kind === 'location' ? '📍 Location' : m.kind === 'contacts' ? m.text : m.kind === 'document' ? '📄 ' + (m.filename || 'Document') : m.text

/** Message body: text, photo, video, voice, document, sticker, location or contact card. */
export function MsgBody({ m, onQuote }: { m: Msg; onQuote?: ReactNode }) {
  let body: ReactNode
  if (m.kind === 'location' && m.loc) {
    body = <a href={mapUrl(m.loc.lat, m.loc.lng)} target="_blank" rel="noreferrer" className="flex min-w-[220px] items-center gap-3 rounded-lg bg-black/[0.04] p-2.5">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-bad/10 text-bad"><MapPin size={20} /></span>
      <span className="min-w-0"><b className="block truncate">{m.loc.name || 'Location'}</b>{m.loc.address && <span className="block truncate text-xs text-[#667781]">{m.loc.address}</span>}<span className="text-xs font-semibold text-[#027eb5]">Open in Maps</span></span>
    </a>
  } else if (m.kind === 'contacts' && m.contacts?.length) {
    body = <div className="min-w-[220px] space-y-2">{m.contacts.map((c, i) => (
      <div key={i} className="rounded-lg bg-black/[0.04] p-2.5">
        <div className="flex items-center gap-2"><span className="grid h-9 w-9 place-items-center rounded-full bg-brand/10 text-brand"><User size={16} /></span><b className="truncate">{c.name}</b></div>
        {c.phones.map((p) => <a key={p} href={telLink(p)} className="mt-1.5 flex items-center gap-1.5 text-sm font-semibold text-[#027eb5]"><Phone size={13} /> {fmtPhone(p)}</a>)}
      </div>))}</div>
  } else if (m.kind === 'document' && (m.media || m.path || m.url)) {
    body = <><DocCard id={m.media} path={m.path} src={m.url} name={m.filename || m.text.replace(/^📄 /, '')} mime={m.mime} />{!m.text.startsWith('📄') && <div className="mt-1 whitespace-pre-wrap">{linkify(m.text)}</div>}</>
  } else if (m.media || m.path || m.url) {
    body = <><WaMedia id={m.media} path={m.path} src={m.url} mime={m.mime} label={m.text} sticker={m.kind === 'sticker'} />{!KIND_LABEL.test(m.text) && !m.text.startsWith('📄') ? <div className="mt-1 whitespace-pre-wrap">{linkify(m.text)}</div> : null}</>
  } else body = <span className="whitespace-pre-wrap break-words">{linkify(m.text)}</span>
  return <>{onQuote}{body}</>
}

function DocCard({ id, path, src, name, mime }: { id?: string; path?: string; src?: string; name: string; mime?: string }) {
  const { fileUrl } = useStore()
  const [busy, setBusy] = useState(false)
  const ext = (name.split('.').pop() || '').slice(0, 4).toUpperCase()
  const open = async (download: boolean) => {
    setBusy(true)
    try {
      const u = src || (path ? await fileUrl(path) : await waBlobUrl(id || ''))
      if (!u) throw new Error('File not found')
      const a = document.createElement('a'); a.href = u; a.target = '_blank'; a.rel = 'noreferrer'
      if (download) a.download = name
      a.click()
    } catch (e) { toast((e as Error).message) } finally { setBusy(false) }
  }
  return (
    <div className="flex min-w-[220px] max-w-[300px] items-center gap-3 rounded-lg bg-black/[0.04] p-2.5">
      <span className={`grid h-11 w-10 shrink-0 place-items-center rounded-md text-[10px] font-bold text-white ${/pdf/i.test(mime || ext) ? 'bg-bad' : /sheet|excel|xls|csv/i.test(mime || ext) ? 'bg-ok' : /word|doc/i.test(mime || ext) ? 'bg-brand' : 'bg-muted'}`}>{ext || <FileText size={16} />}</span>
      <span className="min-w-0 flex-1 truncate text-sm font-semibold">{name}</span>
      <button type="button" onClick={() => open(false)} disabled={busy} className="grid h-8 w-8 place-items-center rounded-full hover:bg-black/5" aria-label="Open document"><ExternalLink size={15} /></button>
      <button type="button" onClick={() => open(true)} disabled={busy} className="grid h-8 w-8 place-items-center rounded-full hover:bg-black/5" aria-label="Download document"><Download size={15} /></button>
    </div>
  )
}

/** The small quoted message shown inside a reply bubble or above the message box. */
export function Quote({ m, who, onClose }: { m: Msg; who: string; onClose?: () => void }) {
  return (
    <div className={`mb-1.5 flex items-stretch gap-2 overflow-hidden rounded-lg bg-black/[0.05] ${onClose ? '' : ''}`}>
      <span className={`w-1 shrink-0 ${m.from === 'us' ? 'bg-ok' : 'bg-violet'}`} />
      <div className="min-w-0 flex-1 py-1.5 pr-2">
        <div className={`text-xs font-bold ${m.from === 'us' ? 'text-ok' : 'text-violet'}`}>{who}</div>
        <div className="truncate text-xs text-[#667781]">{preview(m)}</div>
      </div>
      {onClose && <button type="button" onClick={onClose} className="px-2 text-muted" aria-label="Cancel reply"><X size={16} /></button>}
    </div>
  )
}

/** Top bar shown while a message is selected: react, reply, copy. Works like WhatsApp's long-press. */
export function MsgActions({ m, mine, noReact, onReact, onReply, onClose }: { m: Msg; mine?: string; noReact?: boolean; onReact: (e: string) => void; onReply: () => void; onClose: () => void }) {
  const copy = async () => { try { await navigator.clipboard.writeText(m.kind === 'location' && m.loc ? mapUrl(m.loc.lat, m.loc.lng) : m.text); toast('Copied') } catch { toast('Could not copy') } onClose() }
  return (
    <div className="flex items-center gap-1 border-b border-line bg-card px-2 py-1.5 shadow-soft">
      <button className="grid h-10 w-10 place-items-center rounded-full hover:bg-sunk" onClick={onClose} aria-label="Close"><X size={18} /></button>
      <div className="flex flex-1 items-center gap-0.5 overflow-x-auto">
        {!noReact && REACTIONS.map((e) => <button key={e} onClick={() => onReact(mine === e ? '' : e)} className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-xl hover:bg-sunk ${mine === e ? 'bg-brand/10' : ''}`} aria-label={`React ${e}`}>{e}</button>)}
      </div>
      {m.wamid && <button className="grid h-10 w-10 place-items-center rounded-full hover:bg-sunk" onClick={onReply} aria-label="Reply"><Reply size={18} /></button>}
      <button className="grid h-10 w-10 place-items-center rounded-full hover:bg-sunk" onClick={copy} aria-label="Copy"><Copy size={17} /></button>
    </div>
  )
}

export function EmojiButton({ onPick }: { onPick: (e: string) => void }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="relative hidden sm:block">
      <button type="button" className={`btn-light px-3 ${open ? 'border-brand text-brand' : ''}`} onClick={() => setOpen(!open)} aria-label="Emoji"><Smile size={17} /></button>
      {open && <>
        <div className="fixed inset-0 z-20" onClick={() => setOpen(false)} />
        <div className="absolute bottom-12 left-0 z-30 grid w-[300px] grid-cols-8 gap-0.5 rounded-2xl border border-line bg-card p-2 shadow-pop">
          {EMOJI.map((e) => <button key={e} type="button" className="grid h-9 w-9 place-items-center rounded-lg text-xl hover:bg-sunk" onClick={() => onPick(e)}>{e}</button>)}
        </div>
      </>}
    </div>
  )
}

export type Picked = { file: Blob; name: string; kind: 'image' | 'video' | 'audio' | 'document'; url?: string; note?: string }

const IMG_OK = ['image/jpeg', 'image/png']
const VID_OK = ['video/mp4', 'video/3gpp']
const AUD_OK = ['audio/mpeg', 'audio/mp4', 'audio/aac', 'audio/amr', 'audio/ogg', 'audio/x-m4a']

/** Photos are resized to a sharp JPEG under WhatsApp's 5 MB limit; other files go as they are. */
async function prepare(f: File, asDoc: boolean): Promise<Picked> {
  if (asDoc) return { file: f, name: f.name, kind: 'document' }
  if (f.type.startsWith('image/')) {
    if (IMG_OK.includes(f.type) && f.size < 1.5 * 1048576) return { file: f, name: f.name, kind: 'image', url: URL.createObjectURL(f) }
    try {
      const bmp = await createImageBitmap(f)
      const k = Math.min(1, 2560 / Math.max(bmp.width, bmp.height))
      const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k)
      c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height)
      const b = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', 0.85))
      if (b && b.size < 5 * 1048576) return { file: b, name: f.name.replace(/\.[^.]+$/, '') + '.jpg', kind: 'image', url: URL.createObjectURL(b) }
    } catch { /* fall through */ }
    return { file: f, name: f.name, kind: 'document', note: 'This photo type can only go as a file.' }
  }
  if (f.type.startsWith('video/')) {
    if (VID_OK.includes(f.type) && f.size <= 16 * 1048576) return { file: f, name: f.name, kind: 'video', url: URL.createObjectURL(f) }
    return { file: f, name: f.name, kind: 'document', note: f.size > 16 * 1048576 ? 'Videos over 16 MB go as a file.' : 'This video type (e.g. iPhone .mov) goes as a file. The customer can still play it.' }
  }
  if (AUD_OK.includes(f.type) && f.size <= 16 * 1048576) return { file: f, name: f.name, kind: 'audio' }
  return { file: f, name: f.name, kind: 'document' }
}

/** 📎 menu: gallery, camera, document, location, contact. */
export function AttachButton({ onFile, onLocation, onContact, disabled }: { onFile: (p: Picked) => void; onLocation: () => void; onContact: () => void; disabled?: boolean }) {
  const [open, setOpen] = useState(false)
  const gallery = useRef<HTMLInputElement>(null), camera = useRef<HTMLInputElement>(null), doc = useRef<HTMLInputElement>(null)
  const take = (asDoc: boolean) => async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; e.target.value = ''
    if (!f) return
    if (f.size > 30 * 1048576) return toast('This file is too big. WhatsApp allows files up to 30 MB here.')
    onFile(await prepare(f, asDoc))
  }
  const item = (icon: ReactNode, label: string, color: string, on: () => void) => (
    <button type="button" onClick={() => { setOpen(false); on() }} className="flex flex-col items-center gap-1.5 text-xs font-semibold">
      <span className={`grid h-12 w-12 place-items-center rounded-full text-white ${color}`}>{icon}</span>{label}
    </button>
  )
  return (
    <div className="relative">
      <button type="button" className={`btn-light px-3 ${open ? 'border-brand text-brand' : ''}`} onClick={() => setOpen(!open)} disabled={disabled} aria-label="Attach"><Paperclip size={17} /></button>
      <input ref={gallery} type="file" accept="image/*,video/*" className="hidden" onChange={take(false)} />
      <input ref={camera} type="file" accept="image/*" capture="environment" className="hidden" onChange={take(false)} />
      <input ref={doc} type="file" className="hidden" onChange={take(true)} />
      {open && <>
        <div className="fixed inset-0 z-20" onClick={() => setOpen(false)} />
        <div className="absolute bottom-12 left-0 z-30 grid w-[min(300px,calc(100vw-24px))] grid-cols-3 gap-x-2 gap-y-4 rounded-2xl border border-line bg-card p-4 shadow-pop">
          {item(<FileText size={20} />, 'Document', 'bg-[#7f66ff]', () => doc.current?.click())}
          {item(<Camera size={20} />, 'Camera', 'bg-[#ff2e74]', () => camera.current?.click())}
          {item(<ImageIcon size={20} />, 'Photos & videos', 'bg-[#007bfc]', () => gallery.current?.click())}
          {item(<MapPin size={20} />, 'Location', 'bg-[#1fa855]', onLocation)}
          {item(<User size={20} />, 'Contact', 'bg-[#009de2]', onContact)}
        </div>
      </>}
    </div>
  )
}

/** Preview of a picked file with a caption box, like WhatsApp before sending. */
export function FileSheet({ p, onCancel, onSend }: { p: Picked; onCancel: () => void; onSend: (caption: string) => Promise<void> }) {
  const [cap, setCap] = useState('')
  const [busy, setBusy] = useState(false)
  const go = async () => { setBusy(true); await onSend(cap.trim()); setBusy(false) }
  return (
    <Modal title={p.kind === 'image' ? 'Send photo' : p.kind === 'video' ? 'Send video' : p.kind === 'audio' ? 'Send audio' : 'Send document'} onClose={onCancel}>
      <div className="grid place-items-center rounded-xl bg-sunk p-2">
        {p.kind === 'image' && p.url ? <img src={p.url} alt="" className="max-h-[50vh] max-w-full rounded-lg" />
          : p.kind === 'video' && p.url ? <video src={p.url} controls className="max-h-[50vh] max-w-full rounded-lg" />
          : <div className="flex w-full items-center gap-3 p-3"><FileText size={28} className="text-brand" /><div className="min-w-0"><b className="block truncate">{p.name}</b><span className="text-xs text-muted">{kb(p.file.size)}</span></div></div>}
      </div>
      {p.note && <p className="mt-2 text-xs text-muted">{p.note}</p>}
      {p.kind !== 'audio' && <input className="input mt-3" placeholder="Add a caption (optional)" value={cap} onChange={(e) => setCap(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && !busy && go()} autoFocus aria-label="Caption" />}
      <div className="mt-4 flex justify-end gap-2">
        <button className="btn-light" onClick={onCancel} disabled={busy}>Cancel</button>
        <button className="btn-wa" onClick={go} disabled={busy}>{busy ? 'Sending…' : 'Send'}</button>
      </div>
    </Modal>
  )
}

export function LocationSheet({ shop, onCancel, onSend }: { shop?: { lat: number; lng: number; name: string; address: string }; onCancel: () => void; onSend: (l: { lat: number; lng: number; name?: string; address?: string }) => Promise<void> }) {
  const [busy, setBusy] = useState(false)
  const send = async (l: { lat: number; lng: number; name?: string; address?: string }) => { setBusy(true); await onSend(l); setBusy(false) }
  const mine = () => {
    if (!navigator.geolocation) return toast('This phone cannot share location')
    setBusy(true)
    navigator.geolocation.getCurrentPosition((p) => send({ lat: p.coords.latitude, lng: p.coords.longitude, name: 'My location' }), () => { setBusy(false); toast('Allow location for this site to share it') }, { enableHighAccuracy: true, timeout: 15000 })
  }
  return (
    <Modal title="Send location" onClose={onCancel}>
      <div className="space-y-2">
        {shop && <button className="card flex w-full items-center gap-3 p-3 text-left hover:bg-sunk" disabled={busy} onClick={() => send(shop)}>
          <span className="grid h-10 w-10 place-items-center rounded-full bg-bad/10 text-bad"><MapPin size={18} /></span>
          <span className="min-w-0"><b className="block">Shop location</b><span className="block truncate text-xs text-muted">{shop.name} · {shop.address}</span></span>
        </button>}
        <button className="card flex w-full items-center gap-3 p-3 text-left hover:bg-sunk" disabled={busy} onClick={mine}>
          <span className="grid h-10 w-10 place-items-center rounded-full bg-ok/10 text-ok"><Navigation size={18} /></span>
          <span><b className="block">My current location</b><span className="text-xs text-muted">Where this phone is now</span></span>
        </button>
        {!shop && <p className="text-xs text-muted">Shop location is not set yet (Settings → Set shop location here).</p>}
      </div>
    </Modal>
  )
}

export function ContactSheet({ people, onCancel, onSend }: { people: { name: string; phone: string; sub: string; org?: string }[]; onCancel: () => void; onSend: (c: { name: string; phone: string; org?: string }) => Promise<void> }) {
  const [busy, setBusy] = useState(false)
  return (
    <Modal title="Send a contact" onClose={onCancel}>
      <div className="max-h-[60vh] divide-y divide-line overflow-y-auto">
        {people.map((p) => (
          <button key={p.phone + p.name} disabled={busy} className="flex w-full items-center gap-3 px-1 py-2.5 text-left hover:bg-sunk" onClick={async () => { setBusy(true); await onSend(p); setBusy(false) }}>
            <span className="grid h-10 w-10 place-items-center rounded-full bg-brand/10 text-brand"><User size={17} /></span>
            <span className="min-w-0"><b className="block truncate">{p.name}</b><span className="text-xs text-muted">{p.sub} · {fmtPhone(p.phone)}</span></span>
          </button>
        ))}
      </div>
    </Modal>
  )
}

const TPL_INFO: Record<string, { title: string; hint: string }> = {
  sr_followup: { title: 'Follow up on enquiry', hint: 'What they asked about' },
  sr_followup_ml: { title: 'Follow up on enquiry (Malayalam)', hint: 'What they asked about' },
  sr_quote_ready: { title: 'Quotation ready', hint: 'Quotation number' },
  sr_quote_ready_ml: { title: 'Quotation ready (Malayalam)', hint: 'Quotation number' },
  sr_order_update: { title: 'Order / delivery update', hint: 'The update, e.g. delivery tomorrow 11 AM' },
  sr_service_reminder: { title: 'Service reminder', hint: 'Machine name' },
}
const STATUS_TXT: Record<string, string> = { PENDING: 'Waiting for WhatsApp approval', REJECTED: 'Rejected by WhatsApp', PAUSED: 'Paused by WhatsApp', DISABLED: 'Disabled by WhatsApp' }

/** Pick an approved WhatsApp template, fill the blanks, send. Used after the 24-hour window. */
export function TemplateSheet({ load, guess, onCancel, onSend }: {
  load: () => Promise<import('../lib').WaTemplate[]>
  guess: (name: string, i: number) => string
  onCancel: () => void
  onSend: (t: { name: string; lang: string; params: string[]; text: string }) => Promise<void>
}) {
  const [list, setList] = useState<import('../lib').WaTemplate[] | null>(null)
  const [err, setErr] = useState('')
  const [pick, setPick] = useState<import('../lib').WaTemplate | null>(null)
  const [vals, setVals] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  useEffect(() => { load().then(setList).catch((e) => setErr((e as Error).message)) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const slots = (b: string) => Array.from(new Set((b.match(/\{\{(\d+)\}\}/g) || []).map((x) => Number(x.replace(/\D/g, ''))))).sort((a, b) => a - b)
  const choose = (t: import('../lib').WaTemplate) => { setPick(t); setVals(slots(t.body).map((n) => guess(t.name, n))) }
  const filled = pick ? pick.body.replace(/\{\{(\d+)\}\}/g, (_, n) => vals[Number(n) - 1] || `[${n === '1' ? 'name' : 'blank'}]`) : ''
  const ok = list?.filter((t) => t.status === 'APPROVED') || []
  const waitingT = list?.filter((t) => t.status !== 'APPROVED') || []
  return (
    <Modal title={pick ? (TPL_INFO[pick.name]?.title || pick.name) : 'Send a WhatsApp template'} onClose={onCancel}>
      {!pick ? <>
        <p className="mb-3 text-sm text-muted">The customer hasn't messaged in the last 24 hours, so WhatsApp only allows approved templates. When they reply, you can chat normally again.</p>
        {err && <p className="rounded-xl bg-bad/10 p-3 text-sm text-bad">{err}</p>}
        {list === null && !err && <div className="h-24 animate-pulse rounded-xl bg-sunk" />}
        <div className="space-y-2">
          {ok.map((t) => (
            <button key={t.name + t.language} onClick={() => choose(t)} className="card block w-full p-3 text-left hover:bg-sunk">
              <b className="block">{TPL_INFO[t.name]?.title || t.name}</b>
              <span className="line-clamp-2 text-xs text-muted">{t.body.replace(/\{\{1\}\}/g, '[name]').replace(/\{\{\d+\}\}/g, '[…]')}</span>
            </button>
          ))}
        </div>
        {list && !ok.length && <p className="rounded-xl bg-warn/10 p-3 text-sm">No template is approved yet. WhatsApp usually approves within a few hours. Meanwhile you can call the customer.</p>}
        {waitingT.length > 0 && <div className="mt-3 space-y-1 text-xs text-muted">{waitingT.map((t) => <div key={t.name + t.language}>⏳ {TPL_INFO[t.name]?.title || t.name}: {STATUS_TXT[t.status] || t.status}</div>)}</div>}
      </> : <>
        {slots(pick.body).map((n, i) => (
          <label key={n} className="mb-2 block"><span className="mb-1 block text-xs font-semibold text-muted">{n === 1 ? 'Customer name' : TPL_INFO[pick.name]?.hint || 'Fill in'}</span>
            <input className="input" value={vals[i] || ''} onChange={(e) => setVals(vals.map((v, j) => (j === i ? e.target.value : v)))} /></label>
        ))}
        <div className="mt-3 rounded-2xl rounded-br-md bg-[#d9fdd3] p-3 text-sm text-[#111b21]">{filled}</div>
        <div className="mt-4 flex justify-between gap-2">
          <button className="btn-light" onClick={() => setPick(null)} disabled={busy}>Back</button>
          <button className="btn-wa" disabled={busy || vals.some((v) => !v.trim())} onClick={async () => { setBusy(true); await onSend({ name: pick.name, lang: pick.language, params: vals.map((v) => v.trim()), text: filled }); setBusy(false) }}>{busy ? 'Sending…' : 'Send'}</button>
        </div>
      </>}
    </Modal>
  )
}
