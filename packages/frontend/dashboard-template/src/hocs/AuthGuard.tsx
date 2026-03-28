'use client'

import { useAuth } from '@boilerplate/shared-frontend/auth'
import { useRouter } from 'next/navigation'
import { useEffect, type ReactNode } from 'react'

interface AuthGuardProps {
  children: ReactNode
}

/**
 * Client-side auth guard for protected routes.
 * Checks for authenticated user via useAuth context.
 * If not authenticated, redirects to login.
 *
 * Usage in layout.tsx:
 * ```tsx
 * import { AuthGuard } from '@/hocs/AuthGuard'
 * export default function Layout({ children }) {
 *   return <AuthGuard>{children}</AuthGuard>
 * }
 * ```
 */
export function AuthGuard({ children }: AuthGuardProps) {
  const { isAuthenticated, isLoading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace('/login')
    }
  }, [isAuthenticated, isLoading, router])

  if (isLoading) {
    return null // or a loading spinner
  }

  if (!isAuthenticated) {
    return null
  }

  return <>{children}</>
}
