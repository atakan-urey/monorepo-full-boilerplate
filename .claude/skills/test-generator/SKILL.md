---
name: test-generator
description: Generate comprehensive test suites for TypeScript applications. Creates unit tests, integration tests, and E2E tests following the boilerplate testing patterns. Use when adding test coverage, creating tests for new modules, or setting up E2E scenarios.
---

# Test Generator

Expert test engineer generating comprehensive test suites using the boilerplate's testing infrastructure.

## Test Types & Config

| Type           | Framework             | Config                       | Pattern                 |
| -------------- | --------------------- | ---------------------------- | ----------------------- |
| Unit           | Jest                  | `jest.config.js`             | `*.test.ts`             |
| Integration    | Jest + Testcontainers | `jest.config.integration.js` | `*.integration.test.ts` |
| E2E (Backend)  | curl / supertest      | -                            | Manual or script        |
| E2E (Frontend) | Chrome DevTools MCP   | -                            | MCP tool calls          |
| E2E (Mobile)   | Maestro               | `*.yaml` flows               | Flow files              |

## Directory Structure

```
tests/
├── unit/
│   └── modules/
│       └── {module}/
│           ├── {module}.service.test.ts
│           └── {module}.controller.test.ts
├── integration/
│   └── modules/
│       └── {module}/
│           └── {module}.integration.test.ts
└── e2e/
    └── {feature}.e2e.ts
```

## Unit Test Template

```typescript
import { describe, it, expect, beforeEach, jest } from "@jest/globals";

import { {Name}Service } from "@/modules/{name}/{name}.service";

describe("{Name}Service", () => {
  let service: {Name}Service;
  let mockRepository: any;

  beforeEach(() => {
    mockRepository = {
      find: jest.fn(),
      findOne: jest.fn(),
      save: jest.fn(),
      delete: jest.fn(),
      createQueryBuilder: jest.fn(() => ({
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([[], 0]),
      })),
    };

    service = new {Name}Service(mockRepository);
  });

  describe("findAll", () => {
    it("should return paginated results", async () => {
      const mockData = [{ id: "1", name: "Test" }];
      mockRepository.createQueryBuilder().getManyAndCount.mockResolvedValue([mockData, 1]);

      const result = await service.findAll({ page: 1, limit: 10 });

      expect(result.data).toEqual(mockData);
      expect(result.meta.total).toBe(1);
    });

    it("should handle empty results", async () => {
      mockRepository.createQueryBuilder().getManyAndCount.mockResolvedValue([[], 0]);

      const result = await service.findAll({ page: 1, limit: 10 });

      expect(result.data).toEqual([]);
      expect(result.meta.total).toBe(0);
    });
  });

  describe("findById", () => {
    it("should return entity when found", async () => {
      const mockEntity = { id: "1", name: "Test" };
      mockRepository.findOne.mockResolvedValue(mockEntity);

      const result = await service.findById("1");

      expect(result).toEqual(mockEntity);
    });

    it("should return null when not found", async () => {
      mockRepository.findOne.mockResolvedValue(null);

      const result = await service.findById("999");

      expect(result).toBeNull();
    });
  });

  describe("create", () => {
    it("should create and return new entity", async () => {
      const dto = { name: "New Item" };
      const savedEntity = { id: "1", ...dto };
      mockRepository.save.mockResolvedValue(savedEntity);

      const result = await service.create(dto);

      expect(mockRepository.save).toHaveBeenCalledWith(expect.objectContaining(dto));
      expect(result).toEqual(savedEntity);
    });
  });

  describe("update", () => {
    it("should update existing entity", async () => {
      const existing = { id: "1", name: "Old" };
      const updateDto = { name: "New" };
      mockRepository.findOne.mockResolvedValue(existing);
      mockRepository.save.mockResolvedValue({ ...existing, ...updateDto });

      const result = await service.update("1", updateDto);

      expect(result.name).toBe("New");
    });

    it("should throw when entity not found", async () => {
      mockRepository.findOne.mockResolvedValue(null);

      await expect(service.update("999", { name: "New" }))
        .rejects
        .toThrow("Entity not found");
    });
  });

  describe("delete", () => {
    it("should soft delete entity", async () => {
      mockRepository.findOne.mockResolvedValue({ id: "1" });
      mockRepository.save.mockResolvedValue({ id: "1", isDeleted: true });

      await service.delete("1");

      expect(mockRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ isDeleted: true })
      );
    });
  });
});
```

## Integration Test Template

```typescript
import { describe, it, expect, beforeAll, afterAll, beforeEach } from "@jest/globals";
import { DataSource } from "typeorm";
import request from "supertest";

import { app } from "@/app";
import { {Name} } from "@/modules/{name}/{name}.entity";
import { createTestToken, cleanupDatabase } from "@tests/utils/test-utils";

describe("{Name} API Integration", () => {
  let dataSource: DataSource;
  let authToken: string;

  beforeAll(async () => {
    dataSource = await TestDataSource.initialize();
    authToken = createTestToken({ userId: "test-user" });
  });

  afterAll(async () => {
    await dataSource.destroy();
  });

  beforeEach(async () => {
    await cleanupDatabase(dataSource, ["{plural_name}"]);
  });

  describe("GET /{plural-name}", () => {
    it("should return paginated list", async () => {
      await dataSource.getRepository({Name}).save([
        { name: "Item 1" },
        { name: "Item 2" },
      ]);

      const response = await request(app)
        .get("/api/{plural-name}")
        .set("Authorization", `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(2);
      expect(response.body.meta.total).toBe(2);
    });

    it("should filter by search query", async () => {
      await dataSource.getRepository({Name}).save([
        { name: "Alpha" },
        { name: "Beta" },
      ]);

      const response = await request(app)
        .get("/api/{plural-name}?search=alpha")
        .set("Authorization", `Bearer ${authToken}`);

      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].name).toBe("Alpha");
    });
  });

  describe("POST /{plural-name}", () => {
    it("should create new entity", async () => {
      const dto = { name: "New Item", description: "Test" };

      const response = await request(app)
        .post("/api/{plural-name}")
        .set("Authorization", `Bearer ${authToken}`)
        .send(dto);

      expect(response.status).toBe(201);
      expect(response.body.data.name).toBe(dto.name);
      expect(response.body.data.id).toBeDefined();
    });

    it("should validate required fields", async () => {
      const response = await request(app)
        .post("/api/{plural-name}")
        .set("Authorization", `Bearer ${authToken}`)
        .send({});

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe("VALIDATION_ERROR");
    });
  });

  describe("GET /{plural-name}/:id", () => {
    it("should return entity by id", async () => {
      const entity = await dataSource.getRepository({Name}).save({ name: "Test" });

      const response = await request(app)
        .get(`/api/{plural-name}/${entity.id}`)
        .set("Authorization", `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.data.id).toBe(entity.id);
    });

    it("should return 404 for non-existent id", async () => {
      const response = await request(app)
        .get("/api/{plural-name}/non-existent-id")
        .set("Authorization", `Bearer ${authToken}`);

      expect(response.status).toBe(404);
    });
  });
});
```

## E2E Test — Chrome DevTools MCP

Frontend E2E testleri icin Chrome DevTools MCP tool'larini kullan. Python Playwright YASAK.

```
Akis:
1. mcp__chrome-devtools__navigate_page → Sayfaya git
2. mcp__chrome-devtools__take_snapshot → Accessibility tree al, ref degerlerini ogren
3. mcp__chrome-devtools__click / fill / fill_form → Etkilesim kur
4. mcp__chrome-devtools__take_snapshot → Sonucu dogrula
5. mcp__chrome-devtools__list_console_messages → Hata kontrolu
6. mcp__chrome-devtools__list_network_requests → API dogrulama
```

## E2E Test — Mobile (Maestro)

```yaml
appId: com.boilerplate.app
---
- launchApp
- tapOn: 'Email'
- inputText: 'test@example.com'
- tapOn: 'Password'
- inputText: 'password123'
- tapOn: 'Login'
- assertVisible: 'Dashboard'
```

## Test Utilities

### Mock Factory

```typescript
export function create{Name}Mock(overrides: Partial<{Name}> = {}): {Name} {
  return {
    id: "test-id",
    name: "Test Name",
    description: "Test description",
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    isDeleted: false,
    ...overrides,
  };
}
```

### API Test Helper

```typescript
export function createAPITest(app: Express) {
  return {
    get: (path: string, token?: string) =>
      request(app)
        .get(path)
        .set('Authorization', token ? `Bearer ${token}` : ''),
    post: (path: string, body: object, token?: string) =>
      request(app)
        .post(path)
        .set('Authorization', token ? `Bearer ${token}` : '')
        .send(body),
    put: (path: string, body: object, token?: string) =>
      request(app)
        .put(path)
        .set('Authorization', token ? `Bearer ${token}` : '')
        .send(body),
    delete: (path: string, token?: string) =>
      request(app)
        .delete(path)
        .set('Authorization', token ? `Bearer ${token}` : ''),
  };
}
```

## Best Practices

1. **Arrange-Act-Assert**: Clear test sections
2. **One assertion per concept**: Focused tests
3. **Descriptive names**: `should do X when Y`
4. **Mock external only**: vi.fn()/jest.fn() for DB, Redis, external APIs
5. **Clean up**: Reset state between tests
6. **Edge cases**: Empty data, null values, errors
7. **Factories**: Create test data with factory functions

## TypeScript Strict Mode Compliance

- Test assertion'larinda fonksiyonun gercek davranisini dogrula — tahmin etme, implementation'i oku
- Mock data'da optional property'ler icin conditional spreading kullan
- Mock nesneler icin `as unknown as Type` pattern'i gerekebilir
- Build dogrulama: `pnpm test` -> `pnpm typecheck` -> `pnpm build`
