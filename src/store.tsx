import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { sb, errText, loginEmail } from './supabase'
import { toast } from './components/ui'
import { PRODUCTS_FALLBACK, SETTINGS_FALLBACK } from './seed'
import { cleanPhone, dayKey, isBoss, uid, type Activity, type Asset, type Att, type Channel, type Customer, type Data, type Job, type Lead, type Leave, type Msg, type Payroll, type Product, type Quote, type Role, type Settings, type Skill, type Source, type Staff, type Status, type WaTemplate } from './lib'

export type UpdateInput = { channel: Channel; status: Status; note?: string; nextAt?: string; lostReason?: string }
export type NewLead = { name: string; phone: string; place?: string; business?: string; interest?: string; source: Source; ad?: string; note?: string; assignedTo?: string; firstMsg?: string }

type Coll = 'staff' | 'products' | 'leads' | 'quotes' | 'customers' | 'att' | 'leaves' | 'jobs' | 'assets' | 'payroll'
const KIND: Record<Coll, string> = { staff: 'staff', products: 'product', leads: 'lead', quotes: 'quote', customers: 'customer', att: 'att', leaves: 'leave', jobs: 'job', assets: 'asset', payroll: 'pay' }
const COLL: Record<string, Coll> = Object.fromEntries(Object.entries(KIND).filter(([c]) => c !== 'payroll').map(([c, k]) => [k, c as Coll]))
const SAVED: Coll[] = ['products', 'leads', 'quotes', 'customers', 'att', 'leaves', 'jobs', 'assets', 'payroll']
const idOf = (c: Coll, x: { id?: string; staffId?: string; date?: string }) => (c === 'att' ? `${x.staffId}_${x.date}` : x.id!)

const EMPTY: Data = { settings: SETTINGS_FALLBACK, staff: [], products: PRODUCTS_FALLBACK, leads: [], quotes: [], customers: [], att: [], leaves: [], jobs: [], assets: [], pay: {}, payroll: [] }

const sortLeads = (l: Lead[]) => l.sort((a, b) => (b.lastMsgAt || b.createdAt).localeCompare(a.lastMsgAt || a.createdAt))

/** Turn the rows of the records table into the app's data. */
function build(rows: { kind: string; id: string; data: Record<string, unknown> }[]): Data {
  const d: Data = { ...EMPTY, staff: [], products: [], leads: [], quotes: [], customers: [], att: [], leaves: [], jobs: [], assets: [], pay: {}, payroll: [] }
  for (const r of rows) {
    if (r.kind === 'settings') d.settings = { ...SETTINGS_FALLBACK, ...(r.data as unknown as Settings) }
    else if (r.kind === 'pay') {
      if (r.id.includes('_')) d.payroll.push(r.data as unknown as Payroll)
      else d.pay[r.id] = r.data as { id: string; salary: number }
    } else if (COLL[r.kind]) (d[COLL[r.kind]] as unknown[]).push(r.data)
  }
  d.leads = sortLeads(d.leads.map(fixLead))
  d.quotes.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  d.jobs.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  return d
}
const fixLead = (l: Lead): Lead => ({ ...l, msgs: l.msgs || [], activities: l.activities || [], unread: l.unread || 0 })

function useStoreValue() {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(false)
  const [loading, setLoading] = useState(false)
  const [meId, setMeId] = useState<string | null>(null)
  const [myRole, setMyRole] = useState<Role | null>(null)
  const [data, setData] = useState<Data>(EMPTY)
  const ref = useRef(data)
  const [incoming, setIncoming] = useState<Lead | null>(null)
  const [online, setOnline] = useState(true)
  const chain = useRef<Promise<unknown>>(Promise.resolve())

  // ---------- auth & loading ----------
  const loadAll = useCallback(async () => {
    const rows: { kind: string; id: string; data: Record<string, unknown> }[] = []
    for (let from = 0; ; from += 1000) {
      const { data: page, error } = await sb.from('records').select('kind,id,data').range(from, from + 999)
      if (error) throw error
      rows.push(...(page as typeof rows))
      if (!page || page.length < 1000) break
    }
    const d = build(rows)
    ref.current = d; setData(d)
  }, [])

  useEffect(() => {
    sb.auth.getSession().then(({ data: s }) => { setSession(s.session); if (!s.session) setReady(true) })
    const { data: sub } = sb.auth.onAuthStateChange((_e, s) => { setSession(s); if (!s) { setMeId(null); setMyRole(null); ref.current = EMPTY; setData(EMPTY); setReady(true) } })
    return () => sub.subscription.unsubscribe()
  }, [])

  const userId = session?.user.id
  useEffect(() => {
    if (!userId) return
    let stop = false
    setLoading(true)
    ;(async () => {
      try {
        const { data: m, error } = await sb.from('members').select('staff_id, role, active').eq('user_id', userId).maybeSingle()
        if (error) throw error
        if (!m || !m.active) { toast('This login is switched off. Ask the owner.'); await sb.auth.signOut(); return }
        await loadAll()
        if (stop) return
        setMeId(m.staff_id); setMyRole(m.role as Role)
      } catch (e) { toast(errText(e)) } finally { if (!stop) { setLoading(false); setReady(true) } }
    })()
    return () => { stop = true }
  }, [userId, loadAll])

  // ---------- live updates from other phones / WhatsApp ----------
  const meRef = useRef<{ id: string | null; role: Role | null }>({ id: null, role: null })
  meRef.current = { id: meId, role: myRole }
  useEffect(() => {
    if (!meId) return
    const ch = sb.channel('records-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'records' }, (p) => {
        const row = (p.new && Object.keys(p.new).length ? p.new : p.old) as { kind: string; id: string; data?: Record<string, unknown> }
        if (!row?.kind) return
        applyRemote(row.kind, row.id, p.eventType === 'DELETE' ? null : (row.data ?? null), p.eventType === 'INSERT')
      })
      .subscribe((st) => setOnline(st === 'SUBSCRIBED'))
    const back = () => { if (document.visibilityState === 'visible') loadAll().catch(() => {}) }
    document.addEventListener('visibilitychange', back)
    window.addEventListener('online', back)
    return () => { sb.removeChannel(ch); document.removeEventListener('visibilitychange', back); window.removeEventListener('online', back) }
  }, [meId, loadAll]) // eslint-disable-line react-hooks/exhaustive-deps

  function applyRemote(kind: string, id: string, rec: Record<string, unknown> | null, inserted: boolean) {
    const d = ref.current
    let n: Data | null = null
    if (kind === 'settings' && rec) n = { ...d, settings: { ...SETTINGS_FALLBACK, ...(rec as unknown as Settings) } }
    else if (kind === 'pay') {
      if (id.includes('_')) n = { ...d, payroll: rec ? [...d.payroll.filter((x) => x.id !== id), rec as unknown as Payroll] : d.payroll.filter((x) => x.id !== id) }
      else { const pay = { ...d.pay }; if (rec) pay[id] = rec as { id: string; salary: number }; else delete pay[id]; n = { ...d, pay } }
    } else if (COLL[kind]) {
      const c = COLL[kind]
      const list = d[c] as unknown as { id?: string }[]
      const cur = list.find((x) => idOf(c, x as never) === id)
      if (rec && cur && JSON.stringify(cur) === JSON.stringify(rec)) return
      let next = rec ? (cur ? list.map((x) => (x === cur ? rec : x)) : [rec, ...list]) : list.filter((x) => x !== cur)
      if (c === 'leads') {
        next = sortLeads((next as Lead[]).map(fixLead))
        const l = rec as unknown as Lead | null
        const me = meRef.current
        if (l && (isBoss(me.role!) || l.assignedTo === me.id)) {
          const lastBefore = (cur as Lead | undefined)?.msgs?.length || 0
          const m = l.msgs?.[l.msgs.length - 1]
          if (inserted || (m && m.from === 'them' && (l.msgs?.length || 0) > lastBefore)) { setIncoming(fixLead(l)); ping() }
        }
      }
      n = { ...d, [c]: next } as Data
    }
    if (n) { ref.current = n; setData(n) }
  }

  // ---------- saving: compare old and new data, write only what changed ----------
  const queue = (f: () => Promise<unknown>) => { chain.current = chain.current.then(f).catch((e) => toast('Not saved: ' + errText(e))); return chain.current }
  function persist(prev: Data, next: Data) {
    if (prev.settings !== next.settings) queue(async () => { const { error } = await sb.from('records').upsert({ kind: 'settings', id: 'main', data: next.settings }); if (error) throw error })
    for (const c of SAVED) {
      const a = prev[c] as unknown as object[], b = next[c] as unknown as object[]
      if (a === b) continue
      const before = new Map(a.map((x) => [idOf(c, x as never), x]))
      const after = new Set<string>()
      for (const x of b) {
        const id = idOf(c, x as never); after.add(id)
        if (before.get(id) === x) continue
        if (c === 'leads') queue(async () => {
          const { data: merged, error } = await sb.rpc('save_lead', { p_id: id, p_data: x })
          if (error) throw error
          if (merged && JSON.stringify(merged) !== JSON.stringify(x)) applyRemote('lead', id, merged as Record<string, unknown>, false)
        })
        else queue(async () => { const { error } = await sb.from('records').upsert({ kind: KIND[c], id, data: x }); if (error) throw error })
      }
      for (const id of before.keys()) if (!after.has(id)) queue(async () => { const { error } = await sb.from('records').delete().eq('kind', KIND[c]).eq('id', id); if (error) throw error })
    }
  }
  const upd = (f: (d: Data) => Data) => { const prev = ref.current; const n = f(prev); ref.current = n; setData(n); persist(prev, n) }

  // ---------- who am I ----------
  const me: Staff = data.staff.find((s) => s.id === meId) || { id: meId || '', name: '', role: myRole || 'sales', phone: '', active: true }
  if (myRole) me.role = myRole
  const loggedIn = !!session && !!meId
  const name = useCallback((id: string) => (id === 'system' ? 'CRM' : data.staff.find((s) => s.id === id)?.name || '—'), [data.staff])
  const signIn = async (login: string, password: string) => {
    const { error } = await sb.auth.signInWithPassword({ email: loginEmail(login), password })
    if (error) throw new Error(errText(error))
  }
  const signOut = async () => { await sb.auth.signOut(); location.hash = '' }

  const act = (by: string, a: Omit<Activity, 'id' | 'by' | 'at'>): Activity => ({ id: uid('a'), at: new Date().toISOString(), by, ...a })
  const mutateLead = (id: string, f: (l: Lead) => Lead) => upd((d) => ({ ...d, leads: d.leads.map((l) => (l.id === id ? f(l) : l)) }))

  // ---------- leads ----------
  const addLeads = (rows: NewLead[], by: string) => {
    const added: Lead[] = [], dupes: NewLead[] = []
    upd((d) => {
      const seen = new Set(d.leads.map((l) => l.phone))
      const sales = d.staff.filter((s) => s.role === 'sales' && s.active)
      let rr = Math.floor(Math.random() * 1000)
      const fresh: Lead[] = []
      for (const r of rows) {
        const phone = cleanPhone(r.phone)
        if (!phone || seen.has(phone)) { dupes.push(r); continue }
        seen.add(phone)
        let to = r.assignedTo
        if (!to) { to = sales.length ? sales[rr % sales.length].id : by; rr++ }
        const now = new Date().toISOString()
        const who = d.staff.find((s) => s.id === to)?.name
        fresh.push({
          id: uid('l'), name: r.name.trim() || 'Customer', phone, place: r.place, business: r.business, interest: r.interest, source: r.source, ad: r.ad,
          status: 'new', assignedTo: to, createdAt: now, unread: 0, msgs: [],
          activities: [
            { id: uid('a'), at: now, by, type: 'created', text: r.source === 'walkin' ? 'Visited the shop' : r.source === 'excel' ? 'Imported from Excel' : 'Added by ' + (d.staff.find((s) => s.id === by)?.name || 'staff') },
            { id: uid('a'), at: now, by, type: 'assign', text: `Given to ${who}` },
            ...(r.note ? [{ id: uid('a'), at: now, by, type: 'note' as const, text: r.note }] : []),
          ],
        })
      }
      added.push(...fresh)
      return { ...d, leads: [...fresh, ...d.leads] }
    })
    return { added, dupes }
  }
  const findByPhone = (p: string) => ref.current.leads.find((l) => l.phone === cleanPhone(p))

  /** Sends a WhatsApp message from the business number. */
  const sendVoice = async (id: string, blob: Blob, secs: number): Promise<boolean> => {
    const buf = new Uint8Array(await blob.arrayBuffer()); let bin = ''
    for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000))
    return post(id, { audio: btoa(bin), secs })
  }
  const sendMsg = async (id: string, text: string, _by: string, file?: string, replyTo?: string): Promise<boolean> => post(id, { text, ref: file, replyTo })
  /** WhatsApp templates the shop can send after the 24-hour window closes. */
  const loadTemplates = async (): Promise<WaTemplate[]> => {
    const { data, error } = await sb.functions.invoke('wa-templates', { body: { action: 'list' } })
    if (error) { let m = errText(error); try { const j = await (error as { context?: Response }).context?.json(); if (j?.error) m = j.error } catch { /* */ } throw new Error(m) }
    return (data as { templates: WaTemplate[] }).templates || []
  }
  /** Anything else WhatsApp can carry: a reaction, a location or a contact card. */
  const sendExtra = (id: string, extra: Record<string, unknown>) => post(id, extra)
  const sendFile = (id: string, file: Blob, kind: string, filename: string, caption: string, replyTo?: string) => {
    const fd = new FormData()
    fd.append('leadId', id); fd.append('kind', kind); fd.append('filename', filename); fd.append('caption', caption)
    if (replyTo) fd.append('replyTo', replyTo)
    fd.append('file', file, filename)
    return post(id, fd)
  }
  const post = async (id: string, extra: Record<string, unknown> | FormData): Promise<boolean> => {
    const body = extra instanceof FormData ? extra : { leadId: id, ...extra }
    const { data: out, error } = await sb.functions.invoke('wa-send', { body })
    if (error) {
      let msg = errText(error)
      try { const j = await (error as { context?: Response }).context?.json(); if (j?.error) msg = j.error } catch { /* ignore */ }
      toast(msg); return false
    }
    const m = (out as { msg: Msg }).msg
    mutateLead(id, (l) => ({
      ...l, unread: 0, lastContactAt: m.at, lastMsgAt: m.at, status: l.status === 'new' ? 'talking' : l.status,
      msgs: l.msgs.some((x) => x.id === m.id) ? l.msgs : [...l.msgs, m],
    }))
    return true
  }
  const markRead = (id: string) => { if (ref.current.leads.find((l) => l.id === id)?.unread) mutateLead(id, (l) => ({ ...l, unread: 0 })) }
  const update = (id: string, u: UpdateInput, by: string) => mutateLead(id, (l) => {
    const closed = u.status === 'won' || u.status === 'lost'
    const a = act(by, { type: 'update', channel: u.channel, status: u.status, text: u.note?.trim() || (u.status === 'lost' ? u.lostReason : undefined), nextAt: closed ? undefined : u.nextAt })
    return { ...l, status: u.status, nextAt: closed ? undefined : u.nextAt, lastContactAt: u.channel === 'no_reply' ? l.lastContactAt : a.at, lostReason: u.status === 'lost' ? u.lostReason : l.lostReason, activities: [...l.activities, a] }
  })
  const addNote = (id: string, text: string, by: string) => mutateLead(id, (l) => ({ ...l, activities: [...l.activities, act(by, { type: 'note', text })] }))
  const editLead = (id: string, patch: Partial<Lead>, by: string) => mutateLead(id, (l) => ({ ...l, ...patch, activities: [...l.activities, act(by, { type: 'edit', text: 'Details updated' })] }))
  const assign = (ids: string[], to: string, by: string) => upd((d) => {
    const who = d.staff.find((s) => s.id === to)?.name
    return { ...d, leads: d.leads.map((l) => (ids.includes(l.id) && l.assignedTo !== to ? { ...l, assignedTo: to, activities: [...l.activities, act(by, { type: 'assign', text: `Moved to ${who}` })] } : l)) }
  })

  // ---------- quotations ----------
  const saveQuote = async (q: Quote, by: string, sent = false): Promise<Quote> => {
    let saved = q
    if (!q.no) {
      const { data: n, error } = await sb.rpc('next_quote_no')
      if (error) { toast(errText(error)); throw error }
      saved = { ...q, no: String(n), id: 'q' + n + '_' + Math.random().toString(36).slice(2, 5) }
    }
    if (sent) saved = { ...saved, status: saved.status === 'draft' ? 'sent' : saved.status }
    upd((d) => {
      const exists = d.quotes.some((x) => x.id === saved.id)
      const quotes = exists ? d.quotes.map((x) => (x.id === saved.id ? saved : x)) : [saved, ...d.quotes]
      const leads = !sent ? d.leads : d.leads.map((l) => {
        if (l.id !== saved.leadId) return l
        const next = new Date(); next.setDate(next.getDate() + 2); next.setHours(11, 0, 0, 0)
        return { ...l, status: (l.status === 'won' ? 'won' : 'quote_sent') as Status, nextAt: next.toISOString(), lastContactAt: new Date().toISOString(),
          activities: [...l.activities, act(by, { type: 'quote', text: `Quotation No. ${saved.no}${saved.version > 1 ? ' v' + saved.version : ''} sent`, nextAt: next.toISOString() })] }
      })
      return { ...d, quotes, leads }
    })
    return saved
  }
  const setQuoteStatus = (qid: string, status: Quote['status'], by: string) => upd((d) => {
    const q = d.quotes.find((x) => x.id === qid)!
    let customers = d.customers
    let customerId = q.customerId
    if (status === 'accepted' && !customerId) {
      const l = d.leads.find((x) => x.id === q.leadId)
      const c: Customer = { id: uid('c'), name: l?.name || q.to.split(' – ')[0], business: l?.business || q.to, phone: cleanPhone(q.phone), place: q.place || l?.place || '', since: dayKey(new Date()), leadId: l?.id }
      customers = [c, ...customers]; customerId = c.id
    }
    const leads = d.leads.map((l) => {
      if (l.id !== q.leadId) return l
      if (status === 'accepted') return { ...l, status: 'won' as Status, nextAt: undefined, customerId, activities: [...l.activities, act(by, { type: 'won', status: 'won', text: `Order confirmed on quotation No. ${q.no}` })] }
      if (status === 'rejected') return { ...l, activities: [...l.activities, act(by, { type: 'note', text: `Quotation No. ${q.no} rejected` })] }
      return l
    })
    const quotes = d.quotes.map((x) => x.id !== qid ? x : { ...x, status, customerId, order: status === 'accepted' ? x.order || { at: new Date().toISOString(), advance: 0, paid: 0, delivery: 'ordered' } : x.order })
    return { ...d, quotes, leads, customers }
  })
  const setOrder = (qid: string, patch: Partial<NonNullable<Quote['order']>>) => upd((d) => ({ ...d, quotes: d.quotes.map((q) => (q.id === qid && q.order ? { ...q, order: { ...q.order, ...patch } } : q)) }))

  // ---------- attendance (location is checked on the server) ----------
  const putAtt = (a: Att) => { const d = ref.current; const n = { ...d, att: [...d.att.filter((x) => !(x.staffId === a.staffId && x.date === a.date)), a] }; ref.current = n; setData(n) }
  const checkIn = async (pos: { lat: number; lng: number; acc: number }, selfie?: string) => {
    const { data: a, error } = await sb.rpc('check_in', { p_lat: pos.lat, p_lng: pos.lng, p_acc: pos.acc, p_selfie: selfie || null })
    if (error) throw new Error(errText(error))
    putAtt(a as Att); return a as Att
  }
  const checkOut = async (pos?: { lat: number; lng: number }) => {
    const { data: a, error } = await sb.rpc('check_out', { p_lat: pos?.lat ?? null, p_lng: pos?.lng ?? null })
    if (error) throw new Error(errText(error))
    putAtt(a as Att); return a as Att
  }
  const setAtt = (staffId: string, date: string, status: Att['status']) => upd((d) => {
    const ex = d.att.find((a) => a.staffId === staffId && a.date === date)
    const rec: Att = ex ? { ...ex, status, editedBy: meId || undefined } : { staffId, date, status, editedBy: meId || undefined }
    return { ...d, att: ex ? d.att.map((a) => (a === ex ? rec : a)) : [...d.att, rec] }
  })
  const requestLeave = (l: Omit<Leave, 'id' | 'status' | 'at'>) => upd((d) => ({ ...d, leaves: [{ ...l, id: uid('lv'), status: 'pending', at: new Date().toISOString() }, ...d.leaves] }))
  const decideLeave = (id: string, status: 'approved' | 'rejected') => upd((d) => {
    const lv = d.leaves.find((x) => x.id === id)!
    let att = d.att
    if (status === 'approved') {
      const off = d.settings.rules?.weekOff ?? 0
      for (let dt = new Date(lv.from + 'T00:00'); dayKey(dt) <= lv.to; dt.setDate(dt.getDate() + 1)) {
        const k = dayKey(dt)
        if (dt.getDay() === off) continue
        att = [...att.filter((a) => !(a.staffId === lv.staffId && a.date === k)), { staffId: lv.staffId, date: k, status: 'leave', editedBy: meId || undefined }]
      }
    }
    return { ...d, att, leaves: d.leaves.map((x) => (x.id === id ? { ...x, status } : x)) }
  })

  // ---------- jobs, machines, salary ----------
  const saveJob = (j: Job) => upd((d) => ({ ...d, jobs: d.jobs.some((x) => x.id === j.id) ? d.jobs.map((x) => (x.id === j.id ? j : x)) : [j, ...d.jobs] }))
  const nextJobNo = () => Math.max(1000, ...ref.current.jobs.map((j) => j.no || 0)) + 1
  const saveAsset = (a: Asset) => upd((d) => ({ ...d, assets: d.assets.some((x) => x.id === a.id) ? d.assets.map((x) => (x.id === a.id ? a : x)) : [a, ...d.assets] }))
  const removeAsset = (id: string) => upd((d) => ({ ...d, assets: d.assets.filter((x) => x.id !== id) }))
  const saveSalary = (staffId: string, salary: number) => queue(async () => {
    const { error } = await sb.from('records').upsert({ kind: 'pay', id: staffId, data: { id: staffId, salary } }); if (error) throw error
    const d = ref.current; const n = { ...d, pay: { ...d.pay, [staffId]: { id: staffId, salary } } }; ref.current = n; setData(n)
  })
  const savePayroll = (p: Payroll) => upd((d) => ({ ...d, payroll: [...d.payroll.filter((x) => x.id !== p.id), p] }))

  /** Upload a photo / selfie / signature. Returns the stored path. */
  const upload = async (blob: Blob, folder: string) => {
    const path = `${folder}/${dayKey(new Date())}/${uid('f')}.jpg`
    const { error } = await sb.storage.from('proof').upload(path, blob, { contentType: blob.type || 'image/jpeg', upsert: false })
    if (error) throw new Error(errText(error))
    return path
  }
  const fileUrl = async (path: string) => {
    const { data: s } = await sb.storage.from('proof').createSignedUrl(path, 3600)
    return s?.signedUrl || ''
  }

  // ---------- settings & staff ----------
  const saveSettings = (p: Partial<Settings>) => upd((d) => ({ ...d, settings: { ...d.settings, ...p } }))
  const saveProduct = (p: Product) => upd((d) => ({ ...d, products: d.products.some((x) => x.id === p.id) ? d.products.map((x) => (x.id === p.id ? p : x)) : [...d.products, p] }))
  const removeProduct = (id: string) => upd((d) => ({ ...d, products: d.products.filter((x) => x.id !== id) }))
  const addMember = async (p: { login: string; name: string; password: string; role: Role; phone: string; skills?: Skill[] }) => {
    const { data: sid, error } = await sb.rpc('add_member', { p_login: p.login, p_name: p.name, p_password: p.password, p_role: p.role, p_phone: p.phone })
    if (error) throw new Error(errText(error))
    if (p.skills) await sb.rpc('set_skills', { p_staff: sid, p_skills: p.skills })
    await loadAll()
    return sid as string
  }
  const updateMember = async (s: Staff) => {
    const { error } = await sb.rpc('update_member', { p_staff: s.id, p_name: s.name, p_role: s.role, p_phone: s.phone, p_active: s.active })
    if (error) throw new Error(errText(error))
    if (s.skills) { const { error: e2 } = await sb.rpc('set_skills', { p_staff: s.id, p_skills: s.skills }); if (e2) throw new Error(errText(e2)) }
    await loadAll()
  }
  const resetPassword = async (staffId: string, password: string) => {
    const { error } = await sb.rpc('reset_member_password', { p_staff: staffId, p_password: password })
    if (error) throw new Error(errText(error))
  }
  const saveCustomer = (c: Customer) => upd((d) => ({ ...d, customers: d.customers.some((x) => x.id === c.id) ? d.customers.map((x) => (x.id === c.id ? c : x)) : [c, ...d.customers] }))
  const importCustomers = (rows: Omit<Customer, 'id' | 'since'>[]) => {
    let added = 0, skipped = 0
    upd((d) => {
      const seen = new Set(d.customers.map((c) => c.phone))
      const fresh: Customer[] = []
      rows.forEach((r) => { const p = cleanPhone(r.phone); if (p.length !== 10 || seen.has(p)) { skipped++; return } seen.add(p); fresh.push({ ...r, phone: p, id: uid('c'), since: dayKey(new Date()) }); added++ })
      return { ...d, customers: [...fresh, ...d.customers] }
    })
    return { added, skipped }
  }

  return {
    data, ...data, me, meId, myRole, loggedIn, ready, loading, online, name, signIn, signOut, reload: loadAll,
    addLeads, findByPhone, sendMsg, sendVoice, sendFile, sendExtra, loadTemplates, markRead, update, addNote, editLead, assign,
    saveQuote, setQuoteStatus, setOrder, checkIn, checkOut, setAtt, requestLeave, decideLeave,
    saveJob, nextJobNo, saveAsset, removeAsset, saveSalary, savePayroll, upload, fileUrl,
    saveSettings, saveProduct, removeProduct, addMember, updateMember, resetPassword, saveCustomer, importCustomers,
    incoming, clearIncoming: () => setIncoming(null),
  }
}

/** A short sound when a new WhatsApp message comes in. */
function ping() {
  try {
    const C = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    const c = new C(); const o = c.createOscillator(); const g = c.createGain()
    o.frequency.value = 880; g.gain.setValueAtTime(0.12, c.currentTime); g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.35)
    o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + 0.35)
  } catch { /* ignore */ }
}

type Store = ReturnType<typeof useStoreValue>
const Ctx = createContext<Store | null>(null)
export function StoreProvider({ children }: { children: ReactNode }) {
  const v = useStoreValue()
  return <Ctx.Provider value={v}>{children}</Ctx.Provider>
}
export const useStore = () => useContext(Ctx)!
