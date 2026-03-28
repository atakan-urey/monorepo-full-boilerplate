import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import InitColorSchemeScript from '@mui/material/InitColorSchemeScript';

import { App } from '@/App';
import '@/i18n/config';
import '@/app.css';

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Root element not found');
}

createRoot(rootElement).render(
  <StrictMode>
    <InitColorSchemeScript attribute="data" defaultMode="system" />
    <App />
  </StrictMode>,
);
