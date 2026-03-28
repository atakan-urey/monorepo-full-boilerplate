// MUI Imports
import type { Theme } from '@mui/material/styles';

const drawer = (skin: 'default' | 'bordered'): Theme['components'] => ({
  MuiDrawer: {
    defaultProps: {
      ...(skin === 'bordered' && {
        PaperProps: {
          elevation: 0,
        },
      }),
    },
    styleOverrides: {
      paper: {
        ...(skin !== 'bordered' && {
          boxShadow: 'var(--mui-customShadows-lg)',
        }),
      },
    },
  },
});

export default drawer;
