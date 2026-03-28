import { Repository, UpdateResult } from 'typeorm';
import { ProductService } from '../modules/product/product.service';
import { Product } from '../models/product.entity';

/**
 * Product Service Unit Tests
 *
 * Tests CRUD operations using a mocked TypeORM repository.
 * Demonstrates the testing pattern for any BaseService subclass.
 */

// Mock product factory
function createMockProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: 'test-uuid-1',
    name: 'Test Product',
    description: 'A test product description',
    price: 29.99,
    stock: 100,
    status: 'draft',
    createdAt: new Date('2026-01-01'),
    updatedAt: new Date('2026-01-01'),
    deletedAt: null,
    ...overrides,
  } as Product;
}

// Create a type-safe mock repository
function createMockRepository(): jest.Mocked<Repository<Product>> {
  return {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    count: jest.fn(),
    merge: jest.fn(),
    softDelete: jest.fn(),
    delete: jest.fn(),
    restore: jest.fn(),
    createQueryBuilder: jest.fn(),
  } as unknown as jest.Mocked<Repository<Product>>;
}

describe('ProductService', () => {
  let service: ProductService;
  let mockRepo: jest.Mocked<Repository<Product>>;

  beforeEach(() => {
    mockRepo = createMockRepository();
    service = new ProductService(mockRepo);
  });

  // ===========================================
  // create()
  // ===========================================

  describe('create', () => {
    it('should create and save a product', async () => {
      const input = { name: 'New Product', price: 19.99, stock: 50 };
      const created = createMockProduct({ ...input, id: 'new-uuid' });

      mockRepo.create.mockReturnValue(created);
      mockRepo.save.mockResolvedValue(created);

      const result = await service.create(input);

      expect(mockRepo.create).toHaveBeenCalledWith(input);
      expect(mockRepo.save).toHaveBeenCalledWith(created);
      expect(result).toEqual(created);
      expect(result.name).toBe('New Product');
    });

    it('should propagate repository errors', async () => {
      mockRepo.create.mockReturnValue({} as Product);
      mockRepo.save.mockRejectedValue(new Error('DB connection lost'));

      await expect(service.create({ name: 'Fail' })).rejects.toThrow('DB connection lost');
    });
  });

  // ===========================================
  // findAll()
  // ===========================================

  describe('findAll', () => {
    it('should return all products', async () => {
      const products = [
        createMockProduct({ id: '1', name: 'Product A' }),
        createMockProduct({ id: '2', name: 'Product B' }),
      ];
      mockRepo.find.mockResolvedValue(products);

      const result = await service.findAll();

      expect(mockRepo.find).toHaveBeenCalledWith(undefined);
      expect(result).toHaveLength(2);
      expect(result[0].name).toBe('Product A');
    });

    it('should pass filter options to repository', async () => {
      mockRepo.find.mockResolvedValue([]);
      const options = { where: { status: 'active' } };

      await service.findAll(options as any);

      expect(mockRepo.find).toHaveBeenCalledWith(options);
    });
  });

  // ===========================================
  // findById()
  // ===========================================

  describe('findById', () => {
    it('should return a product by ID', async () => {
      const product = createMockProduct();
      mockRepo.findOne.mockResolvedValue(product);

      const result = await service.findById('test-uuid-1');

      expect(mockRepo.findOne).toHaveBeenCalledWith({
        where: { id: 'test-uuid-1' },
      });
      expect(result).toEqual(product);
    });

    it('should return null when product not found', async () => {
      mockRepo.findOne.mockResolvedValue(null);

      const result = await service.findById('nonexistent');

      expect(result).toBeNull();
    });

    it('should include relations when specified', async () => {
      mockRepo.findOne.mockResolvedValue(createMockProduct());

      await service.findById('test-uuid-1', ['category']);

      expect(mockRepo.findOne).toHaveBeenCalledWith({
        where: { id: 'test-uuid-1' },
        relations: ['category'],
      });
    });
  });

  // ===========================================
  // updateById()
  // ===========================================

  describe('updateById', () => {
    it('should update an existing product', async () => {
      const existing = createMockProduct();
      const updated = createMockProduct({ name: 'Updated Name', price: 39.99 });

      mockRepo.findOne.mockResolvedValue(existing);
      mockRepo.merge.mockImplementation((entity, data) => Object.assign(entity, data));
      mockRepo.save.mockResolvedValue(updated);

      const result = await service.updateById('test-uuid-1', {
        name: 'Updated Name',
        price: 39.99,
      });

      expect(mockRepo.findOne).toHaveBeenCalled();
      expect(mockRepo.merge).toHaveBeenCalled();
      expect(mockRepo.save).toHaveBeenCalled();
      expect(result).toEqual(updated);
    });

    it('should return null when product not found', async () => {
      mockRepo.findOne.mockResolvedValue(null);

      const result = await service.updateById('nonexistent', { name: 'X' });

      expect(result).toBeNull();
      expect(mockRepo.save).not.toHaveBeenCalled();
    });
  });

  // ===========================================
  // softDelete()
  // ===========================================

  describe('softDelete', () => {
    it('should soft delete a product and return true', async () => {
      mockRepo.softDelete.mockResolvedValue({ affected: 1 } as UpdateResult);

      const result = await service.softDelete('test-uuid-1');

      expect(mockRepo.softDelete).toHaveBeenCalledWith('test-uuid-1');
      expect(result).toBe(true);
    });

    it('should return false when product not found', async () => {
      mockRepo.softDelete.mockResolvedValue({ affected: 0 } as UpdateResult);

      const result = await service.softDelete('nonexistent');

      expect(result).toBe(false);
    });
  });

  // ===========================================
  // count()
  // ===========================================

  describe('count', () => {
    it('should count all products', async () => {
      mockRepo.count.mockResolvedValue(42);

      const result = await service.count();

      expect(mockRepo.count).toHaveBeenCalledWith({});
      expect(result).toBe(42);
    });

    it('should count with filter', async () => {
      mockRepo.count.mockResolvedValue(5);

      const result = await service.count({ status: 'active' } as any);

      expect(mockRepo.count).toHaveBeenCalledWith({ where: { status: 'active' } });
      expect(result).toBe(5);
    });
  });

  // ===========================================
  // exists()
  // ===========================================

  describe('exists', () => {
    it('should return true when product exists', async () => {
      mockRepo.count.mockResolvedValue(1);

      const result = await service.exists({ id: 'test-uuid-1' } as any);

      expect(result).toBe(true);
    });

    it('should return false when product does not exist', async () => {
      mockRepo.count.mockResolvedValue(0);

      const result = await service.exists({ id: 'nonexistent' } as any);

      expect(result).toBe(false);
    });
  });
});
