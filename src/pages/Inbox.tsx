import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, FileText, Phone, Search, Send, ClipboardCheck, Megaphone, Zap } from 'lucide-react'
import { useStore } from '../store'
import { Avatar, StatusPill, SourceIcon } from '../components/ui'
import { useLeadActions } from '../components/LeadBits'
import { VoiceButton } from '../components/Voice'
import { AttachButton, ContactSheet, EmojiButton, FileSheet, LocationSheet, MsgActions, MsgBody, Quote, TemplateSheet, preview, type Picked } from '../components/Chat'
import QuoteView from '../components/QuoteView'
import { go } from '../router'
import { ago, fmtPhone, fmtTime, fmtWhen, isOverdue, isOpen, telLink, waiting, type Quote as QuoteT, type Msg, isBoss, ROLE_LABEL, replyWindowOpen, CHAT_LABEL } from '../lib'

const QUICK = ['Hi! Thank you for contacting us 🙏 Which machine are you looking for?', 'Can you share your shop location and size?', 'Our showroom: Kuttooli Road, Kizhuparamba, Malappuram. You are welcome to visit.', 'Sending the quotation now.']

/** Shared WhatsApp inbox: every chat from the Click-to-WhatsApp ads. */
export default function Inbox({ id }: { id?: string }) {
  const { leads, me, name, sendMsg, sendVoice, sendFile, sendExtra, loadTemplates, markRead, meId, quotes, settings, staff } = useStore()
  const a = useLeadActions()
  const [q, setQ] = useState('')
  const [tab, setTab] = useState<'all' | 'waiting' | 'mine'>('all')
  const [text, setText] = useState('')
  const [view, setView] = useState<QuoteT | null>(null)
  const end = useRef<HTMLDivElement>(null)
  const mgr = isBoss(me.role)
  const base = leads.filter((l) => l.msgs.length && (mgr || l.assignedTo === me.id))
  const list = base
    .filter((l) => tab === 'all' || (tab === 'waiting' ? !!waiting(l) : l.assignedTo === me.id))
    .filter((l) => !q || l.name.toLowerCase().includes(q.toLowerCase()) || l.phone.includes(q) || (l.business || '').toLowerCase().includes(q.toLowerCase()))
    .sort((x, y) => y.msgs[y.msgs.length - 1].at.localeCompare(x.msgs[x.msgs.length - 1].at))
  const cur = leads.find((l) => l.id === id)
  useEffect(() => { if (cur) { markRead(cur.id); setTimeout(() => end.current?.scrollIntoView({ block: 'end' }), 30) } }, [cur?.id, cur?.msgs.length]) // eslint-disable-line react-hooks/exhaustive-deps
  const [sending, setSending] = useState(false)
  const [quick, setQuick] = useState(false)
  const [reply, setReply] = useState<Msg | null>(null)
  const [sel, setSel] = useState<Msg | null>(null)
  const [picked, setPicked] = useState<Picked | null>(null)
  const [sheet, setSheet] = useState<'loc' | 'contact' | 'tpl' | null>(null)
  useEffect(() => { setReply(null); setSel(null) }, [cur?.id])
  const send = async (t = text) => { if (!t.trim() || !cur || sending) return; setSending(true); const ok = await sendMsg(cur.id, t.trim(), meId!, undefined, reply?.wamid); setSending(false); if (ok) { setText(''); setReply(null) } }
  // reactions are shown on the message they react to, not as separate bubbles
  const reacts: Record<string, { them?: string; us?: string }> = {}
  for (const m of cur?.msgs || []) if (m.kind === 'reaction' && m.target) (reacts[m.target] ||= {})[m.from] = m.react || undefined
  const shown = (cur?.msgs || []).filter((m) => m.kind !== 'reaction')
  const byWamid = new Map((cur?.msgs || []).filter((m) => m.wamid).map((m) => [m.wamid!, m]))
  const who = (m: Msg) => (m.from === 'us' ? (m.by ? name(m.by) : 'You') : cur?.name || 'Customer')
  const react = async (m: Msg, e: string) => { setSel(null); if (cur && m.wamid) await sendExtra(cur.id, { react: { target: m.wamid, emoji: e } }) }
  const sendPicked = async (caption: string) => { if (!cur || !picked) return; const ok = await sendFile(cur.id, picked.file, picked.kind, picked.name, caption, reply?.wamid); if (ok) { if (picked.url) URL.revokeObjectURL(picked.url); setPicked(null); setReply(null) } }
  const sendLoc = async (l: { lat: number; lng: number; name?: string; address?: string }) => { if (cur && await sendExtra(cur.id, { location: l, replyTo: reply?.wamid })) { setSheet(null); setReply(null) } }
  const sendContact = async (c: { name: string; phone: string; org?: string }) => { if (cur && await sendExtra(cur.id, { contact: c, replyTo: reply?.wamid })) { setSheet(null); setReply(null) } }
  const open24 = cur ? replyWindowOpen(cur) : true
  const tplGuess = (n: string, i: number) => {
    if (!cur) return ''
    if (i === 1) return cur.name
    if (n.startsWith('sr_quote')) { const q = quotes.filter((x) => x.leadId === cur.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]; return q ? 'No. ' + q.no : '' }
    if (n.startsWith('sr_followup') || n === 'sr_service_reminder') return cur.interest || ''
    return ''
  }
  const sendTpl = async (t: { name: string; lang: string; params: string[]; text: string }) => { if (cur && await sendExtra(cur.id, { template: t })) setSheet(null) }
  const people = [{ name: settings.shop || 'Shop', phone: settings.phone, sub: 'Shop', org: settings.shop }, ...(settings.waNumber && settings.waNumber !== settings.phone ? [{ name: (settings.shop || 'Shop') + ' (WhatsApp)', phone: settings.waNumber, sub: 'Shop WhatsApp', org: settings.shop }] : []),
    ...staff.filter((x) => x.active && x.phone && x.role !== 'freelancer').map((x) => ({ name: x.name, phone: x.phone, sub: ROLE_LABEL[x.role], org: settings.shop }))].filter((x) => x.phone)
  const waitingCount = base.filter((l) => waiting(l)).length

  return (
    <div className="flex h-full">
      {/* list */}
      <div className={`w-full shrink-0 flex-col border-r border-line bg-card md:flex md:w-[340px] ${cur ? 'hidden' : 'flex'}`}>
        <div className="border-b border-line p-3">
          <h1 className="mb-2 font-num text-xl font-bold">Inbox</h1>
          <label className="relative block"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" /><input className="input pl-9" placeholder="Search chats" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search chats" /></label>
          <div className="mt-2 flex gap-1.5">
            <button className={`chip ${tab === 'all' ? 'chip-on' : ''}`} onClick={() => setTab('all')}>All</button>
            <button className={`chip ${tab === 'waiting' ? 'chip-on' : waitingCount ? 'text-bad' : ''}`} onClick={() => setTab('waiting')}>Not replied <b className="num">{waitingCount}</b></button>
            {mgr && <button className={`chip ${tab === 'mine' ? 'chip-on' : ''}`} onClick={() => setTab('mine')}>Mine</button>}
          </div>
        </div>
        <div className="flex-1 divide-y divide-line overflow-y-auto">
          {list.map((l) => {
            const last = l.msgs[l.msgs.length - 1]
            const w = waiting(l)
            return (
              <button key={l.id} onClick={() => go('inbox-' + l.id)} className={`flex w-full gap-3 px-3 py-3 text-left hover:bg-sunk/60 ${cur?.id === l.id ? 'bg-brand/[0.07]' : ''}`}>
                <div className="relative"><Avatar name={l.name} size={40} /><span className="absolute -bottom-1 -right-1"><SourceIcon source={l.source} size={9} /></span></div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2"><span className={`truncate ${l.unread ? 'font-extrabold' : 'font-semibold'}`}>{l.name}{l.business ? <span className="font-normal text-muted"> · {l.business}</span> : ''}</span><span className={`shrink-0 text-[11px] ${w ? 'font-bold text-bad' : 'text-muted'}`}>{w ? ago(w.at).replace(' ago', '') : fmtTime(last.at)}</span></div>
                  <div className="flex items-center gap-2"><span className={`flex-1 truncate text-sm ${l.unread ? 'text-ink' : 'text-muted'}`}>{last.from === 'us' ? '✓ ' : ''}{preview(last)}</span>{l.unread > 0 && <span className="num grid h-5 min-w-5 place-items-center rounded-full bg-wa px-1 text-[11px] font-bold text-[#06331a]">{l.unread}</span>}</div>
                  {mgr && <div className="text-[11px] text-muted">{name(l.assignedTo)}</div>}
                </div>
              </button>
            )
          })}
          {!list.length && <p className="p-6 text-center text-sm text-muted">No chats here.</p>}
        </div>
      </div>

      {/* conversation */}
      {cur ? (
        <div className="flex min-w-0 flex-1 flex-col bg-[#efeae2]">
          {sel ? <MsgActions m={sel} noReact={!!cur.channel} mine={sel.wamid ? reacts[sel.wamid]?.us : undefined} onReact={(e) => react(sel, e)} onReply={() => { setReply(sel); setSel(null) }} onClose={() => setSel(null)} /> :
          <div className="flex items-center gap-2 border-b border-line bg-card px-3 py-2">
            <button className="grid h-10 w-10 place-items-center md:hidden" onClick={() => go('inbox')} aria-label="Back to chats"><ArrowLeft size={18} /></button>
            <button className="flex min-w-0 flex-1 items-center gap-2.5 text-left" onClick={() => go('lead-' + cur.id)}>
              <Avatar name={cur.name} size={36} />
              <div className="min-w-0"><div className="truncate font-bold">{cur.name}{cur.business ? ' · ' + cur.business : ''}</div><div className="flex items-center gap-2 whitespace-nowrap text-xs text-muted">{cur.channel ? <span className="inline-flex items-center gap-1"><SourceIcon source={cur.source} size={9} />{CHAT_LABEL[cur.channel]}{cur.phone ? ' · ' + fmtPhone(cur.phone) : ''}</span> : fmtPhone(cur.phone)} <StatusPill status={cur.status} /></div></div>
            </button>
            {cur.phone && <a href={telLink(cur.phone)} className="btn-light px-3" aria-label="Call"><Phone size={16} /></a>}
            <button className="btn-light px-3 sm:px-4" onClick={() => go('quote-new-' + cur.id)} aria-label="Make quotation"><FileText size={16} /> <span className="hidden sm:inline">Quotation</span></button>
            <button className="btn-primary" onClick={() => a.update(cur)} aria-label="Update"><ClipboardCheck size={16} /> <span className="hidden sm:inline">Update</span></button>
          </div>}
          {cur.ad && <div className="flex items-center gap-2 bg-accent/10 px-4 py-1.5 text-xs font-semibold text-accent"><Megaphone size={14} /> From ad: {cur.ad}</div>}
          {isOpen(cur) && cur.nextAt && <div className={`px-4 py-1.5 text-xs font-semibold ${isOverdue(cur) ? 'bg-bad/10 text-bad' : 'bg-violet/10 text-violet'}`}>Next follow-up: {fmtWhen(cur.nextAt)}</div>}
          <div className="flex-1 space-y-2 overflow-y-auto px-3 py-4 sm:px-8">
            {shown.map((m) => {
              const qq = m.file ? quotes.find((x) => x.id === m.file) : undefined
              const quoted = m.replyTo ? byWamid.get(m.replyTo) : undefined
              const r = m.wamid ? reacts[m.wamid] : undefined
              const tap = (e: React.MouseEvent) => { if ((e.target as HTMLElement).closest('a,button,audio,video,input')) return; setSel(sel?.id === m.id ? null : m) }
              return (
                <div key={m.id} className={`flex ${m.from === 'us' ? 'justify-end' : 'justify-start'} ${r?.them || r?.us ? 'pb-3' : ''}`}>
                  <div onClick={tap} onContextMenu={(e) => { e.preventDefault(); setSel(m) }} className={`relative max-w-[80%] cursor-pointer select-text rounded-2xl px-3.5 py-2 text-[14px] shadow-[0_1px_1px_rgba(0,0,0,.06)] transition ${sel?.id === m.id ? 'ring-2 ring-brand/40' : ''} ${m.kind === 'sticker' ? 'bg-transparent shadow-none' : m.from === 'us' ? 'rounded-br-md bg-[#d9fdd3] text-[#111b21]' : 'rounded-bl-md bg-white text-[#111b21]'}`}>
                    {qq ? <button onClick={() => setView(qq)} className="flex items-center gap-2 font-semibold"><FileText size={16} className="text-bad" />{m.text}</button>
                      : <MsgBody m={m} onQuote={quoted ? <Quote m={quoted} who={who(quoted)} /> : null} />}
                    <div className="mt-0.5 text-right text-[10px] text-[#667781]">{m.from === 'us' && m.by ? name(m.by) + ' · ' : ''}{fmtWhen(m.at)}{m.from === 'us' && m.status ? <span className={m.status === 'read' ? 'text-[#53bdeb]' : m.status === 'failed' ? 'font-bold text-bad' : ''}> {m.status === 'failed' ? '⚠ not delivered' : m.status === 'sent' ? '✓' : '✓✓'}</span> : null}</div>
                    {(r?.them || r?.us) && <span className={`absolute -bottom-3 ${m.from === 'us' ? 'right-3' : 'left-3'} rounded-full border border-line bg-white px-1.5 text-sm leading-6 shadow-soft`}>{[r.them, r.us].filter(Boolean).join('')}</span>}
                  </div>
                </div>
              )
            })}
            <div ref={end} />
          </div>
          {!open24 && cur.channel ? (
          <div className="border-t border-line bg-card p-3 pb-[max(12px,env(safe-area-inset-bottom))]">
            <p className="text-center text-xs text-muted">⏱ This customer last messaged more than 7 days ago. {CHAT_LABEL[cur.channel]} only allows replies within 7 days, so wait for them to message again{cur.phone ? ' or call them' : ''}.</p>
            {cur.phone && <a href={telLink(cur.phone)} className="btn-light mt-2 w-full justify-center" aria-label="Call"><Phone size={16} /> Call</a>}
          </div>
          ) : !open24 ? (
          <div className="border-t border-line bg-card p-3 pb-[max(12px,env(safe-area-inset-bottom))]">
            <p className="mb-2 text-center text-xs text-muted">⏱ The customer hasn't messaged in 24 hours. WhatsApp won't deliver normal replies until they message again.</p>
            <div className="flex gap-2">
              <button className="btn-wa flex-1" onClick={() => setSheet('tpl')}><Send size={16} /> Send follow-up template</button>
              <a href={telLink(cur.phone)} className="btn-light px-4" aria-label="Call"><Phone size={16} /></a>
            </div>
          </div>
          ) : (
          <div className="border-t border-line bg-card p-2 pb-[max(8px,env(safe-area-inset-bottom))]">
            <div className={`scroll-thin mb-2 gap-1.5 overflow-x-auto ${quick ? 'flex' : 'hidden sm:flex'}`}>{QUICK.map((t) => <button key={t} className="chip shrink-0 text-xs" onClick={() => send(t)}>{t.length > 34 ? t.slice(0, 32) + '…' : t}</button>)}</div>
            {reply && <Quote m={reply} who={who(reply)} onClose={() => setReply(null)} />}
            <div className="relative flex gap-1.5 sm:gap-2">
              <AttachButton disabled={sending} onFile={setPicked} onLocation={() => setSheet('loc')} onContact={() => setSheet('contact')} />
              <button type="button" className={`btn-light px-3 sm:hidden ${quick ? 'border-brand text-brand' : ''}`} onClick={() => setQuick(!quick)} aria-label="Quick replies"><Zap size={16} /></button>
              <EmojiButton onPick={(e) => setText((t) => t + e)} />
              <input className="input min-w-0" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} placeholder="Type a reply…" aria-label="Reply" />
              {text.trim()
                ? <button className="btn-wa px-4" onClick={() => send()} disabled={sending} aria-label="Send"><Send size={16} /></button>
                : <VoiceButton key={cur.id} disabled={sending} onBusy={() => {}} onSend={(b, secs) => sendVoice(cur.id, b, secs)} />}
            </div>
            <p className="mt-1 hidden text-[11px] text-muted sm:block">{cur.channel ? `Replies go from the shop's ${CHAT_LABEL[cur.channel]} account. Replies are allowed within 7 days of the customer's last message.` : `Replies go from the business number ${fmtPhone(settings.waNumber)}. WhatsApp allows free replies within 24 hours of the customer's last message.`}</p>
          </div>
          )}
        </div>
      ) : (
        <div className="hidden flex-1 place-items-center bg-[#efeae2] text-sm text-muted md:grid">Choose a chat on the left</div>
      )}
      {a.modals}
      {view && <QuoteView q={view} onClose={() => setView(null)} />}
      {picked && <FileSheet p={picked} onCancel={() => { if (picked.url) URL.revokeObjectURL(picked.url); setPicked(null) }} onSend={sendPicked} />}
      {sheet === 'loc' && <LocationSheet shop={settings.shopLat != null && settings.shopLng != null ? { lat: settings.shopLat, lng: settings.shopLng, name: settings.shop, address: settings.address } : undefined} onCancel={() => setSheet(null)} onSend={sendLoc} />}
      {sheet === 'tpl' && <TemplateSheet load={loadTemplates} guess={tplGuess} onCancel={() => setSheet(null)} onSend={sendTpl} />}
      {sheet === 'contact' && <ContactSheet people={people} onCancel={() => setSheet(null)} onSend={sendContact} />}
    </div>
  )
}
