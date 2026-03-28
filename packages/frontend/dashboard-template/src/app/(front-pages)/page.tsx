'use client'

// MUI Imports
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'

/**
 * Landing page placeholder.
 * Replace this with your actual landing page content.
 */
const LandingPage = () => {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100dvh',
        gap: 4,
        p: 4,
        textAlign: 'center'
      }}
    >
      <Typography variant='h2'>Welcome</Typography>
      <Typography variant='h5' sx={{ color: 'var(--mui-palette-text-secondary)' }}>
        This is the landing page. Replace this with your content.
      </Typography>
      <Box sx={{ display: 'flex', gap: 2 }}>
        <Button variant='contained' href='/home'>
          Go to Dashboard
        </Button>
        <Button variant='outlined' href='/login'>
          Sign In
        </Button>
      </Box>
    </Box>
  )
}

export default LandingPage
