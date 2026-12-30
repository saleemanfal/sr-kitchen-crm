import { useState } from 'react'
import { LogIn, LogOut, MapPin, RefreshCw } from 'lucide-react'
import { useStore } from '../store'
import { Modal, toast } from './ui'
import { SelfieButton, getPos } from './media'
import { ATT_LABEL, ATT_TONE, dayKey, fmtTime, hoursWorked, minsToHrs } from '../lib'

/** Check in / check out. The server checks that the phone is really at the shop (or at a job site for field staff). */
export default function CheckIn({ compact }: { compact?: boolean }) {
  const { att, me, checkIn, checkOut, settings, upload } = useStore()
  const [open, setOpen] = useState(false)
  const [selfie, setSelfie] = useState<Blob | null>(null)
  const [busy, setBusy] = useState('')
  const [err, setErr] = useState('')
  const today = att.find((a) => a.staffId === me.id && a.date === dayKey(new Date()))
  const field = me.role === 'technician'
  if (me.role === 'freelancer') return null

  const go = async () => {
    setErr('')
    try {
      setBusy('Checking your location…')
      const pos = await getPos()
      let path: string | undefined
      if (selfie) { setBusy('Saving selfie…'); path = await upload(selfie, 'selfie/' + me.id) }
      setBusy('Marking attendance…')
      const a = await checkIn(pos, path)
      setOpen(false); setSelfie(null)
      toast(`Checked in at ${fmtTime(a.in!)}${a.status === 'late' ? ' (late)' : ''}`)
    } catch (e) { setErr((e as Error).message) } finally { setBusy('') }
  }
  const out = async () => {
    try { const pos = await getPos().catch(() => undefined); await checkOut(pos); toast('Checked out. Have a good evening!') } catch (e) { toast((e as Error).message) }
  }

  return (
    <div className={`card flex flex-wrap items-center gap-3 ${compact ? 'p-3' : 'p-4'}`}>
      <div className={`grid h-11 w-11 place-items-center rounded-full ${today?.in ? 'bg-ok/15 text-ok' : 'bg-accent/15 text-accent'}`}>{today?.in ? <LogIn size={20} /> : <MapPin size={20} />}</div>
      <div className="min-w-0 flex-1">
        {today?.in ? (
          <>
            <div className="font-bold">Checked in at {fmtTime(today.in)} <span className={`ml-1 rounded-full px-2 py-0.5 text-xs ${ATT_TONE[today.status]}`}>{ATT_LABEL[today.status]}</span></div>
            <div className="text-xs text-muted">{today.place}{today.out ? ` · checked out ${fmtTime(today.out)}` : ` · working ${minsToHrs(hoursWorked(today) * 60)}`}</div>
          </>
        ) : today?.status === 'leave' ? <div className="font-bold">You are on leave today</div> : (
          <><div className="font-bold">You have not checked in today</div><div className="text-xs text-muted">Office time {settings.startTime}. Late after {settings.lateAfter}.{field ? ' Check in at the shop or at your job site.' : ' Check in at the shop.'}</div></>
        )}
      </div>
      {!today?.in && today?.status !== 'leave' && <button className="btn-accent" onClick={() => { setErr(''); setOpen(true) }}><LogIn size={16} /> Check in</button>}
      {today?.in && !today.out && <button className="btn-light" onClick={out}><LogOut size={16} /> Check out</button>}
      {open && (
        <Modal title="Check in" onClose={() => !busy && setOpen(false)}>
          <ol className="space-y-4 text-sm">
            <li><b>1. Selfie</b> <span className="text-muted">– shows it is really you</span>
              <div className="mt-2">{selfie ? <div className="flex items-center gap-3"><img src={URL.createObjectURL(selfie)} alt="Your selfie" className="h-20 w-20 rounded-lg object-cover" /><button className="text-xs font-semibold text-brand" onClick={() => setSelfie(null)}>Take again</button></div> : <SelfieButton onDone={setSelfie} />}</div></li>
            <li><b>2. Location</b> <span className="text-muted">– the CRM checks that you are {field ? 'at the shop or at your job site' : 'at the shop'}. Keep GPS on.</span></li>
          </ol>
          {err && <div role="alert" className="mt-4 rounded-lg bg-bad/10 p-3 text-sm font-semibold text-bad">{err}</div>}
          <button className="btn-accent mt-5 w-full" disabled={!selfie || !!busy} onClick={go}>{busy ? <><RefreshCw size={16} className="animate-spin" /> {busy}</> : <><LogIn size={16} /> {err ? 'Try again' : 'Check in now'}</>}</button>
        </Modal>
      )}
    </div>
  )
}
