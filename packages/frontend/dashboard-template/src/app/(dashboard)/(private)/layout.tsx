// HOC Imports
import { AuthGuard } from '@/hocs/AuthGuard'

// Type Imports
import type { ChildrenType } from '@core/types'

const Layout = async ({ children }: ChildrenType) => {
  return <AuthGuard>{children}</AuthGuard>
}

export default Layout
