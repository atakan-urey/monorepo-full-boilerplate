/**
 * MSW (Mock Service Worker) Request Handlers
 *
 * Network seviyesinde API mocking. vi.fn() ile global.fetch mock'lamaktan
 * çok daha güçlü: gerçek HTTP routing, per-test override, request/response logging.
 *
 * Bu dosya bir TEMPLATE'tir. Projeye kopyalandığında endpoint'ler ve
 * response shape'leri projenin API'sine göre güncellenmelidir.
 *
 * @see https://mswjs.io/docs/getting-started
 */

import { http, HttpResponse } from 'msw';

// --- Mock Data ---

const mockProducts = [
  {
    id: '1',
    name: 'Product A',
    description: 'Description for product A',
    price: 29.99,
    status: 'active',
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
  },
  {
    id: '2',
    name: 'Product B',
    description: 'Description for product B',
    price: 49.99,
    status: 'active',
    createdAt: '2024-01-02T00:00:00.000Z',
    updatedAt: '2024-01-02T00:00:00.000Z',
  },
  {
    id: '3',
    name: 'Product C',
    description: 'Description for product C',
    price: 99.99,
    status: 'draft',
    createdAt: '2024-01-03T00:00:00.000Z',
    updatedAt: '2024-01-03T00:00:00.000Z',
  },
];

const mockUser = {
  id: 'user-1',
  email: 'test@example.com',
  name: 'Test User',
  role: 'user',
};

// --- API Base URL ---
const API_BASE = process.env['NEXT_PUBLIC_API_URL'] ?? 'http://localhost:3001/api';

// --- Handlers ---

export const handlers = [
  // ============ Products CRUD ============

  /**
   * GET /products -- Paginated product list
   */
  http.get(`${API_BASE}/products`, ({ request }) => {
    const url = new URL(request.url);
    const page = Number(url.searchParams.get('page') ?? '1');
    const limit = Number(url.searchParams.get('limit') ?? '10');
    const search = url.searchParams.get('search') ?? '';

    let filtered = [...mockProducts];
    if (search) {
      filtered = filtered.filter(
        (p) =>
          p.name.toLowerCase().includes(search.toLowerCase()) ||
          p.description.toLowerCase().includes(search.toLowerCase()),
      );
    }

    const start = (page - 1) * limit;
    const paginatedData = filtered.slice(start, start + limit);

    return HttpResponse.json({
      data: paginatedData,
      total: filtered.length,
      page,
      limit,
      totalPages: Math.ceil(filtered.length / limit),
    });
  }),

  /**
   * GET /products/:id -- Single product
   */
  http.get(`${API_BASE}/products/:id`, ({ params }) => {
    const product = mockProducts.find((p) => p.id === params['id']);
    if (!product) {
      return HttpResponse.json({ message: 'Product not found' }, { status: 404 });
    }
    return HttpResponse.json(product);
  }),

  /**
   * POST /products -- Create product
   */
  http.post(`${API_BASE}/products`, async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    const newProduct = {
      id: String(mockProducts.length + 1),
      name: body['name'] as string,
      description: (body['description'] as string) ?? '',
      price: body['price'] as number,
      status: 'draft',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    return HttpResponse.json(newProduct, { status: 201 });
  }),

  /**
   * PUT /products/:id -- Update product
   */
  http.put(`${API_BASE}/products/:id`, async ({ params, request }) => {
    const product = mockProducts.find((p) => p.id === params['id']);
    if (!product) {
      return HttpResponse.json({ message: 'Product not found' }, { status: 404 });
    }
    const body = (await request.json()) as Record<string, unknown>;
    const updated = { ...product, ...body, updatedAt: new Date().toISOString() };
    return HttpResponse.json(updated);
  }),

  /**
   * DELETE /products/:id -- Delete product
   */
  http.delete(`${API_BASE}/products/:id`, ({ params }) => {
    const product = mockProducts.find((p) => p.id === params['id']);
    if (!product) {
      return HttpResponse.json({ message: 'Product not found' }, { status: 404 });
    }
    return HttpResponse.json({ message: 'Deleted successfully' });
  }),

  // ============ Auth ============

  /**
   * POST /auth/login -- Login
   */
  http.post(`${API_BASE}/auth/login`, async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;

    if (body['email'] === 'test@example.com' && body['password'] === 'password123') {
      return HttpResponse.json({
        accessToken: 'mock-access-token',
        refreshToken: 'mock-refresh-token',
        user: mockUser,
      });
    }

    return HttpResponse.json({ message: 'Invalid credentials' }, { status: 401 });
  }),

  /**
   * GET /auth/me -- Current user
   */
  http.get(`${API_BASE}/auth/me`, ({ request }) => {
    const authHeader = request.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return HttpResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }
    return HttpResponse.json(mockUser);
  }),

  /**
   * POST /auth/refresh -- Refresh token
   */
  http.post(`${API_BASE}/auth/refresh`, async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    if (body['refreshToken'] === 'mock-refresh-token') {
      return HttpResponse.json({
        accessToken: 'new-mock-access-token',
        refreshToken: 'new-mock-refresh-token',
      });
    }
    return HttpResponse.json({ message: 'Invalid refresh token' }, { status: 401 });
  }),
];

/**
 * Per-test override helper'ları.
 *
 * @example
 * ```typescript
 * import { server } from './server';
 * import { errorHandlers } from './handlers';
 *
 * it('should show error state', async () => {
 *   server.use(errorHandlers.products500);
 *   // ... test error UI
 * });
 * ```
 */
export const errorHandlers = {
  /** Products endpoint returns 500 */
  products500: http.get(`${API_BASE}/products`, () => {
    return HttpResponse.json({ message: 'Internal Server Error' }, { status: 500 });
  }),

  /** Products endpoint returns empty list */
  productsEmpty: http.get(`${API_BASE}/products`, () => {
    return HttpResponse.json({
      data: [],
      total: 0,
      page: 1,
      limit: 10,
      totalPages: 0,
    });
  }),

  /** Auth endpoint returns 401 */
  authUnauthorized: http.get(`${API_BASE}/auth/me`, () => {
    return HttpResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }),

  /** Network error simulation */
  networkError: http.get(`${API_BASE}/products`, () => {
    return HttpResponse.error();
  }),
};
