import { useState } from 'react'
import { Eye, EyeOff, LogIn } from 'lucide-react'
import { useStore } from '../store'
import { Logo } from '../components/ui'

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
    <div className="grid min-h-full place-items-center bg-bg px-4 py-10">
      <form onSubmit={go} className="card w-full max-w-sm p-6">
        <div className="flex items-center gap-3"><Logo size={48} /><div className="leading-tight"><h1 className="font-num text-lg font-bold">{settings.shop}</h1><p className="text-xs text-muted">Staff login</p></div></div>
        <label className="mt-6 block"><span className="label">Mobile number</span><input className="input" inputMode="tel" autoComplete="username" value={login} onChange={(e) => setLogin(e.target.value)} placeholder="10 digit mobile number" required /></label>
        <label className="mt-3 block"><span className="label">Password</span>
          <span className="relative block"><input className="input pr-11" type={show ? 'text' : 'password'} autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} required />
            <button type="button" className="absolute right-1 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center text-muted" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? <EyeOff size={17} /> : <Eye size={17} />}</button></span></label>
        {err && <p role="alert" className="mt-3 rounded-lg bg-bad/10 px-3 py-2 text-sm font-semibold text-bad">{err}</p>}
        <button className="btn-primary mt-5 w-full" disabled={busy}><LogIn size={16} /> {busy ? 'Signing in…' : 'Sign in'}</button>
        <p className="mt-4 text-center text-xs text-muted">Forgot password? Ask the owner or manager to reset it.</p>
      </form>
    </div>
  )
}
