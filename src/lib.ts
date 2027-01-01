// ---------- Types ----------
export type Role = 'owner' | 'manager' | 'sales' | 'technician' | 'office' | 'freelancer'
export const isField = (r?: Role) => r === 'technician' || r === 'freelancer'
export const isBoss = (r?: Role) => r === 'owner' || r === 'manager'
export type Status = 'new' | 'talking' | 'interested' | 'quote_sent' | 'won' | 'lost'
export type Source = 'whatsapp' | 'whatsapp_ad' | 'messenger' | 'facebook' | 'instagram' | 'website' | 'walkin' | 'referral' | 'excel' | 'manual'
export type ActType = 'created' | 'assign' | 'chat' | 'call' | 'visit' | 'note' | 'update' | 'quote' | 'won' | 'payment' | 'edit'
export type Channel = 'whatsapp' | 'call' | 'visit' | 'no_reply'

export type Skill = 'delivery' | 'installation' | 'service'
export interface Staff { id: string; name: string; role: Role; phone: string; active: boolean; salary?: number; login?: string; skills?: Skill[] }
export type JobType = 'delivery' | 'installation' | 'service' | 'amc'
export type JobStatus = 'assigned' | 'onway' | 'working' | 'done' | 'cancelled'
export interface Job {
  id: string; no: number; type: JobType; status: JobStatus
  name: string; phone: string; place?: string; address?: string; mapLink?: string; siteLat?: number; siteLng?: number
  customerId?: string; leadId?: string; quoteId?: string; machine?: string; problem?: string
  assignedTo: string; by: string; createdAt: string; dueAt: string
  startedAt?: string; startLat?: number; startLng?: number
  reachedAt?: string; reachLat?: number; reachLng?: number; km?: number
  doneAt?: string; doneLat?: number; doneLng?: number
  work?: string; before?: string[]; after?: string[]; signature?: string; signedBy?: string
  charge?: number; collected?: number; cancelReason?: string
  fl?: 'accepted' | 'declined'; flNote?: string; flAt?: string
  pay?: { amount: number; paidAt?: string; paidBy?: string }
}
export interface Asset { id: string; customerId?: string; name: string; phone: string; place?: string; machine: string; serial?: string; installedAt: string; warrantyEnd: string; amcEnd?: string; jobId?: string; quoteId?: string; notes?: string }
export interface Payroll { id: string; staffId: string; month: string; advance: number; bonus: number; deduction: number; note?: string; paidAt?: string; paidAmount?: number }
export interface Rules { startDate?: string; latesPerHalfDay: number; latePenalty: number; paidLeaves: number; halfDayHours: number; tripKm: number; tripAmount: number; weekOff: number }
export interface Product { id: string; name: string; category: string; price: number; gst: number; hsn: string; spec: string; warrantyMonths?: number }
export interface WaTemplate { name: string; language: string; status: string; category: string; body: string }
/** WhatsApp lets a business reply freely only within 24 hours of the customer's last message. */
/** WhatsApp: 24 hours after the customer's last message. Facebook / Instagram: 7 days (human agent replies). */
export const replyWindowOpen = (l: Lead) => { const m = [...l.msgs].reverse().find((x) => x.from === 'them' && x.kind !== 'reaction'); return !!m && Date.now() - new Date(m.at).getTime() < (l.channel ? 7 * 24 : 24) * 3600e3 }
export const CHAT_LABEL = { fb: 'Facebook Messenger', ig: 'Instagram' } as const
export type MsgKind = 'image' | 'video' | 'audio' | 'document' | 'sticker' | 'location' | 'contacts' | 'reaction'
export interface Msg {
  id: string; at: string; from: 'them' | 'us'; text: string; by?: string; file?: string; status?: string
  wamid?: string; kind?: MsgKind; media?: string; mime?: string; secs?: number; filename?: string
  /** Facebook / Instagram files: kept in storage (path) or, if that failed, Facebook's own link (url) */
  path?: string; url?: string
  loc?: { lat: number; lng: number; name?: string; address?: string }
  contacts?: { name: string; phones: string[] }[]
  replyTo?: string; react?: string; target?: string; tpl?: string
}
export interface Activity { id: string; at: string; by: string; type: ActType; channel?: Channel; status?: Status; text?: string; nextAt?: string }
export interface Lead {
  id: string; name: string; phone: string; place?: string; business?: string
  source: Source; ad?: string; interest?: string
  status: Status; assignedTo: string; createdAt: string
  nextAt?: string; lastContactAt?: string; lostReason?: string
  activities: Activity[]; msgs: Msg[]; unread: number; customerId?: string; lastMsgAt?: string
  /** set for Facebook Messenger / Instagram chats; socialId is the customer's id on that app */
  channel?: 'fb' | 'ig'; socialId?: string
}
export interface QItem { productId: string; name: string; qty: number; price: number; gst: number; hsn: string }
export type QStatus = 'draft' | 'sent' | 'accepted' | 'rejected'
export interface Quote {
  id: string; no: string; version: number; leadId?: string; customerId?: string; to: string; phone: string; place?: string
  address?: string; gstin?: string; shipTo?: string; delivery?: string
  items: QItem[]; discount: number; transport: number; installation: number
  status: QStatus; createdAt: string; by: string; validDays: number; notes?: string
  order?: { at: string; advance: number; paid: number; delivery: 'ordered' | 'dispatched' | 'installed' }
}
export interface Customer { id: string; name: string; business: string; phone: string; place: string; since: string; leadId?: string; notes?: string }
export interface Att { staffId: string; date: string; in?: string; out?: string; place?: string; status: 'present' | 'late' | 'half' | 'absent' | 'leave' | 'holiday'; lat?: number; lng?: number; dist?: number; selfie?: string; editedBy?: string }
export interface Leave { id: string; staffId: string; from: string; to: string; reason: string; type: 'casual' | 'sick'; status: 'pending' | 'approved' | 'rejected'; at: string }
export interface Settings {
  shop: string; tagline: string; phone: string; city: string; gstin: string; upi: string; address: string
  autoAssign: boolean; rr: number; waNumber: string; ads: string[]
  startTime: string; lateAfter: string; officeLat: string; terms: string
  state?: string; stateCode?: string; warranty?: string; bank?: { name: string; account: string; ifsc: string; branch: string }
  shopLat?: number; shopLng?: number; radius?: number; rules?: Rules
}
export interface Data {
  settings: Settings; staff: Staff[]; products: Product[]
  leads: Lead[]; quotes: Quote[]; customers: Customer[]; att: Att[]; leaves: Leave[]; jobs: Job[]; assets: Asset[]
  pay: Record<string, { id: string; salary: number }>; payroll: Payroll[]
}

// ---------- Labels ----------
export const STATUS_LABEL: Record<Status, string> = { new: 'New', talking: 'Talking', interested: 'Interested', quote_sent: 'Quotation sent', won: 'Order won', lost: 'Lost' }
export const STATUS_TONE: Record<Status, string> = {
  new: 'bg-sr/10 text-sr', talking: 'bg-[#0ea5e9]/10 text-[#0369a1]', interested: 'bg-brand/10 text-brand',
  quote_sent: 'bg-violet/12 text-violet', won: 'bg-ok/12 text-ok', lost: 'bg-bad/10 text-bad',
}
export const FLOW: Status[] = ['new', 'talking', 'interested', 'quote_sent', 'won']
export const OPEN: Status[] = ['new', 'talking', 'interested', 'quote_sent']
export const SOURCE_LABEL: Record<Source, string> = {
  whatsapp: 'WhatsApp', whatsapp_ad: 'WhatsApp ad', messenger: 'Facebook Messenger', facebook: 'Facebook ad form', instagram: 'Instagram', website: 'Website', walkin: 'Shop visit', referral: 'Referral', excel: 'Excel upload', manual: 'Added by staff',
}
export const CHANNEL_LABEL: Record<Channel, string> = { whatsapp: 'Chatted on WhatsApp', call: 'Phone call', visit: 'Visited shop / site', no_reply: 'No reply from customer' }
export const ROLE_LABEL: Record<Role, string> = { owner: 'Owner', manager: 'Manager', sales: 'Sales & telecaller', technician: 'Field staff (delivery / service)', office: 'Accountant / office', freelancer: 'Freelancer (paid per job)' }
export const SKILL_LABEL: Record<Skill, string> = { delivery: 'Delivery & driving', installation: 'Installation', service: 'Service & repair' }
export const JOB_LABEL: Record<JobType, string> = { delivery: 'Delivery', installation: 'Installation', service: 'Service / repair', amc: 'AMC visit' }
export const JOB_SKILL: Record<JobType, Skill> = { delivery: 'delivery', installation: 'installation', service: 'service', amc: 'service' }
export const JOB_STATUS: Record<JobStatus, string> = { assigned: 'Assigned', onway: 'On the way', working: 'Working at site', done: 'Done', cancelled: 'Cancelled' }
export const JOB_TONE: Record<JobStatus, string> = { assigned: 'bg-brand/10 text-brand', onway: 'bg-warn/15 text-accent', working: 'bg-violet/12 text-violet', done: 'bg-ok/12 text-ok', cancelled: 'bg-bad/10 text-bad' }
export const DEFAULT_RULES: Rules = { latesPerHalfDay: 3, latePenalty: 0, paidLeaves: 1, halfDayHours: 5, tripKm: 100, tripAmount: 500, weekOff: 0 }
export const kmBetween = (a: number, b: number, c: number, d: number) => { const R = 6371, t = (x: number) => x * Math.PI / 180; const h = Math.sin(t(c - a) / 2) ** 2 + Math.cos(t(a)) * Math.cos(t(c)) * Math.sin(t(d - b) / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)) }
export const mapUrl = (lat?: number, lng?: number) => (lat != null && lng != null ? `https://maps.google.com/?q=${lat},${lng}` : '')
export const monthKey = (d: Date | string) => dayKey(d).slice(0, 7)
export const LOST_REASONS = ['Price too high', 'Bought from another shop', 'Plan postponed', 'Only asking price', 'No reply after many tries', 'Other']
export const Q_LABEL: Record<QStatus, string> = { draft: 'Draft', sent: 'Sent', accepted: 'Accepted', rejected: 'Rejected' }
export const Q_TONE: Record<QStatus, string> = { draft: 'bg-sunk text-muted', sent: 'bg-[#2563eb]/10 text-[#2563eb]', accepted: 'bg-ok/12 text-ok', rejected: 'bg-bad/10 text-bad' }
export const ATT_LABEL: Record<Att['status'], string> = { present: 'Present', late: 'Late', half: 'Half day', absent: 'Absent', leave: 'Leave', holiday: 'Holiday' }
export const ATT_TONE: Record<Att['status'], string> = { present: 'bg-ok text-white', late: 'bg-accent text-white', half: 'bg-warn text-white', absent: 'bg-bad text-white', leave: 'bg-violet text-white', holiday: 'bg-sunk text-muted' }
export const ATT_SHORT: Record<Att['status'], string> = { present: 'P', late: 'L', half: 'H', absent: 'A', leave: 'LV', holiday: '–' }

// ---------- Helpers ----------
export const uid = (p = 'x') => p + Math.random().toString(36).slice(2, 9)
export const rupee = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN')
export const cleanPhone = (p: string) => { const d = (p || '').replace(/\D/g, ''); return d.length > 10 ? d.slice(-10) : d }
export const fmtPhone = (p: string) => (p.length === 10 ? `${p.slice(0, 5)} ${p.slice(5)}` : p)
export const waLink = (phone: string, text: string) => `https://wa.me/91${phone}?text=${encodeURIComponent(text)}`
export const telLink = (phone: string) => `tel:+91${phone}`
export const dayKey = (d: Date | string) => {
  const x = typeof d === 'string' ? new Date(d) : d
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
}
export const startOfDay = (d = new Date()) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x }
export const endOfDay = (d = new Date()) => { const x = new Date(d); x.setHours(23, 59, 59, 999); return x }
export const isToday = (iso?: string) => !!iso && dayKey(iso) === dayKey(new Date())
export const fmtTime = (iso: string) => new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
export const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
export const fmtDateY = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
export const fmtWhen = (iso: string) => {
  const d = new Date(iso), now = new Date()
  const y = new Date(now); y.setDate(y.getDate() - 1)
  const t = new Date(now); t.setDate(t.getDate() + 1)
  if (dayKey(d) === dayKey(now)) return 'Today, ' + fmtTime(iso)
  if (dayKey(d) === dayKey(y)) return 'Yesterday, ' + fmtTime(iso)
  if (dayKey(d) === dayKey(t)) return 'Tomorrow, ' + fmtTime(iso)
  return fmtDate(iso) + ', ' + fmtTime(iso)
}
export const ago = (iso: string) => {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  if (m < 1) return 'just now'
  if (m < 60) return `${m} min ago`
  const h = Math.round(m / 60)
  if (h < 24) return `${h} hr ago`
  const d = Math.round(h / 24)
  return `${d} day${d > 1 ? 's' : ''} ago`
}
export const minsSince = (iso: string) => (Date.now() - new Date(iso).getTime()) / 60000
export const minsToHrs = (m: number) => `${Math.floor(m / 60)}h ${String(Math.round(m % 60)).padStart(2, '0')}m`
export const toLocalInput = (iso: string) => { const d = new Date(iso); return `${dayKey(d)}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` }
export const fill = (tpl: string, v: Record<string, string>) => tpl.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '')

// ---------- Leads ----------
export const isOpen = (l: Lead) => OPEN.includes(l.status)
export const isOverdue = (l: Lead) => isOpen(l) && !!l.nextAt && new Date(l.nextAt).getTime() < Date.now()
export const isDueToday = (l: Lead) => isOpen(l) && !!l.nextAt && !isOverdue(l) && new Date(l.nextAt) <= endOfDay()
/** customer wrote last and nobody has replied */
export const waiting = (l: Lead) => { const m = [...l.msgs].reverse().find((x) => x.kind !== 'reaction'); return m && m.from === 'them' && isOpen(l) ? m : null }
export const lastNote = (l: Lead) => l.activities.slice().reverse().find((a) => a.text && (a.type === 'update' || a.type === 'note'))?.text

// ---------- Quotes ----------
export const r2 = (n: number) => Math.round(n * 100) / 100
export const money = (n: number) => '₹' + n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export function qTotals(q: Pick<Quote, 'items' | 'discount' | 'transport' | 'installation'>) {
  const sub = r2(q.items.reduce((a, i) => a + i.qty * i.price, 0))
  const disc = Math.min(q.discount || 0, sub)
  const ratio = sub ? (sub - disc) / sub : 1
  const byRate: Record<number, number> = {}
  q.items.forEach((i) => { byRate[i.gst] = (byRate[i.gst] || 0) + i.qty * i.price * ratio * i.gst / 100 })
  const extra = (q.transport || 0) + (q.installation || 0)
  if (extra) byRate[18] = (byRate[18] || 0) + extra * 0.18
  Object.keys(byRate).forEach((k) => { byRate[+k] = r2(byRate[+k]) })
  const gst = r2(Object.values(byRate).reduce((a, b) => a + b, 0))
  const taxable = r2(sub - disc + extra)
  const exact = r2(taxable + gst)
  const total = exact
  return { sub, disc, taxable, gst, byRate, exact, roundOff: 0, total, qty: q.items.reduce((a, i) => a + i.qty, 0) }
}
const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen']
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']
const two = (n: number) => (n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : ''))
const three = (n: number) => (n >= 100 ? ONES[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' and ' + two(n % 100) : '') : two(n))
/** Indian style: 338288.30 → Three Lakh Thirty Eight Thousand Two Hundred and Eighty Eight Rupees and Thirty Paise Only */
export function inWords(amount: number) {
  let n = Math.floor(amount); const paise = Math.round((amount - n) * 100)
  if (n === 0 && !paise) return 'Zero Rupees Only'
  const parts: string[] = []
  const cr = Math.floor(n / 10000000); n %= 10000000
  const lk = Math.floor(n / 100000); n %= 100000
  const th = Math.floor(n / 1000); n %= 1000
  if (cr) parts.push(three(cr) + ' Crore')
  if (lk) parts.push(two(lk) + ' Lakh')
  if (th) parts.push(two(th) + ' Thousand')
  if (n) parts.push(three(n))
  return (parts.length ? parts.join(' ') + ' Rupees' : '') + (paise ? (parts.length ? ' and ' : '') + two(paise) + ' Paise' : '') + ' Only'
}

// ---------- Attendance ----------
export function attSummary(list: Att[]) {
  const c = { present: 0, late: 0, half: 0, absent: 0, leave: 0, holiday: 0 }
  list.forEach((a) => c[a.status]++)
  return { ...c, worked: c.present + c.late + c.half * 0.5 }
}
export const hoursWorked = (a: Att) => (a.in && a.out ? (new Date(a.out).getTime() - new Date(a.in).getTime()) / 3600000 : a.in ? (Date.now() - new Date(a.in).getTime()) / 3600000 : 0)

// ---------- Salary ----------
export function salaryFor(p: { staffId: string; month: string; base: number; att: Att[]; jobs: Job[]; rules?: Rules; payroll?: Payroll }) {
  const R = { ...DEFAULT_RULES, ...(p.rules || {}) }
  const [y, m] = p.month.split('-').map(Number)
  const last = new Date(y, m, 0).getDate()
  const today = dayKey(new Date())
  const mine = new Map(p.att.filter((a) => a.staffId === p.staffId && a.date.startsWith(p.month)).map((a) => [a.date, a]))
  let workingDays = 0, present = 0, late = 0, half = 0, absent = 0, leave = 0, holiday = 0, pending = 0, before = 0
  const days: { date: string; status: Att['status'] | 'off' | 'missing' | 'future' | 'before'; att?: Att }[] = []
  for (let d = 1; d <= last; d++) {
    const date = `${p.month}-${String(d).padStart(2, '0')}`
    const dow = new Date(y, m - 1, d).getDay()
    const a = mine.get(date)
    if (a?.status === 'holiday') { holiday++; days.push({ date, status: 'holiday', att: a }); continue }
    if (dow === R.weekOff && !a) { days.push({ date, status: 'off' }); continue }
    workingDays++
    if (!a && R.startDate && date < R.startDate) { before++; present++; days.push({ date, status: 'before' }); continue }
    if (!a) {
      if (date < today) { absent++; days.push({ date, status: 'missing' }) } else { pending++; days.push({ date, status: 'future' }) }
      continue
    }
    days.push({ date, status: a.status, att: a })
    if (a.status === 'present') present++
    else if (a.status === 'late') { present++; late++ }
    else if (a.status === 'half') half++
    else if (a.status === 'absent') absent++
    else if (a.status === 'leave') leave++
  }
  const perDay = workingDays ? p.base / workingDays : 0
  const lateCut = R.latePenalty > 0 ? late * R.latePenalty : Math.floor(late / Math.max(1, R.latesPerHalfDay)) * 0.5 * perDay
  const halfCut = half * 0.5 * perDay
  const absentCut = absent * perDay
  const unpaidLeave = Math.max(0, leave - R.paidLeaves)
  const leaveCut = unpaidLeave * perDay
  const trips = p.jobs.filter((j) => j.assignedTo === p.staffId && j.status === 'done' && (j.doneAt || '').startsWith(p.month) && (j.km || 0) > R.tripKm)
  const tripPay = trips.length * R.tripAmount
  const pr = p.payroll
  const advance = pr?.advance || 0, bonus = pr?.bonus || 0, deduction = pr?.deduction || 0
  const final = Math.max(0, Math.round(p.base - lateCut - halfCut - absentCut - leaveCut + tripPay + bonus - deduction - advance))
  return { R, before, workingDays, present, late, half, absent, leave, holiday, pending, perDay, lateCut, halfCut, absentCut, unpaidLeave, leaveCut, trips, tripPay, advance, bonus, deduction, final, days }
}
