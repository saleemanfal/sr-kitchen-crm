import { useEffect, useRef, useState } from 'react'
import { Camera, Eraser, ImagePlus, X } from 'lucide-react'
import { useStore } from '../store'

export type Pos = { lat: number; lng: number; acc: number }

/** Phone location (GPS). Asks for a fresh, accurate reading. */
export function getPos(): Promise<Pos> {
  return new Promise((ok, no) => {
    if (!navigator.geolocation) return no(new Error('This phone does not support location'))
    navigator.geolocation.getCurrentPosition(
      (p) => ok({ lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy }),
      (e) => no(new Error(e.code === 1 ? 'Location permission is blocked. Allow location for this site in the browser settings and try again.' : 'Could not get your location. Turn on GPS and try again.')),
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 },
    )
  })
}

/** Shrinks a camera photo so it uploads fast on mobile data. */
export async function shrink(file: Blob, max = 1280): Promise<Blob> {
  const img = await createImageBitmap(file).catch(() => null)
  if (!img) return file
  const k = Math.min(1, max / Math.max(img.width, img.height))
  const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k)
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
  return new Promise((r) => c.toBlob((b) => r(b || file), 'image/jpeg', 0.75))
}

/** A stored photo (selfie, job photo, signature). */
export function ProofImg({ path, className = '', alt }: { path?: string; className?: string; alt: string }) {
  const { fileUrl } = useStore()
  const [url, setUrl] = useState('')
  useEffect(() => { let on = true; if (path) fileUrl(path).then((u) => on && setUrl(u)); return () => { on = false } }, [path]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!path) return null
  return url ? <a href={url} target="_blank" rel="noreferrer"><img src={url} alt={alt} className={`rounded-lg border border-line object-cover ${className}`} /></a> : <div className={`animate-pulse rounded-lg bg-sunk ${className}`} />
}

/** Take or pick photos; uploads them and returns the stored paths. */
export function PhotoPicker({ value, onChange, folder, label, front }: { value: string[]; onChange: (v: string[]) => void; folder: string; label: string; front?: boolean }) {
  const { upload } = useStore()
  const [busy, setBusy] = useState(0)
  const [err, setErr] = useState('')
  const add = async (files: FileList | null) => {
    if (!files?.length) return
    setErr(''); setBusy(files.length)
    const out: string[] = []
    for (const f of Array.from(files)) {
      try { out.push(await upload(await shrink(f), folder)) } catch (e) { setErr((e as Error).message) }
      setBusy((b) => b - 1)
    }
    onChange([...value, ...out])
  }
  return (
    <div>
      <div className="label">{label}</div>
      <div className="flex flex-wrap gap-2">
        {value.map((p) => (
          <div key={p} className="relative"><ProofImg path={p} alt={label} className="h-20 w-20" />
            <button type="button" className="absolute -right-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-bad text-white" onClick={() => onChange(value.filter((x) => x !== p))} aria-label="Remove photo"><X size={13} /></button></div>
        ))}
        {Array.from({ length: busy }, (_, i) => <div key={i} className="h-20 w-20 animate-pulse rounded-lg bg-sunk" />)}
        <label className="grid h-20 w-20 cursor-pointer place-items-center rounded-lg border-2 border-dashed border-line text-muted hover:border-brand hover:text-brand">
          <span className="flex flex-col items-center text-[11px] font-semibold"><ImagePlus size={20} />Add photo</span>
          <input type="file" accept="image/*" capture={front ? 'user' : 'environment'} multiple={!front} className="sr-only" onChange={(e) => { add(e.target.files); e.target.value = '' }} />
        </label>
      </div>
      {err && <p className="mt-1 text-xs text-bad">{err}</p>}
    </div>
  )
}

/** One selfie from the front camera. */
export function SelfieButton({ onDone }: { onDone: (blob: Blob) => void }) {
  return (
    <label className="btn-light w-full cursor-pointer"><Camera size={16} /> Take selfie
      <input type="file" accept="image/*" capture="user" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) onDone(await shrink(f, 720)) }} />
    </label>
  )
}

/** Customer signs on the phone screen with a finger. */
export function SignaturePad({ onChange }: { onChange: (b: Blob | null) => void }) {
  const c = useRef<HTMLCanvasElement>(null)
  const drawing = useRef(false)
  const [empty, setEmpty] = useState(true)
  useEffect(() => {
    const cv = c.current!; const r = cv.getBoundingClientRect(); const k = window.devicePixelRatio || 1
    cv.width = r.width * k; cv.height = r.height * k
    const x = cv.getContext('2d')!; x.scale(k, k); x.lineWidth = 2.4; x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = '#13243d'
    x.fillStyle = '#fff'; x.fillRect(0, 0, r.width, r.height)
  }, [])
  const pt = (e: React.PointerEvent) => { const r = c.current!.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }
  const done = () => { if (!drawing.current) return; drawing.current = false; c.current!.toBlob((b) => onChange(b), 'image/png') }
  const clear = () => { const cv = c.current!; const x = cv.getContext('2d')!; x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.restore(); setEmpty(true); onChange(null) }
  return (
    <div>
      <div className="relative">
        <canvas ref={c} className="h-40 w-full touch-none rounded-lg border-2 border-line bg-white"
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drawing.current = true; setEmpty(false); const [x, y] = pt(e); const g = c.current!.getContext('2d')!; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 0.1, y); g.stroke() }}
          onPointerMove={(e) => { if (!drawing.current) return; const [x, y] = pt(e); const g = c.current!.getContext('2d')!; g.lineTo(x, y); g.stroke() }}
          onPointerUp={done} onPointerCancel={done} aria-label="Signature box" />
        {empty && <span className="pointer-events-none absolute inset-0 grid place-items-center text-sm text-muted">Customer signs here</span>}
      </div>
      <button type="button" className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-muted" onClick={clear}><Eraser size={13} /> Clear</button>
    </div>
  )
}

const mediaCache = new Map<string, string>()
/** Load a WhatsApp file (kept by WhatsApp, not by us) as a local link, once per session. */
export async function waBlobUrl(id: string) {
  const hit = mediaCache.get(id); if (hit) return hit
  const { waFile } = await import('../push')
  const u = await waFile(id); mediaCache.set(id, u); return u
}
/** A photo, voice note, video, sticker or file sent on WhatsApp. */
/** `id` = WhatsApp media id; `path` = a file kept in storage (Facebook / Instagram); `src` = a direct link. */
export function WaMedia({ id, path, src, mime, label, sticker }: { id?: string; path?: string; src?: string; mime?: string; label: string; sticker?: boolean }) {
  const { fileUrl } = useStore()
  const key = path || id || src || ''
  const [url, setUrl] = useState(src || mediaCache.get(key) || '')
  const [err, setErr] = useState('')
  const [big, setBig] = useState(false)
  useEffect(() => {
    if (url) return
    let on = true
    const get = path ? fileUrl(path).then((u) => { if (!u) throw new Error('File not found'); mediaCache.set(path, u); return u }) : waBlobUrl(id || '')
    get.then((u) => { if (on) setUrl(u) }).catch((e) => on && setErr((e as Error).message))
    return () => { on = false }
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
  const kind = (mime || '').split('/')[0]
  if (err) return <div className="text-xs text-[#667781]">{label} · {err}</div>
  if (!url) return <div className="h-32 w-48 animate-pulse rounded-md bg-black/5" aria-label="Loading file" />
  if (sticker) return <img src={url} alt="Sticker" className="h-32 w-32 object-contain" />
  if (kind === 'image') return (<>
    <button onClick={() => setBig(true)} className="block"><img src={url} alt={label} className="max-h-64 max-w-full rounded-md" /></button>
    {big && <div className="fixed inset-0 z-50 grid place-items-center bg-black/85 p-4" onClick={() => setBig(false)}><img src={url} alt={label} className="max-h-full max-w-full" /><button className="absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-full bg-white/90" aria-label="Close"><X size={18} /></button></div>}
  </>)
  if (kind === 'audio') return <audio controls src={url} className="max-w-[260px]" />
  if (kind === 'video') return <video controls src={url} className="max-h-64 max-w-full rounded-md" />
  return <a href={url} target="_blank" rel="noreferrer" className="font-semibold text-brand underline">{label} – open</a>
}
