'use client'

import { useEffect } from 'react'

import { useRouter, usePathname } from 'next/navigation'

/**
 * Client component that redirects unauthenticated users to login.
 * Preserves the current URL as a return URL parameter.
 */
export default function AuthRedirect() {
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    const loginUrl = '/login'
    const redirectUrl = pathname === loginUrl ? loginUrl : `${loginUrl}?returnUrl=${encodeURIComponent(pathname)}`

    router.replace(redirectUrl)
  }, [pathname, router])

  return null
}
