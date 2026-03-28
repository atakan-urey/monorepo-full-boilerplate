/**
 * SSR / Server Component Testing Template
 *
 * Next.js 15+ App Router server component'leri için test pattern'leri.
 * Testing Library henüz async RSC'yi doğrudan desteklemediğinden,
 * data-fetching layer'ı izole olarak test edilir.
 *
 * Bu dosya bir TEMPLATE'tir. Projeye kopyalandığında
 * import'lar projenin server action/component'lerine göre güncellenmelidir.
 *
 * @see https://nextjs.org/docs/app/building-your-application/testing
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';

// --- Example Data Fetching Functions (replace with your own) ---

/**
 * Simulated server-side data fetching function.
 * In a real project, this would be in a server component or server action.
 */
async function fetchProducts(options?: { page?: number; limit?: number }) {
  const page = options?.page ?? 1;
  const limit = options?.limit ?? 10;

  const response = await fetch(`${process.env['API_URL']}/products?page=${page}&limit=${limit}`);

  if (!response.ok) {
    throw new Error(`Failed to fetch products: ${response.status}`);
  }

  return response.json() as Promise<{
    data: Array<{ id: string; name: string; price: number }>;
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }>;
}

async function fetchProductById(id: string) {
  const response = await fetch(`${process.env['API_URL']}/products/${id}`);

  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {
    throw new Error(`Failed to fetch product: ${response.status}`);
  }

  return response.json() as Promise<{
    id: string;
    name: string;
    description: string;
    price: number;
  }>;
}

// --- Tests ---

describe('Server Component Data Fetching Tests', () => {
  beforeEach(() => {
    vi.stubEnv('API_URL', 'http://localhost:3001/api');
  });

  describe('fetchProducts', () => {
    it('should return paginated product data', async () => {
      const mockResponse = {
        data: [
          { id: '1', name: 'Product A', price: 29.99 },
          { id: '2', name: 'Product B', price: 49.99 },
        ],
        total: 2,
        page: 1,
        limit: 10,
        totalPages: 1,
      };

      vi.spyOn(global, 'fetch').mockResolvedValueOnce(
        new Response(JSON.stringify(mockResponse), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );

      const result = await fetchProducts();

      expect(result.data).toHaveLength(2);
      expect(result.total).toBe(2);
      expect(result.page).toBe(1);
      expect(result.data[0]).toHaveProperty('id');
      expect(result.data[0]).toHaveProperty('name');
      expect(result.data[0]).toHaveProperty('price');
    });

    it('should pass pagination params to API', async () => {
      const fetchSpy = vi.spyOn(global, 'fetch').mockResolvedValueOnce(
        new Response(JSON.stringify({ data: [], total: 0, page: 3, limit: 5, totalPages: 0 }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );

      await fetchProducts({ page: 3, limit: 5 });

      expect(fetchSpy).toHaveBeenCalledWith(expect.stringContaining('page=3&limit=5'));
    });

    it('should throw on API error', async () => {
      vi.spyOn(global, 'fetch').mockResolvedValueOnce(
        new Response('Internal Server Error', { status: 500 }),
      );

      await expect(fetchProducts()).rejects.toThrow('Failed to fetch products: 500');
    });

    it('should validate response shape matches expected interface', async () => {
      const mockResponse = {
        data: [{ id: '1', name: 'Test', price: 10 }],
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      };

      vi.spyOn(global, 'fetch').mockResolvedValueOnce(
        new Response(JSON.stringify(mockResponse), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );

      const result = await fetchProducts();

      // Verify the shape matches what components expect
      expect(result).toEqual(
        expect.objectContaining({
          data: expect.arrayContaining([
            expect.objectContaining({
              id: expect.any(String),
              name: expect.any(String),
              price: expect.any(Number),
            }),
          ]),
          total: expect.any(Number),
          page: expect.any(Number),
          limit: expect.any(Number),
          totalPages: expect.any(Number),
        }),
      );
    });
  });

  describe('fetchProductById', () => {
    it('should return product for valid ID', async () => {
      const mockProduct = {
        id: '1',
        name: 'Test Product',
        description: 'A test product',
        price: 29.99,
      };

      vi.spyOn(global, 'fetch').mockResolvedValueOnce(
        new Response(JSON.stringify(mockProduct), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );

      const result = await fetchProductById('1');

      expect(result).toEqual(mockProduct);
    });

    it('should return null for non-existent product (404)', async () => {
      vi.spyOn(global, 'fetch').mockResolvedValueOnce(new Response('Not Found', { status: 404 }));

      const result = await fetchProductById('nonexistent');

      expect(result).toBeNull();
    });

    it('should throw on server error', async () => {
      vi.spyOn(global, 'fetch').mockResolvedValueOnce(
        new Response('Internal Server Error', { status: 500 }),
      );

      await expect(fetchProductById('1')).rejects.toThrow('Failed to fetch product: 500');
    });
  });

  describe('Server Action Patterns (Template)', () => {
    /**
     * TEMPLATE: Server action'ları test edin.
     *
     * ```typescript
     * // app/actions/product.ts
     * 'use server'
     * export async function createProduct(formData: FormData) {
     *   const name = formData.get('name') as string;
     *   const price = Number(formData.get('price'));
     *   // ... validation and DB call
     * }
     *
     * // Test:
     * it('should create product from form data', async () => {
     *   const formData = new FormData();
     *   formData.set('name', 'New Product');
     *   formData.set('price', '29.99');
     *
     *   const result = await createProduct(formData);
     *   expect(result).toHaveProperty('id');
     * });
     * ```
     */

    it('placeholder -- replace with actual server action tests', () => {
      expect(true).toBe(true);
    });
  });
});
