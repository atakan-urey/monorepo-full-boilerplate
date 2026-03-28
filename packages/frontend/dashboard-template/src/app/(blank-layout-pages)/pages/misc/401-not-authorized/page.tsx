// Next Imports
import type { Metadata } from 'next'

// Component Imports
import NotAuthorized from '@views/pages/misc/NotAuthorized'

// Server Action Imports
import { getServerMode } from '@core/utils/serverHelpers'

export const metadata: Metadata = {
  title: '401 - Not Authorized',
  description: 'You are not authorized to access this page'
}

const Error401 = async () => {
  const mode = await getServerMode()

  return <NotAuthorized mode={mode} />
}

export default Error401
