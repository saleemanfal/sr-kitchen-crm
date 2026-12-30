import { useEffect, useState } from 'react'
import { BellOff, BellRing, Download, RefreshCw, Send, Smartphone } from 'lucide-react'
import { useStore } from '../store'
import { Field, Header, toast } from '../components/ui'
import { DEFAULT_PREFS, canInstall, disablePush, enablePush, installApp, isInstalled, isIOS, myPrefs, onInstallChange, pushSupported, savePrefs, testPush, type Prefs } from '../push'
import { isBoss } from '../lib'

const TYPES: { k: string; t: string; who: 'all' | 'office' | 'boss' }[] = [
  { k: 'wa', t: 'New WhatsApp messages', who: 'office' },
  { k: 'lead', t: 'New leads given to me', who: 'office' },
  { k: 'followup', t: 'Follow-up time reminders', who: 'office' },
  { k: 'job', t: 'Delivery & service jobs', who: 'all' },
  { k: 'leave', t: 'Leave requests & answers', who: 'all' },
  { k: 'att', t: 'Staff not checked in', who: 'boss' },
  { k: 'amc', t: 'Warranty / AMC ending', who: 'office' },
]

function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className={`relative h-7 w-12 shrink-0 rounded-full transition ${on ? 'bg-brand' : 'bg-line'}`}>
      <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${on ? 'left-[22px]' : 'left-0.5'}`} />
    </button>
  )
}

export default function Notify() {
  const { me } = useStore()
  const [prefs, setPrefs] = useState<Prefs | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [, force] = useState(0)
  useEffect(() => { myPrefs().then((p) => { setPrefs(p); setLoading(false) }).catch(() => setLoading(false)); return onInstallChange(() => force((n) => n + 1)) }, [])

  const office = isBoss(me.role) || me.role === 'sales' || me.role === 'office'
  const types = TYPES.filter((t) => t.who === 'all' || (t.who === 'office' && office) || (t.who === 'boss' && isBoss(me.role)))
  const blocked = pushSupported() && Notification.permission === 'denied'

  const turnOn = async () => {
    setBusy(true)
    try { await enablePush(me.id, prefs || DEFAULT_PREFS); setPrefs(prefs || DEFAULT_PREFS); toast('Notifications turned on'); testPush().catch(() => {}) } catch (e) { toast((e as Error).message) } finally { setBusy(false) }
  }
  const change = async (p: Prefs) => { setPrefs(p); try { await savePrefs(p) } catch (e) { toast((e as Error).message) } }
  const off = async () => { setBusy(true); try { await disablePush(); setPrefs(null); toast('Notifications turned off on this phone') } finally { setBusy(false) } }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Header title="Notifications" sub="Get a pop-up with sound and vibration on this phone, even when the CRM is closed." />

      {!isInstalled() && (
        <section className="card flex flex-wrap items-center gap-3 p-4">
          <Smartphone className="text-brand" />
          <div className="min-w-0 flex-1 text-sm"><b>Install the CRM on this phone</b>
            <div className="text-xs text-muted">{isIOS() ? 'Tap the Share button in Safari, then “Add to Home Screen”. Open the CRM from the new icon.' : canInstall() ? 'Opens full screen like a normal app, with the SR icon.' : 'In Chrome tap ⋮ → “Install app” or “Add to Home screen”.'}</div></div>
          {canInstall() && <button className="btn-primary" onClick={() => installApp()}><Download size={16} /> Install app</button>}
        </section>
      )}

      <section className="card p-4">
        {loading ? <div className="h-10 animate-pulse rounded-lg bg-sunk" /> : prefs ? (
          <div className="flex items-center gap-3">
            <BellRing className={prefs.on ? 'text-ok' : 'text-muted'} />
            <div className="flex-1"><b>{prefs.on ? 'Notifications are on' : 'Notifications are muted'}</b><div className="text-xs text-muted">On this phone</div></div>
            <Switch on={prefs.on} onChange={(v) => change({ ...prefs, on: v })} label="Notifications on or muted" />
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <BellOff className="text-muted" />
            <div className="min-w-0 flex-1 text-sm"><b>Notifications are off on this phone</b>
              <div className="text-xs text-muted">{blocked ? 'They are blocked. Open the site settings (🔒 next to the address) → Notifications → Allow, then tap the button.' : isIOS() && !isInstalled() ? 'On iPhone, add the CRM to the Home Screen first and open it from there.' : 'Tap the button and choose “Allow”.'}</div></div>
            <button className="btn-accent" disabled={busy} onClick={turnOn}>{busy ? <RefreshCw size={16} className="animate-spin" /> : <BellRing size={16} />} Turn on</button>
          </div>
        )}
      </section>

      {prefs && (
        <>
          <section className={`card divide-y divide-line ${prefs.on ? '' : 'opacity-50'}`}>
            <div className="flex items-center gap-3 p-4"><div className="flex-1"><b>Sound & vibration</b><div className="text-xs text-muted">Off = silent pop-up only</div></div><Switch on={prefs.sound} onChange={(v) => change({ ...prefs, sound: v })} label="Sound and vibration" /></div>
            {types.map((t) => (
              <div key={t.k} className="flex items-center gap-3 px-4 py-3"><div className="flex-1 text-sm font-semibold">{t.t}</div><Switch on={prefs.types[t.k] !== false} onChange={(v) => change({ ...prefs, types: { ...prefs.types, [t.k]: v } })} label={t.t} /></div>
            ))}
          </section>
          <section className="card p-4">
            <b>Quiet hours</b><div className="text-xs text-muted">No notifications between these times. Leave empty for always on.</div>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <Field label="From"><input type="time" className="input" value={prefs.quietFrom} onChange={(e) => change({ ...prefs, quietFrom: e.target.value })} /></Field>
              <Field label="To"><input type="time" className="input" value={prefs.quietTo} onChange={(e) => change({ ...prefs, quietTo: e.target.value })} /></Field>
            </div>
          </section>
          <div className="flex flex-wrap justify-between gap-2">
            <button className="btn-light" onClick={async () => { try { const n = await testPush(); toast(n ? 'Test sent – check your notifications' : 'Nothing sent. Notifications may be muted.') } catch (e) { toast((e as Error).message) } }}><Send size={15} /> Send a test</button>
            <button className="btn-light text-bad" disabled={busy} onClick={off}><BellOff size={15} /> Turn off on this phone</button>
          </div>
        </>
      )}
      <p className="text-xs text-muted">Settings are saved for this phone only. Each person turns notifications on on their own phone.</p>
    </div>
  )
}
