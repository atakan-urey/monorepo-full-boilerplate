// Next Imports
import type { Metadata } from 'next'

// Component Imports
import UnderMaintenance from '@views/pages/misc/UnderMaintenance'

// Server Action Imports
import { getServerMode } from '@core/utils/serverHelpers'

export const metadata: Metadata = {
  title: 'Under Maintenance',
  description: 'Site is currently under maintenance'
}

const UnderMaintenancePage = async () => {
  const mode = await getServerMode()

  return <UnderMaintenance mode={mode} />
}

export default UnderMaintenancePage
