import { useLocation } from 'react-router-dom'

import { useAuth } from '@/auth/useAuth'
import { Landing } from '@/pages/Landing'

import { FullPageSpinner } from './FullPageSpinner'
import { RequireAuth } from './RequireAuth'

/**
 * The front door.
 *
 * `/` is two pages: the public presentation for someone who is not signed in,
 * and the dashboard for someone who is. Everything else under this guard is
 * private and goes through RequireAuth. A crawler, or Google's brand review,
 * is never signed in, so it must find the presentation here instead of being
 * bounced to the login page.
 *
 * While the session is still being read, `/` shows a spinner rather than the
 * presentation: a signed-in user would otherwise see the pitch flash by on
 * every refresh. Visitors that do not run JavaScript get the same facts from
 * the `<noscript>` block in index.html.
 */
export function FrontDoor() {
  const { status } = useAuth()
  const { pathname } = useLocation()

  if (pathname === '/' && status !== 'authenticated') {
    return status === 'loading' ? <FullPageSpinner label="Chargement" /> : <Landing />
  }

  return <RequireAuth />
}
