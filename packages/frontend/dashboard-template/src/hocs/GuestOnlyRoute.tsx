// Next Imports
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

// Type Imports
import type { ChildrenType } from '@core/types'

/**
 * Server-side guest guard for auth pages (login, register, etc.).
 * If user is already authenticated, redirects to home.
 *
 * Usage in layout.tsx:
 * ```tsx
 * import GuestOnlyRoute from '@/hocs/GuestOnlyRoute'
 * export default async function Layout({ children }) {
 *   return <GuestOnlyRoute>{children}</GuestOnlyRoute>
 * }
 * ```
 */
export default async function GuestOnlyRoute({ children }: ChildrenType) {
  const cookieStore = await cookies()
  const accessToken = cookieStore.get('accessToken')?.value

  if (accessToken) {
    redirect('/home')
  }

  return <>{children}</>
}
