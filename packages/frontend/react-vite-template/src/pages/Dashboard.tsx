import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';

export function DashboardPage() {
  return (
    <Box>
      <Typography variant="h4" sx={{ mb: 3, fontWeight: 600 }}>
        Dashboard
      </Typography>
      <Paper
        elevation={0}
        sx={{
          p: 4,
          border: '1px solid var(--mui-palette-divider)',
          borderRadius: 2,
        }}
      >
        <Typography variant="h6" sx={{ mb: 1 }}>
          Welcome to Dashboard
        </Typography>
        <Typography sx={{ color: 'var(--mui-palette-text-secondary)' }}>
          This is the main dashboard page. Start building your application from here.
        </Typography>
      </Paper>
    </Box>
  );
}
