import { useEffect, useRef, useState } from 'react'
import { Mic, Send, Square, Trash2 } from 'lucide-react'
import { toast } from './ui'

type Rec = import('opus-recorder').default
const MAX = 120
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

/** Mic button → record a WhatsApp voice note (ogg/opus) → listen, delete or send. */
export function VoiceButton({ onSend, disabled, onBusy }: { onSend: (b: Blob, secs: number) => Promise<boolean>; disabled?: boolean; onBusy: (b: boolean) => void }) {
  const [state, setState] = useState<'idle' | 'starting' | 'rec' | 'ready' | 'sending'>('idle')
  const [secs, setSecs] = useState(0)
  const [blob, setBlob] = useState<Blob | null>(null)
  const [url, setUrl] = useState('')
  const rec = useRef<Rec | null>(null)
  const t0 = useRef(0)
  const cancelled = useRef(false)
  const timer = useRef<number>(0)

  useEffect(() => { onBusy(state !== 'idle') }, [state]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { clearInterval(timer.current); rec.current?.close().catch(() => {}) }, [])
  useEffect(() => () => { if (url) URL.revokeObjectURL(url) }, [url])

  const start = async () => {
    if (!navigator.mediaDevices?.getUserMedia) return toast('This phone browser cannot record voice')
    setState('starting'); cancelled.current = false
    try {
      const Recorder = (await import('opus-recorder')).default
      const r = new Recorder({ encoderPath: './opus/encoderWorker.min.js', numberOfChannels: 1, encoderSampleRate: 48000, encoderApplication: 2048, streamPages: false, mediaTrackConstraints: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } })
      r.ondataavailable = (data) => {
        if (cancelled.current) return
        const b = new Blob([data as BlobPart], { type: 'audio/ogg' })
        setBlob(b); setUrl(URL.createObjectURL(b)); setState('ready')
      }
      rec.current = r
      await r.start()
      t0.current = Date.now(); setSecs(0); setState('rec')
      timer.current = window.setInterval(() => {
        const s = (Date.now() - t0.current) / 1000; setSecs(s)
        if (s >= MAX) stop()
      }, 250)
    } catch (e) {
      setState('idle')
      const n = (e as Error).name
      toast(n === 'NotAllowedError' ? 'Allow the microphone for this site to record voice' : 'Could not start the microphone')
    }
  }
  const stop = () => {
    clearInterval(timer.current)
    const s = (Date.now() - t0.current) / 1000; setSecs(s)
    if (s < 1) { cancel(); return toast('Hold on a little longer — recording was too short') }
    rec.current?.stop().catch(() => {})
  }
  const cancel = () => {
    cancelled.current = true; clearInterval(timer.current)
    rec.current?.stop().catch(() => {}); rec.current?.close().catch(() => {}); rec.current = null
    setBlob(null); setUrl(''); setSecs(0); setState('idle')
  }
  const send = async () => {
    if (!blob) return
    setState('sending')
    const ok = await onSend(blob, secs)
    if (ok) { rec.current?.close().catch(() => {}); rec.current = null; setBlob(null); setUrl(''); setSecs(0); setState('idle') }
    else setState('ready')
  }

  if (state === 'idle' || state === 'starting')
    return <button type="button" className="btn-wa px-4" onClick={start} disabled={disabled || state === 'starting'} aria-label="Record voice message"><Mic size={17} /></button>

  return (
    <div className="absolute inset-0 z-10 flex items-center gap-2 bg-card">
      <button type="button" className="btn-light px-3 text-bad" onClick={cancel} disabled={state === 'sending'} aria-label="Delete recording"><Trash2 size={16} /></button>
      {state === 'rec' ? (
        <div className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-line px-3 py-2.5">
          <span className="h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-bad" />
          <span className="num text-sm font-semibold">{mmss(secs)}</span>
          <span className="truncate text-xs text-muted">Recording… speak now</span>
        </div>
      ) : (
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {url && <audio controls src={url} className="h-10 min-w-0 flex-1" />}
          <span className="num shrink-0 text-xs text-muted">{mmss(secs)}</span>
        </div>
      )}
      {state === 'rec'
        ? <button type="button" className="btn bg-bad px-4 text-white" onClick={stop} aria-label="Stop recording"><Square size={15} fill="currentColor" /></button>
        : <button type="button" className="btn-wa px-4" onClick={send} disabled={state === 'sending'} aria-label="Send voice message"><Send size={16} /></button>}
    </div>
  )
}
