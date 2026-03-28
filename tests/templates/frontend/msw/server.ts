/**
 * MSW Server Setup
 *
 * Node.js ortamı için MSW server kurulumu.
 * vitest.setup.ts'te import edilir ve test lifecycle'ına bağlanır.
 *
 * @see https://mswjs.io/docs/integrations/node
 */

import { setupServer } from 'msw/node';
import { handlers } from './handlers';

/**
 * MSW server instance.
 *
 * Kullanım:
 * - vitest.setup.ts'te lifecycle yönetimi (listen, resetHandlers, close)
 * - Test dosyalarında per-test override: server.use(...)
 *
 * @example
 * ```typescript
 * import { server } from '../msw/server';
 * import { errorHandlers } from '../msw/handlers';
 *
 * it('shows error state when API fails', async () => {
 *   server.use(errorHandlers.products500);
 *   render(<ProductList />);
 *   expect(await screen.findByText(/error/i)).toBeInTheDocument();
 * });
 * ```
 */
export const server = setupServer(...handlers);
