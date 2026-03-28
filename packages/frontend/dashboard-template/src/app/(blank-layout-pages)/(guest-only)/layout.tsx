// HOC Imports
import GuestOnlyRoute from '@/hocs/GuestOnlyRoute'

// Type Imports
import type { ChildrenType } from '@core/types'

const Layout = async ({ children }: ChildrenType) => {
  return <GuestOnlyRoute>{children}</GuestOnlyRoute>
}

export default Layout
