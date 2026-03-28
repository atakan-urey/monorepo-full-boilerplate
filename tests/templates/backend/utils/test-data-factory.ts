/**
 * Test Data Factory
 *
 * Utilities for generating test data with sensible defaults.
 * Supports overrides for customization and database seeding.
 */

import { randomUUID } from 'crypto';

// ============ Base Types ============

export interface BaseEntity {
  id: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface User extends BaseEntity {
  email: string;
  name: string;
  role: 'admin' | 'user' | 'guest';
  isActive: boolean;
  metadata?: Record<string, unknown>;
}

// ============ Domain-Specific Types (Examples) ============

// Ride-hailing domain
export interface Rider extends BaseEntity {
  userId: string;
  phone: string;
  rating: number;
  totalRides: number;
}

export interface Driver extends BaseEntity {
  userId: string;
  phone: string;
  vehicleId: string;
  status: 'AVAILABLE' | 'BUSY' | 'OFFLINE';
  location: { lat: number; lng: number };
  rating: number;
  totalRides: number;
}

export interface Vehicle extends BaseEntity {
  plate: string;
  model: string;
  color: string;
  year: number;
  type: 'SEDAN' | 'SUV' | 'VAN';
}

export interface RideRequest extends BaseEntity {
  riderId: string;
  driverId?: string;
  pickup: { lat: number; lng: number; address?: string };
  dropoff: { lat: number; lng: number; address?: string };
  status: 'PENDING' | 'DRIVER_ASSIGNED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  fare?: number;
  startedAt?: Date;
  completedAt?: Date;
}

// E-commerce domain
export interface Product extends BaseEntity {
  name: string;
  description: string;
  price: number;
  stock: number;
  category: string;
  sku: string;
}

export interface Order extends BaseEntity {
  userId: string;
  items: OrderItem[];
  status: 'PENDING' | 'PAID' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';
  total: number;
  shippingAddress: Address;
}

export interface OrderItem {
  productId: string;
  quantity: number;
  price: number;
}

export interface Address {
  street: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
}

// ============ Factory Class ============

type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

/**
 * Factory for creating test data with sensible defaults
 *
 * @example
 * ```typescript
 * const factory = new TestDataFactory();
 *
 * // Create a user with defaults
 * const user = factory.createUser();
 *
 * // Create a user with overrides
 * const admin = factory.createUser({ role: 'admin', name: 'Admin User' });
 *
 * // Create multiple users
 * const users = factory.createUsers(5);
 *
 * // Domain-specific
 * const rider = factory.createRider();
 * const driver = factory.createDriver({ status: 'AVAILABLE' });
 * const ride = factory.createRideRequest({ riderId: rider.id, driverId: driver.id });
 * ```
 */
export class TestDataFactory {
  private counter = 0;

  private nextId(): string {
    return randomUUID();
  }

  private nextCounter(): number {
    return ++this.counter;
  }

  private baseEntity(): BaseEntity {
    return {
      id: this.nextId(),
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }

  // ============ User Factory ============

  createUser(overrides: DeepPartial<User> = {}): User {
    const counter = this.nextCounter();
    return {
      ...this.baseEntity(),
      email: `user${counter}@test.com`,
      name: `Test User ${counter}`,
      role: 'user',
      isActive: true,
      ...overrides,
    } as User;
  }

  createUsers(count: number, overrides: DeepPartial<User> = {}): User[] {
    return Array.from({ length: count }, () => this.createUser(overrides));
  }

  createAdminUser(overrides: DeepPartial<User> = {}): User {
    return this.createUser({ role: 'admin', ...overrides });
  }

  // ============ Ride-Hailing Domain ============

  createRider(overrides: DeepPartial<Rider> = {}): Rider {
    const counter = this.nextCounter();
    return {
      ...this.baseEntity(),
      userId: this.nextId(),
      phone: `+9055512345${counter.toString().padStart(2, '0')}`,
      rating: 4.5 + Math.random() * 0.5,
      totalRides: Math.floor(Math.random() * 100),
      ...overrides,
    } as Rider;
  }

  createRiders(count: number, overrides: DeepPartial<Rider> = {}): Rider[] {
    return Array.from({ length: count }, () => this.createRider(overrides));
  }

  createDriver(overrides: DeepPartial<Driver> = {}): Driver {
    const counter = this.nextCounter();
    // Istanbul coordinates with slight variation
    const baseLat = 41.0082;
    const baseLng = 28.9784;

    return {
      ...this.baseEntity(),
      userId: this.nextId(),
      phone: `+9053312345${counter.toString().padStart(2, '0')}`,
      vehicleId: this.nextId(),
      status: 'AVAILABLE',
      location: {
        lat: baseLat + (Math.random() - 0.5) * 0.1,
        lng: baseLng + (Math.random() - 0.5) * 0.1,
      },
      rating: 4.0 + Math.random() * 1.0,
      totalRides: Math.floor(Math.random() * 500),
      ...overrides,
    } as Driver;
  }

  createDrivers(count: number, overrides: DeepPartial<Driver> = {}): Driver[] {
    return Array.from({ length: count }, () => this.createDriver(overrides));
  }

  createVehicle(overrides: DeepPartial<Vehicle> = {}): Vehicle {
    const counter = this.nextCounter();
    const models = ['Toyota Corolla', 'Honda Civic', 'Ford Focus', 'VW Golf'];
    const colors = ['White', 'Black', 'Silver', 'Blue', 'Red'];
    const types: Vehicle['type'][] = ['SEDAN', 'SUV', 'VAN'];

    return {
      ...this.baseEntity(),
      plate: `34 ABC ${counter.toString().padStart(3, '0')}`,
      model: models[Math.floor(Math.random() * models.length)],
      color: colors[Math.floor(Math.random() * colors.length)],
      year: 2018 + Math.floor(Math.random() * 6),
      type: types[Math.floor(Math.random() * types.length)],
      ...overrides,
    } as Vehicle;
  }

  createRideRequest(overrides: DeepPartial<RideRequest> = {}): RideRequest {
    // Istanbul coordinates
    const pickupLat = 41.0082 + (Math.random() - 0.5) * 0.05;
    const pickupLng = 28.9784 + (Math.random() - 0.5) * 0.05;
    const dropoffLat = pickupLat + (Math.random() - 0.5) * 0.1;
    const dropoffLng = pickupLng + (Math.random() - 0.5) * 0.1;

    return {
      ...this.baseEntity(),
      riderId: this.nextId(),
      pickup: {
        lat: pickupLat,
        lng: pickupLng,
        address: 'Test Pickup Address',
      },
      dropoff: {
        lat: dropoffLat,
        lng: dropoffLng,
        address: 'Test Dropoff Address',
      },
      status: 'PENDING',
      ...overrides,
    } as RideRequest;
  }

  createCompletedRide(overrides: DeepPartial<RideRequest> = {}): RideRequest {
    const startedAt = new Date(Date.now() - 30 * 60 * 1000); // 30 mins ago
    const completedAt = new Date();

    return this.createRideRequest({
      status: 'COMPLETED',
      driverId: this.nextId(),
      fare: 50 + Math.random() * 100,
      startedAt,
      completedAt,
      ...overrides,
    });
  }

  // ============ E-Commerce Domain ============

  createProduct(overrides: DeepPartial<Product> = {}): Product {
    const counter = this.nextCounter();
    const categories = ['Electronics', 'Clothing', 'Books', 'Home', 'Sports'];

    return {
      ...this.baseEntity(),
      name: `Product ${counter}`,
      description: `Description for product ${counter}`,
      price: 10 + Math.random() * 990,
      stock: Math.floor(Math.random() * 100),
      category: categories[Math.floor(Math.random() * categories.length)],
      sku: `SKU-${counter.toString().padStart(6, '0')}`,
      ...overrides,
    } as Product;
  }

  createProducts(count: number, overrides: DeepPartial<Product> = {}): Product[] {
    return Array.from({ length: count }, () => this.createProduct(overrides));
  }

  createAddress(overrides: DeepPartial<Address> = {}): Address {
    const counter = this.nextCounter();
    return {
      street: `${counter} Test Street`,
      city: 'Istanbul',
      state: 'Istanbul',
      zipCode: `34${counter.toString().padStart(3, '0')}`,
      country: 'Turkey',
      ...overrides,
    };
  }

  createOrderItem(overrides: DeepPartial<OrderItem> = {}): OrderItem {
    return {
      productId: this.nextId(),
      quantity: 1 + Math.floor(Math.random() * 5),
      price: 10 + Math.random() * 100,
      ...overrides,
    };
  }

  createOrder(overrides: DeepPartial<Order> = {}): Order {
    const items = overrides.items || [this.createOrderItem(), this.createOrderItem()];
    const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

    return {
      ...this.baseEntity(),
      userId: this.nextId(),
      items,
      status: 'PENDING',
      total,
      shippingAddress: this.createAddress(),
      ...overrides,
    } as Order;
  }

  // ============ Utility Methods ============

  /**
   * Reset the counter
   */
  reset(): void {
    this.counter = 0;
  }

  /**
   * Generate a random email
   */
  randomEmail(): string {
    return `test-${randomUUID().slice(0, 8)}@example.com`;
  }

  /**
   * Generate a random phone number
   */
  randomPhone(countryCode = '+90'): string {
    const number = Math.floor(Math.random() * 9000000000 + 1000000000);
    return `${countryCode}${number}`;
  }

  /**
   * Generate a random string
   */
  randomString(length = 10): string {
    return Math.random()
      .toString(36)
      .substring(2, 2 + length);
  }

  /**
   * Generate a date in the past
   */
  pastDate(daysAgo = 30): Date {
    return new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);
  }

  /**
   * Generate a date in the future
   */
  futureDate(daysAhead = 30): Date {
    return new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);
  }

  /**
   * Generate coordinates near a point
   */
  nearbyCoordinates(lat: number, lng: number, radiusKm = 5): { lat: number; lng: number } {
    // Rough approximation: 1 degree ≈ 111 km
    const radiusDegrees = radiusKm / 111;
    return {
      lat: lat + (Math.random() - 0.5) * 2 * radiusDegrees,
      lng: lng + (Math.random() - 0.5) * 2 * radiusDegrees,
    };
  }
}

/**
 * Singleton instance for convenience
 */
export const factory = new TestDataFactory();

export default TestDataFactory;
