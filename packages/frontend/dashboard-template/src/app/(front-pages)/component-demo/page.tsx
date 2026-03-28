'use client'

import { useState, useMemo } from 'react'

import Box from '@mui/material/Box'
import Grid from '@mui/material/Grid'
import Typography from '@mui/material/Typography'
import Divider from '@mui/material/Divider'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import type { ColumnDef } from '@tanstack/react-table'

// Local MUI Wrappers (Vuexy originals)
import CustomAvatar from '@core/components/mui/Avatar'
import CustomBadge from '@core/components/mui/Badge'
import CustomChip from '@core/components/mui/Chip'
import DirectionalIcon from '@components/DirectionalIcon'

// Shared Dialogs
import { ConfirmationDialog } from '@boilerplate/shared-frontend/dialogs'

// Shared Card Statistics
import { CardStatHorizontal } from '@boilerplate/shared-frontend/card-statistics'
import { CardStatVertical } from '@boilerplate/shared-frontend/card-statistics'

// Shared Data Table
import { DebouncedInput } from '@boilerplate/shared-frontend/data-table'
import { TablePaginationComponent } from '@boilerplate/shared-frontend/data-table'
import { AppDataTable } from '@boilerplate/shared-frontend/data-table'
import type { TableFilterState } from '@boilerplate/types'

// Shared Misc Pages
import { NotFoundPage } from '@boilerplate/shared-frontend/misc-pages'
import { ComingSoonPage } from '@boilerplate/shared-frontend/misc-pages'

// Icons (inline SVGs for demo)
const UserIcon = () => (
  <svg
    width='24'
    height='24'
    viewBox='0 0 24 24'
    fill='none'
    stroke='currentColor'
    strokeWidth='2'
    strokeLinecap='round'
    strokeLinejoin='round'
  >
    <path d='M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2' />
    <circle cx='12' cy='7' r='4' />
  </svg>
)

const ChartIcon = () => (
  <svg
    width='24'
    height='24'
    viewBox='0 0 24 24'
    fill='none'
    stroke='currentColor'
    strokeWidth='2'
    strokeLinecap='round'
    strokeLinejoin='round'
  >
    <line x1='18' y1='20' x2='18' y2='10' />
    <line x1='12' y1='20' x2='12' y2='4' />
    <line x1='6' y1='20' x2='6' y2='14' />
  </svg>
)

const ShoppingIcon = () => (
  <svg
    width='24'
    height='24'
    viewBox='0 0 24 24'
    fill='none'
    stroke='currentColor'
    strokeWidth='2'
    strokeLinecap='round'
    strokeLinejoin='round'
  >
    <circle cx='9' cy='21' r='1' />
    <circle cx='20' cy='21' r='1' />
    <path d='M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6' />
  </svg>
)

const WarningIcon = () => (
  <svg width='48' height='48' viewBox='0 0 24 24' fill='currentColor'>
    <path d='M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z' />
  </svg>
)

function SectionTitle({ children }: { children: string }) {
  return (
    <Box sx={{ mb: 3, mt: 5 }}>
      <Typography variant='h5' sx={{ fontWeight: 600, mb: 1 }}>
        {children}
      </Typography>
      <Divider />
    </Box>
  )
}

export default function ComponentDemoPage() {
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [asyncConfirmOpen, setAsyncConfirmOpen] = useState(false)
  const [debouncedValue, setDebouncedValue] = useState<string | number>('')
  const [pageIndex, setPageIndex] = useState(0)

  return (
    <Box sx={{ maxWidth: 1200, mx: 'auto', px: 4, py: 6 }}>
      <Typography variant='h3' sx={{ fontWeight: 700, mb: 1 }}>
        Shared Component Library Demo
      </Typography>
      <Typography sx={{ color: 'var(--mui-palette-text-secondary)', mb: 4 }}>
        @boilerplate/shared-frontend - Faz 6b-6g components
      </Typography>

      {/* ===== MUI WRAPPERS ===== */}
      <SectionTitle>6b: MUI Wrappers</SectionTitle>

      {/* CustomAvatar */}
      <Typography variant='h6' sx={{ mb: 2 }}>
        CustomAvatar
      </Typography>
      <Box sx={{ display: 'flex', gap: 2, mb: 4, alignItems: 'center', flexWrap: 'wrap' }}>
        <CustomAvatar color='primary' skin='filled' size={48}>
          AB
        </CustomAvatar>
        <CustomAvatar color='success' skin='light' size={48}>
          CD
        </CustomAvatar>
        <CustomAvatar color='error' skin='light-static' size={48}>
          EF
        </CustomAvatar>
        <CustomAvatar color='warning' skin='filled' size={48}>
          <UserIcon />
        </CustomAvatar>
        <CustomAvatar color='info' skin='light' size={64}>
          <ChartIcon />
        </CustomAvatar>
        <CustomAvatar color='secondary' skin='filled' size={36}>
          SM
        </CustomAvatar>
      </Box>

      {/* CustomBadge */}
      <Typography variant='h6' sx={{ mb: 2 }}>
        CustomBadge
      </Typography>
      <Box sx={{ display: 'flex', gap: 4, mb: 4, alignItems: 'center' }}>
        <CustomBadge badgeContent={4} color='primary'>
          <CustomAvatar color='primary' skin='light' size={42}>
            <UserIcon />
          </CustomAvatar>
        </CustomBadge>
        <CustomBadge badgeContent={12} color='error'>
          <CustomAvatar color='error' skin='light' size={42}>
            <ChartIcon />
          </CustomAvatar>
        </CustomBadge>
        <CustomBadge badgeContent='new' color='success' tonal>
          <CustomAvatar color='success' skin='light' size={42}>
            <ShoppingIcon />
          </CustomAvatar>
        </CustomBadge>
      </Box>

      {/* CustomChip */}
      <Typography variant='h6' sx={{ mb: 2 }}>
        CustomChip
      </Typography>
      <Box sx={{ display: 'flex', gap: 2, mb: 4, flexWrap: 'wrap' }}>
        <CustomChip label='Default' color='primary' />
        <CustomChip label='Round' color='success' round />
        <CustomChip label='Outlined' color='error' variant='outlined' />
        <CustomChip label='Round Outlined' color='warning' variant='outlined' round />
        <CustomChip label='With Delete' color='info' onDelete={() => {}} />
        <CustomChip label='Small' color='secondary' size='small' round />
      </Box>

      {/* DirectionalIcon */}
      <Typography variant='h6' sx={{ mb: 2 }}>
        DirectionalIcon (LTR mode)
      </Typography>
      <Box sx={{ display: 'flex', gap: 2, mb: 4, alignItems: 'center' }}>
        <Typography variant='body2'>Previous:</Typography>
        <DirectionalIcon ltrIconClass='tabler-chevron-left' rtlIconClass='tabler-chevron-right' />
        <Typography variant='body2'>Next:</Typography>
        <DirectionalIcon ltrIconClass='tabler-chevron-right' rtlIconClass='tabler-chevron-left' />
      </Box>

      {/* ===== DIALOGS ===== */}
      <SectionTitle>6d: Dialogs</SectionTitle>

      <Box sx={{ display: 'flex', gap: 2, mb: 4, flexWrap: 'wrap' }}>
        <Button variant='contained' color='error' onClick={() => setConfirmOpen(true)}>
          Open Confirmation Dialog
        </Button>
        <Button variant='contained' color='warning' onClick={() => setAsyncConfirmOpen(true)}>
          Open Async Confirmation
        </Button>
      </Box>

      <ConfirmationDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false)
        }}
        title='Delete this item?'
        message='This action cannot be undone. The item will be permanently removed.'
        confirmText='Delete'
        cancelText='Cancel'
        confirmColor='error'
        icon={
          <Box sx={{ color: 'error.main' }}>
            <WarningIcon />
          </Box>
        }
      />

      <ConfirmationDialog
        open={asyncConfirmOpen}
        onClose={() => setAsyncConfirmOpen(false)}
        onConfirm={async () => {
          await new Promise(resolve => setTimeout(resolve, 2000))
          setAsyncConfirmOpen(false)
        }}
        title='Processing...'
        message='This simulates an async operation (2 seconds). Buttons will be disabled.'
        confirmText='Confirm'
        confirmColor='warning'
      />

      {/* ===== CARD STATISTICS ===== */}
      <SectionTitle>6f: Card Statistics</SectionTitle>

      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <CardStatHorizontal title='Total Users' stats='21,459' icon={<UserIcon />} iconColor='primary' />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <CardStatHorizontal title='Revenue' stats='$48,200' icon={<ChartIcon />} iconColor='success' />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <CardStatHorizontal title='Orders' stats='1,423' icon={<ShoppingIcon />} iconColor='warning' />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <CardStatVertical
            title='Total Profit'
            subtitle='Last week'
            stats='$25,174'
            icon={<ChartIcon />}
            iconColor='info'
            chipText='+12.2%'
            chipColor='success'
          />
        </Grid>
      </Grid>

      {/* ===== DATA TABLE ===== */}
      <SectionTitle>6g-1: Data Table Utilities</SectionTitle>

      {/* DebouncedInput */}
      <Typography variant='h6' sx={{ mb: 2 }}>
        DebouncedInput (500ms debounce)
      </Typography>
      <Box sx={{ display: 'flex', gap: 2, mb: 3, alignItems: 'center' }}>
        <DebouncedInput
          value=''
          onChange={val => setDebouncedValue(val)}
          placeholder='Type to search...'
          size='small'
          sx={{ width: 300 }}
        />
        <Typography sx={{ color: 'var(--mui-palette-text-secondary)' }}>
          Debounced value: <strong>{String(debouncedValue) || '(empty)'}</strong>
        </Typography>
      </Box>

      {/* TablePaginationComponent */}
      <Typography variant='h6' sx={{ mb: 2 }}>
        TablePaginationComponent
      </Typography>
      <Box sx={{ border: 1, borderColor: 'divider', borderRadius: 1, mb: 4 }}>
        <Box sx={{ p: 2 }}>
          <Typography variant='body2' sx={{ color: 'var(--mui-palette-text-secondary)' }}>
            Simulated table with 95 rows, 10 per page. Current page: {pageIndex + 1}
          </Typography>
        </Box>
        <TablePaginationComponent totalRows={95} pageSize={10} pageIndex={pageIndex} onPageChange={setPageIndex} />
      </Box>

      {/* ===== MISC PAGES ===== */}
      <SectionTitle>6g-2: Misc Pages (Embedded Preview)</SectionTitle>

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Typography variant='h6' sx={{ mb: 1 }}>
            NotFoundPage
          </Typography>
          <Box sx={{ border: 1, borderColor: 'divider', borderRadius: 1, overflow: 'hidden' }}>
            <NotFoundPage
              title='404 - Page Not Found'
              description='The page you are looking for might have been removed.'
              actionText='Go Home'
              onGoHome={() => alert('Go home clicked!')}
              sx={{ minHeight: '300px' }}
            />
          </Box>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Typography variant='h6' sx={{ mb: 1 }}>
            ComingSoonPage
          </Typography>
          <Box sx={{ border: 1, borderColor: 'divider', borderRadius: 1, overflow: 'hidden' }}>
            <ComingSoonPage
              title='Feature Coming Soon'
              subtitle="We're working hard on something amazing."
              onSubmit={email => alert(`Notify: ${email}`)}
              sx={{ minHeight: '300px' }}
            />
          </Box>
        </Grid>
      </Grid>

      {/* ===== APP DATA TABLE ===== */}
      <SectionTitle>7a: AppDataTable (Enterprise Data Table)</SectionTitle>

      <AppDataTableDemo />

      <Box sx={{ mt: 6, mb: 4, textAlign: 'center' }}>
        <Typography variant='body2' sx={{ color: 'var(--mui-palette-text-disabled)' }}>
          Demo page for @boilerplate/shared-frontend Faz 6b-7a components
        </Typography>
      </Box>
    </Box>
  )
}

// ============================================
// AppDataTable Demo Component
// ============================================

interface User {
  id: number
  name: string
  email: string
  role: string
  status: 'active' | 'inactive' | 'pending'
  createdAt: string
}

const DEMO_USERS: User[] = Array.from({ length: 35 }, (_, i) => ({
  id: i + 1,
  name: [
    'Alice Johnson',
    'Bob Smith',
    'Charlie Brown',
    'Diana Prince',
    'Eve Davis',
    'Frank Miller',
    'Grace Lee',
    'Henry Wilson',
    'Ivy Chen',
    'Jack Taylor'
  ][i % 10],
  email: `user${i + 1}@example.com`,
  role: ['Admin', 'Editor', 'Viewer', 'Moderator'][i % 4],
  status: (['active', 'inactive', 'pending'] as const)[i % 3],
  createdAt: new Date(2024, 0, i + 1).toISOString().split('T')[0]
}))

const statusColorMap: Record<string, 'success' | 'error' | 'warning'> = {
  active: 'success',
  inactive: 'error',
  pending: 'warning'
}

function AppDataTableDemo() {
  const [filterLog, setFilterLog] = useState<string>('')

  const columns = useMemo<ColumnDef<User, unknown>[]>(
    () => [
      {
        accessorKey: 'id',
        header: 'ID',
        size: 70,
        enableResizing: false
      },
      {
        accessorKey: 'name',
        header: 'Name',
        size: 200
      },
      {
        accessorKey: 'email',
        header: 'Email',
        size: 250
      },
      {
        accessorKey: 'role',
        header: 'Role',
        size: 120
      },
      {
        accessorKey: 'status',
        header: 'Status',
        size: 120,
        cell: ({ getValue }) => {
          const status = getValue() as string

          return <Chip label={status} color={statusColorMap[status] ?? 'default'} size='small' variant='outlined' />
        }
      },
      {
        accessorKey: 'createdAt',
        header: 'Created',
        size: 130
      }
    ],
    []
  )

  const handleFilterChange = (filters: TableFilterState & { search: string }) => {
    setFilterLog(
      `page=${filters.page}, pageSize=${filters.pageSize}, sort=${filters.sortBy}:${filters.sortOrder}, search="${filters.search}"`
    )
  }

  return (
    <Box sx={{ mb: 4 }}>
      <Typography variant='body2' sx={{ color: 'var(--mui-palette-text-secondary)', mb: 2 }}>
        Client-side mode: 35 users, sorting, search, pagination, column resizing, row click
      </Typography>

      <AppDataTable<User>
        tableId='demo-users'
        data={DEMO_USERS}
        columns={columns}
        total={DEMO_USERS.length}
        manualPagination={false}
        manualSorting={false}
        manualFiltering={false}
        searchable={true}
        enableSorting={true}
        enableColumnResizing={true}
        defaultPageSize={10}
        defaultSortBy='id'
        defaultSortOrder='asc'
        onFilterChange={handleFilterChange}
        onRowClick={row => alert(`Clicked: ${row.name} (${row.email})`)}
        paperVariant='outlined'
        texts={{
          search: 'Search users...',
          noResults: 'No users found',
          itemsPerPage: 'Users per page'
        }}
      />

      {filterLog && (
        <Box sx={{ mt: 2, p: 2, bgcolor: 'action.hover', borderRadius: 1 }}>
          <Typography variant='caption' component='pre' sx={{ fontFamily: 'monospace' }}>
            Filter state: {filterLog}
          </Typography>
        </Box>
      )}
    </Box>
  )
}
