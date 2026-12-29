import { useEffect, useState } from 'react'

/** Tiny hash router: #dashboard, #inbox, #inbox-c4, #orders, #order-o1 … */
export function useRoute() {
  const read = () => (location.hash.replace('#', '') || 'home')
  const [route, setRoute] = useState(read)
  useEffect(() => {
    const on = () => { setRoute(read()); document.getElementById('main')?.scrollTo(0, 0) }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return route
}
export const go = (r: string) => { location.hash = r }
