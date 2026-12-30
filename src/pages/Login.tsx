import { useState } from 'react'
import { Eye, EyeOff, LogIn } from 'lucide-react'
import { useStore } from '../store'

export default function Login() {
  const { signIn, settings } = useStore()
  const [login, setLogin] = useState('')
  const [pw, setPw] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const go = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); setBusy(true)
    try { await signIn(login, pw) } catch (x) { setErr((x as Error).message) } finally { setBusy(false) }
  }
  return (
    <div className="flex min-h-full bg-bg">
      <div className="relative hidden w-[46%] overflow-hidden bg-navy p-12 text-white lg:flex lg:flex-col">
        <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-sr/20 blur-3xl" />
        <div className="absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-brand/60 blur-3xl" />
        <div className="relative flex items-center gap-3"><img src="./logo-mark.png" alt="" className="h-12 w-12 rounded-2xl bg-white p-1" /><div><div className="text-lg font-bold">SR Kitchen CRM</div><div className="text-sm text-white/60">{settings.shop}</div></div></div>
        <div className="relative mt-auto max-w-md">
          <h2 className="text-[34px] font-bold leading-tight tracking-tight">Every customer, quotation and job in one place.</h2>
          <p className="mt-4 text-white/65">WhatsApp chats, leads, quotations, delivery & service jobs, attendance and salary – for the whole SR team.</p>
          <div className="mt-8 flex gap-2"><span className="h-1.5 w-10 rounded-full bg-sr" /><span className="h-1.5 w-4 rounded-full bg-white/25" /><span className="h-1.5 w-4 rounded-full bg-white/25" /></div>
        </div>
      </div>
      <div className="grid flex-1 place-items-center px-5 py-10">
        <form onSubmit={go} className="w-full max-w-sm animate-rise">
          <div className="mb-8 flex flex-col items-center text-center lg:items-start lg:text-left">
            <img src="./logo-mark.png" alt="" className="mb-4 h-16 w-16 rounded-2xl bg-white object-contain p-1 shadow-soft lg:hidden" />
            <h1 className="text-[26px] font-bold tracking-tight">Welcome back</h1>
            <p className="mt-1 text-sm text-muted">Sign in to {settings.shop}</p>
          </div>
          <label className="block"><span className="label">Mobile number</span><input className="input py-3" inputMode="tel" autoComplete="username" value={login} onChange={(e) => setLogin(e.target.value)} placeholder="10 digit mobile number" required /></label>
          <label className="mt-4 block"><span className="label">Password</span>
            <span className="relative block"><input className="input py-3 pr-11" type={show ? 'text' : 'password'} autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} required />
              <button type="button" className="absolute right-1 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center text-muted" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? <EyeOff size={17} /> : <Eye size={17} />}</button></span></label>
          {err && <p role="alert" className="mt-4 animate-rise rounded-xl bg-bad/10 px-3.5 py-2.5 text-sm font-medium text-bad">{err}</p>}
          <button className="btn-primary mt-6 w-full py-3 text-base" disabled={busy}><LogIn size={17} /> {busy ? 'Signing in…' : 'Sign in'}</button>
          <p className="mt-5 text-center text-xs text-muted">Forgot password? Ask the owner or manager to reset it.</p>
        </form>
      </div>
    </div>
  )
}
