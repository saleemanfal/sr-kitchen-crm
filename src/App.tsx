import { useEffect, useState, type ReactElement } from 'react'
import { Bell, BellRing, CalendarCheck, CalendarClock, ChevronDown, ChevronsLeft, ChevronsRight, FileText, LayoutDashboard, LogOut, Menu, MessageCircle, MoreHorizontal, Settings as Cog, Store, Users, X, Wrench, ShieldCheck, Wallet, WifiOff, HandCoins } from 'lucide-react'
import { useStore } from './store'
import { useRoute, go } from './router'
import { Avatar, Logo, SourceIcon } from './components/ui'
import Dashboard from './pages/Dashboard'
import Today from './pages/Today'
import Inbox from './pages/Inbox'
import Leads from './pages/Leads'
import LeadPage from './pages/LeadPage'
import Quotes from './pages/Quotes'
import QuoteEdit from './pages/QuoteEdit'
import Customers from './pages/Customers'
import Attendance from './pages/Attendance'
import SettingsPage from './pages/Settings'
import Login from './pages/Login'
import Jobs from './pages/Jobs'
import JobPage from './pages/JobPage'
import Machines from './pages/Machines'
import Salary from './pages/Salary'
import Notify from './pages/Notify'
import FlPay from './pages/FlPay'
import { claimPush, myPrefs, pushSupported } from './push'
import { ROLE_LABEL, ago, fmtWhen, isBoss, isOverdue, waiting, type Role } from './lib'

const ALL: Role[] = ['owner', 'manager', 'sales', 'office', 'technician']
const EVERY: Role[] = [...ALL, 'freelancer']
const NAV: { r: string; text: string; icon: typeof Bell; roles: Role[] }[] = [
  { r: 'home', text: 'Dashboard', icon: LayoutDashboard, roles: ['owner', 'manager'] },
  { r: 'today', text: 'Today', icon: CalendarCheck, roles: ['owner', 'manager', 'sales'] },
  { r: 'inbox', text: 'WhatsApp inbox', icon: MessageCircle, roles: ['owner', 'manager', 'sales'] },
  { r: 'leads', text: 'Leads', icon: Users, roles: ['owner', 'manager', 'sales', 'office'] },
  { r: 'quotes', text: 'Quotations & orders', icon: FileText, roles: ['owner', 'manager', 'sales', 'office'] },
  { r: 'jobs', text: 'Delivery & service jobs', icon: Wrench, roles: EVERY },
  { r: 'customers', text: 'Customers', icon: Store, roles: ['owner', 'manager', 'sales', 'office'] },
  { r: 'machines', text: 'Warranty & AMC', icon: ShieldCheck, roles: ['owner', 'manager', 'sales', 'office'] },
  { r: 'attendance', text: 'Attendance', icon: CalendarClock, roles: ALL },
  { r: 'salary', text: 'Salary', icon: Wallet, roles: ['owner'] },
  { r: 'flpay', text: 'Freelancer payments', icon: HandCoins, roles: ['owner'] },
  { r: 'notify', text: 'Notifications', icon: BellRing, roles: EVERY },
  { r: 'settings', text: 'Settings', icon: Cog, roles: ['owner', 'manager'] },
]
const EXTRA: Record<string, Role[]> = { lead: ['owner', 'manager', 'sales', 'office'], quote: ['owner', 'manager', 'sales', 'office'], job: EVERY }

export default function App() {
  const route = useRoute()
  const { settings, me, loggedIn, ready, loading, online, signOut: doSignOut, leads, incoming, clearIncoming, name } = useStore()
  const [open, setOpen] = useState(false)
  const [bell, setBell] = useState(false)
  const [menu, setMenu] = useState(false)
  const [slim, setSlim] = useState(() => { try { return localStorage.getItem('srk-slim') === '1' } catch { return false } })
  const toggleSlim = () => { setSlim(!slim); try { localStorage.setItem('srk-slim', slim ? '0' : '1') } catch { /* */ } }
  useEffect(() => { if (incoming) { const t = setTimeout(clearIncoming, 9000); return () => clearTimeout(t) } }, [incoming, clearIncoming])
  const [pushOff, setPushOff] = useState(false)
  useEffect(() => { if (loggedIn) claimPush().catch(() => {}) }, [loggedIn, me?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (loggedIn && pushSupported()) myPrefs().then((p) => setPushOff(!p)).catch(() => {}) }, [loggedIn, route])
  if (!ready || loading) return <div className="grid h-full place-items-center text-sm text-muted"><div className="flex flex-col items-center gap-3"><Logo size={48} />Loading…</div></div>
  if (!loggedIn) return <Login />

  const role = me.role
  const items = NAV.filter((n) => n.roles.includes(role))
  const boss = isBoss(role)
  const home = boss ? 'home' : role === 'sales' ? 'today' : role === 'office' ? 'quotes' : 'jobs'
  const base = route.split('-')[0]
  const r = items.some((n) => n.r === base) || EXTRA[base]?.includes(role) ? route : home
  const mine = leads.filter((l) => boss || l.assignedTo === me.id)
  const wait = (boss || role === 'sales') ? mine.filter((l) => waiting(l)) : []
  const late = (boss || role === 'sales') ? mine.filter((l) => isOverdue(l) && !waiting(l)) : []
  const bellCount = wait.length + late.length

  let page: ReactElement
  if (r.startsWith('lead-')) page = <LeadPage id={r.slice(5)} />
  else if (r.startsWith('inbox')) page = <Inbox id={r.slice(6) || undefined} />
  else if (r.startsWith('quote-')) page = <QuoteEdit key={r} param={r.slice(6)} />
  else if (r.startsWith('job-')) page = <JobPage key={r} param={r.slice(4)} />
  else page = ({ home: <Dashboard />, today: <Today />, leads: <Leads />, quotes: <Quotes />, customers: <Customers />, attendance: <Attendance />, settings: <SettingsPage />, jobs: <Jobs />, machines: <Machines />, salary: <Salary />, notify: <Notify />, flpay: <FlPay /> } as Record<string, ReactElement>)[r] || <Today />
  const active = (n: string) => base === n || (n === 'leads' && base === 'lead') || (n === 'quotes' && base === 'quote') || (n === 'jobs' && base === 'job')
  const signOut = () => { doSignOut() }
  const showIncoming = incoming && (boss || incoming.assignedTo === me.id)

  const full = base === 'inbox'
  const chatOpen = r.startsWith('inbox-')
  const dateText = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  const BOTTOM: Record<Role, string[]> = { owner: ['home', 'inbox', 'jobs', 'attendance'], manager: ['home', 'inbox', 'jobs', 'attendance'], sales: ['today', 'inbox', 'leads', 'quotes'], office: ['quotes', 'customers', 'jobs', 'attendance'], technician: ['jobs', 'attendance', 'notify'], freelancer: ['jobs', 'notify'] }
  const bottom = BOTTOM[role].map((k) => items.find((n) => n.r === k)!).filter(Boolean)
  const badgeOf = (k: string) => (k === 'inbox' ? wait.length : k === 'today' ? late.length + wait.length : 0)

  const side = (mobile: boolean) => {
    const thin = slim && !mobile
    return (
      <div className="flex h-full flex-col bg-navy text-white">
        <div className={`flex items-center gap-2.5 pb-5 pt-5 ${thin ? 'justify-center px-2' : 'px-4'}`}>
          <img src="./logo-mark.png" alt="" className="h-10 w-10 shrink-0 rounded-xl bg-white object-contain p-0.5" />
          {!thin && <div className="min-w-0 leading-tight"><div className="truncate text-[15px] font-bold tracking-tight">SR Kitchen CRM</div><div className="truncate text-[11px] text-white/55">Commercial Kitchen & Hotel Equipments</div></div>}
        </div>
        <nav className="scroll-thin flex-1 space-y-0.5 overflow-y-auto px-2.5">
          {items.map((n) => {
            const badge = badgeOf(n.r)
            const on = active(n.r)
            return (
              <a key={n.r} href={'#' + n.r} onClick={() => setOpen(false)} title={thin ? n.text : undefined}
                className={`group relative flex min-h-[42px] items-center gap-3 rounded-xl text-[14px] font-medium transition ${thin ? 'justify-center px-0' : 'px-3'} ${on ? 'bg-white/[.09] text-white' : 'text-white/60 hover:bg-white/[.05] hover:text-white'}`}>
                {on && <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-sr" />}
                <n.icon size={18} className={on ? 'text-white' : 'text-white/55 group-hover:text-white'} />
                {!thin && <span className="flex-1 truncate">{n.text}</span>}
                {badge > 0 && (thin ? <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-sr" /> : <span className="num min-w-[22px] rounded-full bg-sr px-1.5 text-center text-[11px] font-bold leading-5 text-white">{badge}</span>)}
              </a>
            )
          })}
        </nav>
        {!mobile && <button onClick={toggleSlim} className={`mx-2.5 mb-2 flex min-h-[38px] items-center gap-3 rounded-xl text-[13px] text-white/50 hover:bg-white/[.05] hover:text-white ${thin ? 'justify-center' : 'px-3'}`} aria-label={thin ? 'Expand menu' : 'Collapse menu'}>{thin ? <ChevronsRight size={17} /> : <><ChevronsLeft size={17} /> Collapse</>}</button>}
        <div className={`border-t border-white/10 p-3 ${mobile ? 'pb-6' : ''}`}>
          <div className={`flex items-center gap-2.5 ${thin ? 'justify-center' : ''}`}><Avatar name={me.name} size={36} />
            {!thin && <><div className="min-w-0 flex-1 leading-tight"><div className="truncate text-sm font-semibold">{me.name}</div><div className="truncate text-xs text-white/55">{ROLE_LABEL[role]}</div></div>
            <button onClick={signOut} className="grid h-10 w-10 place-items-center rounded-xl text-white/55 hover:bg-white/[.06] hover:text-white" aria-label="Sign out"><LogOut size={17} /></button></>}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-[100dvh] overflow-hidden">
      <aside className={`hidden shrink-0 transition-[width] duration-200 lg:block ${slim ? 'w-[76px]' : 'w-64'}`}>{side(false)}</aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" onClick={() => setOpen(false)}>
          <div className="absolute inset-0 animate-fade bg-navy/55" />
          <aside className="absolute inset-y-0 left-0 w-[290px] animate-drawer shadow-pop" onClick={(e) => e.stopPropagation()}><button className="absolute right-2 top-5 z-10 grid h-10 w-10 place-items-center rounded-xl text-white/70" onClick={() => setOpen(false)} aria-label="Close menu"><X size={18} /></button>{side(true)}</aside>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-[60px] items-center gap-2 border-b border-line bg-card/90 px-3 backdrop-blur lg:h-16 lg:px-6">
          <button className="grid h-10 w-10 place-items-center rounded-xl hover:bg-sunk lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Menu size={20} /></button>
          <div className="flex min-w-0 flex-1 items-center gap-2 lg:hidden"><img src="./logo-mark.png" alt="" className="h-8 w-8 rounded-lg object-contain" /><span className="truncate text-[15px] font-bold tracking-tight">SR Kitchen</span></div>
          <div className="hidden flex-1 lg:block"><div className="text-[13px] font-medium text-muted">{dateText}</div></div>
          {!online && <span className="pill bg-warn/15 text-accent"><WifiOff size={13} /><span className="hidden sm:inline">Reconnecting…</span></span>}
          <div className="relative">
            <button onClick={() => { setBell(!bell); setMenu(false) }} className="relative grid h-10 w-10 place-items-center rounded-xl border border-line bg-card text-ink shadow-soft transition hover:bg-sunk" aria-label={`Reminders (${bellCount})`}><Bell size={18} />{bellCount > 0 && <span className="num absolute -right-1.5 -top-1.5 min-w-[20px] rounded-full bg-sr px-1 text-center text-[11px] font-bold leading-5 text-white ring-2 ring-white">{bellCount}</span>}</button>
            {bell && (<>
              <div className="fixed inset-0 z-30" onClick={() => setBell(false)} />
              <div className="absolute right-0 z-40 mt-2 w-[min(360px,calc(100vw-24px))] animate-pop overflow-hidden rounded-2xl border border-line bg-card shadow-pop">
                <div className="flex items-center justify-between border-b border-line px-4 py-3"><b>Reminders</b><span className="text-xs text-muted">{bellCount} pending</span></div>
                <div className="max-h-[60vh] overflow-y-auto">
                  {[...wait.map((l) => ({ l, t: `Waiting for reply · ${ago(waiting(l)!.at)}`, to: 'inbox-' + l.id })), ...late.map((l) => ({ l, t: `Late follow-up · was due ${fmtWhen(l.nextAt!)}`, to: 'lead-' + l.id }))].slice(0, 30).map(({ l, t, to }) => (
                    <button key={to} onClick={() => { setBell(false); go(to) }} className="flex w-full items-start gap-3 border-b border-line px-4 py-3 text-left last:border-0 hover:bg-sunk/60"><SourceIcon source={l.source} size={12} /><div><div className="text-sm font-semibold">{l.name}{boss ? <span className="font-normal text-muted"> · {name(l.assignedTo)}</span> : ''}</div><div className="text-xs text-bad">{t}</div></div></button>
                  ))}
                  {!bellCount && <div className="p-8 text-center text-sm text-muted">Nothing pending. 🎉</div>}
                </div>
              </div>
            </>)}
          </div>
          <div className="relative">
            <button onClick={() => { setMenu(!menu); setBell(false) }} className="flex items-center gap-2 rounded-xl p-1 pr-1.5 transition hover:bg-sunk lg:pr-2.5" aria-label="Profile menu">
              <Avatar name={me.name} size={34} />
              <span className="hidden text-left leading-tight lg:block"><span className="block text-sm font-semibold">{me.name}</span><span className="block text-xs text-muted">{ROLE_LABEL[role]}</span></span>
              <ChevronDown size={15} className="hidden text-muted lg:block" />
            </button>
            {menu && (<>
              <div className="fixed inset-0 z-30" onClick={() => setMenu(false)} />
              <div className="absolute right-0 z-40 mt-2 w-60 animate-pop overflow-hidden rounded-2xl border border-line bg-card shadow-pop">
                <div className="border-b border-line px-4 py-3"><div className="font-semibold">{me.name}</div><div className="text-xs text-muted">{ROLE_LABEL[role]} · {settings.shop.split(' ').slice(0, 3).join(' ')}</div></div>
                <button onClick={() => { setMenu(false); go('notify') }} className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm hover:bg-sunk"><BellRing size={16} className="text-muted" /> Notifications</button>
                {boss && <button onClick={() => { setMenu(false); go('settings') }} className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm hover:bg-sunk"><Cog size={16} className="text-muted" /> Settings</button>}
                <button onClick={signOut} className="flex w-full items-center gap-2.5 border-t border-line px-4 py-2.5 text-sm font-semibold text-bad hover:bg-bad/5"><LogOut size={16} /> Sign out</button>
              </div>
            </>)}
          </div>
        </header>
        <main id="main" className={full ? `flex-1 overflow-hidden ${chatOpen ? '' : 'pb-[60px]'} lg:pb-0` : 'scroll-thin flex-1 overscroll-y-contain overflow-y-auto overflow-x-hidden px-3 pb-24 pt-4 sm:px-6 sm:pt-6 lg:pb-8'}>
          {pushOff && !full && base !== 'notify' && <button onClick={() => go('notify')} className="mb-4 flex w-full animate-rise items-center gap-2.5 rounded-2xl border border-brand/15 bg-brand/[.06] px-4 py-3 text-left text-sm font-medium text-brand"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-brand text-white"><BellRing size={16} /></span><span className="flex-1">Turn on phone notifications so you never miss a message or job</span><span className="font-semibold underline">Turn on</span></button>}
          {full ? page : <div key={base} className="animate-rise">{page}</div>}
        </main>
        <nav className={`fixed inset-x-0 bottom-0 z-30 border-t ${chatOpen ? 'hidden' : ''} border-line bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden`} aria-label="Quick menu">
          <div className="flex">
            {bottom.map((n) => {
              const on = active(n.r), badge = badgeOf(n.r)
              return (
                <a key={n.r} href={'#' + n.r} className={`relative flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${on ? 'text-brand' : 'text-muted'}`}>
                  {on && <span className="absolute top-0 h-[3px] w-8 rounded-b-full bg-sr" />}
                  <span className="relative"><n.icon size={21} strokeWidth={on ? 2.3 : 1.9} />{badge > 0 && <span className="num absolute -right-2.5 -top-1.5 min-w-[17px] rounded-full bg-sr px-1 text-center text-[10px] font-bold leading-[17px] text-white">{badge}</span>}</span>
                  <span className="max-w-full truncate px-1">{n.text.split(' ')[0].replace('WhatsApp', 'Inbox').replace('Quotations', 'Quotes').replace('Delivery', 'Jobs')}</span>
                </a>
              )
            })}
            <button onClick={() => setOpen(true)} className="flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-medium text-muted"><MoreHorizontal size={21} /><span>More</span></button>
          </div>
        </nav>
      </div>
      {showIncoming && (
        <div role="status" className="fixed right-3 top-[72px] z-50 w-[min(360px,calc(100vw-24px))] animate-slidein rounded-2xl border border-[#25D366]/40 bg-card p-4 shadow-pop">
          <div className="flex items-start gap-3"><SourceIcon source="whatsapp_ad" size={16} />
            <div className="min-w-0 flex-1"><div className="text-xs font-bold uppercase tracking-wide text-[#128c4a]">New WhatsApp message</div><div className="font-bold">{incoming!.name}</div><div className="truncate text-sm">“{incoming!.msgs[incoming!.msgs.length - 1]?.text}”</div><div className="text-xs text-muted">{incoming!.ad ? incoming!.ad + ' · ' : ''}{name(incoming!.assignedTo)}</div></div>
            <button onClick={clearIncoming} aria-label="Close" className="text-muted"><X size={16} /></button></div>
          <button className="btn-wa mt-3 w-full" onClick={() => { const id = incoming!.id; clearIncoming(); go('inbox-' + id) }}><MessageCircle size={15} /> Reply now</button>
        </div>
      )}
    </div>
  )
}
