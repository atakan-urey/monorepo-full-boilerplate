'use client';

import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';

export default function DashboardHomePage() {
  return (
    <Box>
      <Typography
        variant="h4"
        component="h1"
        sx={{ fontWeight: 700, color: 'var(--mui-palette-text-primary)', mb: 3 }}
      >
        Welcome to Dashboard
      </Typography>

      <Paper
        sx={{
          p: 4,
          borderRadius: 2,
          border: '1px solid var(--mui-palette-divider)',
        }}
        elevation={0}
      >
        <Typography sx={{ color: 'var(--mui-palette-text-secondary)' }}>
          This is the dashboard home page. Start building your application by editing this page.
        </Typography>
      </Paper>
    </Box>
  );
}
