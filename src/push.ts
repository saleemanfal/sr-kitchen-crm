import { sb, SB_URL } from './supabase'

export type Prefs = { on: boolean; sound: boolean; types: Record<string, boolean>; quietFrom: string; quietTo: string }
export const DEFAULT_PREFS: Prefs = { on: true, sound: true, types: { wa: true, lead: true, followup: true, job: true, leave: true, att: true, amc: true }, quietFrom: '', quietTo: '' }

export const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
export const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent)
export const isInstalled = () => window.matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true

const b64 = (s: string) => { const p = '='.repeat((4 - (s.length % 4)) % 4); const r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(r, (c) => c.charCodeAt(0)) }
const device = () => { const u = navigator.userAgent; return (/android/i.test(u) ? 'Android' : isIOS() ? 'iPhone' : /windows/i.test(u) ? 'Windows' : /mac/i.test(u) ? 'Mac' : 'Device') + ' · ' + (/edg/i.test(u) ? 'Edge' : /chrome/i.test(u) ? 'Chrome' : /safari/i.test(u) ? 'Safari' : /firefox/i.test(u) ? 'Firefox' : 'Browser') }

async function currentSub() {
  if (!pushSupported()) return null
  const reg = await navigator.serviceWorker.ready
  return reg.pushManager.getSubscription()
}

/** This phone's saved settings, or null if notifications are not on here. */
export async function myPrefs(): Promise<Prefs | null> {
  const s = await currentSub()
  if (!s || Notification.permission !== 'granted') return null
  const { data } = await sb.from('push_subs').select('prefs').eq('endpoint', s.endpoint).maybeSingle()
  return data ? { ...DEFAULT_PREFS, ...(data.prefs as Prefs) } : null
}

/** If this phone already allows notifications, make sure they go to whoever is signed in now. */
export async function claimPush() {
  if (!pushSupported() || Notification.permission !== 'granted') return
  const s = await currentSub(); if (!s) return
  const j = s.toJSON()
  await sb.rpc('save_push_sub', { p_endpoint: s.endpoint, p_sub: { endpoint: j.endpoint, keys: j.keys }, p_prefs: null, p_device: device() })
}

/** Ask permission and register this phone. */
export async function enablePush(staffId: string, prefs: Prefs = DEFAULT_PREFS) {
  if (!pushSupported()) throw new Error(isIOS() ? 'On iPhone, first add the CRM to the Home Screen (Share → Add to Home Screen), open it from there, then turn on notifications.' : 'This browser cannot show notifications. Use Chrome.')
  const perm = await Notification.requestPermission()
  if (perm !== 'granted') throw new Error('Notifications are blocked. Allow them for this site in the phone / browser settings and try again.')
  const { data, error } = await sb.functions.invoke('notify', { body: {} })
  if (error || !data?.publicKey) throw new Error('Could not set up notifications. Try again.')
  const reg = await navigator.serviceWorker.ready
  let s = await reg.pushManager.getSubscription()
  if (!s) s = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(data.publicKey) })
  const j = s.toJSON()
  void staffId // the server takes the staff from the signed-in login
  const { error: e2 } = await sb.rpc('save_push_sub', { p_endpoint: s.endpoint, p_sub: { endpoint: j.endpoint, keys: j.keys }, p_prefs: prefs, p_device: device() })
  if (e2) throw new Error(e2.message)
}

export async function savePrefs(prefs: Prefs) {
  const s = await currentSub(); if (!s) return
  const { error } = await sb.from('push_subs').update({ prefs, updated_at: new Date().toISOString() }).eq('endpoint', s.endpoint)
  if (error) throw new Error(error.message)
}

export async function disablePush() {
  const s = await currentSub(); if (!s) return
  await sb.from('push_subs').delete().eq('endpoint', s.endpoint)
  await s.unsubscribe().catch(() => {})
}

export async function testPush() {
  const { data, error } = await sb.functions.invoke('notify', { body: { action: 'test' } })
  if (error) throw new Error('Test failed. Try again.')
  return (data as { sent: number }).sent
}

/** Install-app prompt (Android Chrome) */
let deferred: (Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }) | null = null
const listeners = new Set<() => void>()
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e as typeof deferred; listeners.forEach((f) => f()) })
window.addEventListener('appinstalled', () => { deferred = null; listeners.forEach((f) => f()) })
export const canInstall = () => !!deferred
export const onInstallChange = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f) } }
export async function installApp() { if (!deferred) return false; await deferred.prompt(); const r = await deferred.userChoice; deferred = null; listeners.forEach((f) => f()); return r.outcome === 'accepted' }

/** Load a WhatsApp photo / file through the CRM (not stored anywhere). */
export async function waFile(id: string) {
  const { data: s } = await sb.auth.getSession()
  const r = await fetch(`${SB_URL}/functions/v1/wa-media`, { method: 'POST', headers: { Authorization: `Bearer ${s.session?.access_token}`, apikey: 'sb_publishable_0ood2ooPPHu0P_F1ybZerA_XJS80WW1', 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) })
  if (!r.ok) { let m = 'Could not load'; try { m = (await r.json()).error || m } catch { /* */ } throw new Error(m) }
  return URL.createObjectURL(await r.blob())
}
