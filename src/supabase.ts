import { createClient } from '@supabase/supabase-js'

export const SB_URL = 'https://idcbsegaudqzxfagqoxk.supabase.co'
export const sb = createClient(SB_URL, 'sb_publishable_0ood2ooPPHu0P_F1ybZerA_XJS80WW1', {
  auth: { persistSession: true, autoRefreshToken: true, storageKey: 'srk-crm-auth' },
})

/** Staff sign in with their mobile number (or an email). */
export const loginEmail = (x: string) => {
  const t = x.trim()
  if (t.includes('@')) return t.toLowerCase()
  const d = t.replace(/\D/g, '')
  return (d.length > 10 ? d.slice(-10) : d) + '@staff.srkitchen.app'
}

/** Friendly text for a database / function error. */
export const errText = (e: unknown) => {
  const m = (e as { message?: string })?.message || String(e || 'Something went wrong')
  if (/Invalid login credentials/i.test(m)) return 'Wrong mobile number or password'
  if (/Failed to fetch|NetworkError|network/i.test(m)) return 'No internet. Check the connection and try again.'
  if (/JWT|session/i.test(m)) return 'Please sign in again'
  return m.replace(/^.*?ERROR:\s*/, '')
}
