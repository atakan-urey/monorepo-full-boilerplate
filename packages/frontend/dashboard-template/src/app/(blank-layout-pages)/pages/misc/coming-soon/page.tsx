// Next Imports
import type { Metadata } from 'next'

// Component Imports
import ComingSoon from '@views/pages/misc/ComingSoon'

// Server Action Imports
import { getServerMode } from '@core/utils/serverHelpers'

export const metadata: Metadata = {
  title: 'Coming Soon',
  description: 'We are launching soon'
}

const ComingSoonPage = async () => {
  const mode = await getServerMode()

  return <ComingSoon mode={mode} />
}

export default ComingSoonPage
