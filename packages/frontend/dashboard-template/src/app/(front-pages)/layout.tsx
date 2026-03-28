// Type Imports
import type { ChildrenType } from '@core/types'

// Component Imports
import Providers from '@components/Providers'

/**
 * Front pages layout — no sidebar/dashboard chrome.
 * Used for landing pages, pricing pages, public-facing content, etc.
 */
const Layout = async ({ children }: ChildrenType) => {
  const direction = 'ltr'

  return (
    <Providers direction={direction}>
      {children}
    </Providers>
  )
}

export default Layout
