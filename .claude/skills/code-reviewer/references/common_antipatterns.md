# Common Antipatterns

## Overview

Bu doküman, kod incelemelerinde dikkat edilmesi gereken yaygın antipattern'leri ve güvenlik açıklarını içerir.

---

## Security Antipatterns

### AP-SEC-1: Query Parameter Injection (CRITICAL)

**Sorun:** API query parametrelerinin doğrudan DB sorgularında kullanılması.

**Kötü Örnek:**

```typescript
// ❌ UNSAFE - Kullanıcı istediği relation'ı çekebilir
app.get('/users/:id', async (req, res) => {
  const populate = req.query.populate?.split(',');
  const user = await userService.findById(id, populate);
  // adminNotes, payments gibi hassas veriler expose olabilir!
});

// ❌ UNSAFE - Kullanıcı istediği alana göre sıralayabilir
const { sortBy } = req.query; // "passwordHash" olabilir!
await User.find().sort({ [sortBy]: -1 });

// ❌ UNSAFE - Kullanıcı istediği alanda arama yapabilir
const { searchField } = req.query;
await User.find({ [searchField]: { $regex: search } }); // NoSQL injection!
```

**Doğru Yaklaşım:**

```typescript
// ✅ SAFE - Whitelist ile filtreleme
class UserController extends BaseMongoController<UserDocument> {
  protected allowedSortFields = ['createdAt', 'name', 'email'];
  protected allowedSearchFields = ['name', 'email'];
  protected allowedSelectFields = ['id', 'name', 'email', 'avatar'];
}

// ✅ SAFE - Service'te public flag kullanımı
class UserService extends BaseMongoService<UserDocument> {
  constructor() {
    super(UserModel, {
      populateFields: {
        profile: { path: 'profile', public: true }, // API erişebilir
        payments: { path: 'payments' }, // Sadece internal
      },
    });
  }
}

// ✅ SAFE - Public-safe metodlar
const user = await userService.findByIdPublic(id, populate);
```

**Review Checklist:**

- [ ] `sortBy` parametresi whitelist'e karşı valide ediliyor mu?
- [ ] `populate`/`relations` parametreleri `public: true` filtresi ile mi kullanılıyor?
- [ ] `fields`/`select` parametreleri whitelist'e karşı kontrol ediliyor mu?
- [ ] Bulk işlemlerde limit var mı? (max 100)

---

### AP-SEC-2: Missing Document-Level Access Control

**Sorun:** Kullanıcının yetkisi olmayan kayıtlara erişebilmesi.

**Kötü Örnek:**

```typescript
// ❌ UNSAFE - Herhangi bir siparişi görüntüleyebilir
app.get('/orders/:id', async (req, res) => {
  const order = await orderService.findById(req.params.id);
  res.json(order); // Başka kullanıcının siparişini görebilir!
});

// ❌ UNSAFE - Herhangi bir makaleyi silebilir
app.delete('/articles/:id', async (req, res) => {
  await articleService.deleteById(req.params.id);
  // Başka kullanıcının makalesini silebilir!
});
```

**Doğru Yaklaşım:**

```typescript
// ✅ SAFE - CASL ability kontrolü
app.get('/orders/:id', async (req, res) => {
  const order = await orderService.findByIdWithAbility(req.ability, req.params.id, 'read');
  if (!order) {
    return res.status(404).json({ message: 'Not found or access denied' });
  }
  res.json(order);
});

// ✅ SAFE - Update/delete öncesi yetki kontrolü
app.delete('/articles/:id', async (req, res) => {
  try {
    await articleService.deleteByIdWithAbility(req.ability, req.params.id, 'delete');
  } catch (error) {
    if (error instanceof AccessDeniedError) {
      return res.status(403).json({ message: error.message });
    }
  }
});
```

**Review Checklist:**

- [ ] "Kendi kaydı" gerektiren endpoint'lerde ownership kontrolü var mı?
- [ ] Multi-tenant sistemlerde organizasyon filtresi var mı?
- [ ] CASL ability tanımlarında condition'lar doğru mu?

---

### AP-SEC-3: Client-Side Data Trust

**Sorun:** Client'tan gelen kritik verilere güvenilmesi.

**Kötü Örnek:**

```typescript
// ❌ UNSAFE - Client'tan gelen fiyata güvenme
app.post('/orders', async (req, res) => {
  const order = await orderService.create({
    items: req.body.items,
    totalPrice: req.body.totalPrice, // Client manipüle edebilir!
    userId: req.body.userId, // Başka kullanıcı adına sipariş!
  });
});

// ❌ UNSAFE - Client'tan gelen timestamp
await articleService.create({
  ...req.body,
  createdAt: req.body.createdAt, // Geçmişe tarihli içerik!
});
```

**Doğru Yaklaşım:**

```typescript
// ✅ SAFE - Backend-authoritative değerler
app.post('/orders', async (req, res) => {
  const items = await cartService.getCartItems(req.user.id);
  const totalPrice = calculateTotal(items); // Backend hesaplar

  const order = await orderService.create({
    items,
    totalPrice, // Backend hesapladı
    userId: req.user.id, // Session'dan alındı
    // createdAt: otomatik (DB default)
  });
});
```

**Backend-Authoritative Olması Gereken Alanlar:**

- `userId`, `createdBy`, `updatedBy` - Session'dan al
- `createdAt`, `updatedAt` - DB default kullan
- `totalPrice`, `discount`, `tax` - Backend hesapla
- `status`, `paymentStatus` - State machine ile yönet
- `orderNumber`, `invoiceNumber` - Backend generate et

---

### AP-SEC-4: Regex Injection in Search

**Sorun:** Kullanıcı input'unun escape edilmeden regex'te kullanılması.

**Kötü Örnek:**

```typescript
// ❌ UNSAFE - ReDoS attack riski
const search = req.query.search; // "^(a+)+$" gibi bir değer
await User.find({ name: { $regex: search } }); // CPU block!
```

**Doğru Yaklaşım:**

```typescript
// ✅ SAFE - Regex escape
const escapeRegex = (str: string): string => {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

const search = escapeRegex(req.query.search);
await User.find({ name: { $regex: search, $options: 'i' } });
```

---

## Code Quality Antipatterns

### AP-CQ-1: N+1 Query Problem

**Sorun:** Loop içinde DB sorgusu yapılması.

**Kötü Örnek:**

```typescript
// ❌ N+1 - Her kullanıcı için ayrı sorgu
const users = await User.find();
for (const user of users) {
  user.orders = await Order.find({ userId: user.id }); // 100 user = 101 sorgu!
}
```

**Doğru Yaklaşım:**

```typescript
// ✅ Populate kullan
const users = await User.find().populate('orders');

// ✅ Veya tek sorguda al
const users = await User.find();
const userIds = users.map((u) => u.id);
const orders = await Order.find({ userId: { $in: userIds } });
// Map orders to users in memory
```

---

### AP-CQ-2: Missing Error Boundaries

**Sorun:** Async hataların yakalanmaması.

**Kötü Örnek:**

```typescript
// ❌ Unhandled promise rejection
app.get('/users', async (req, res) => {
  const users = await userService.findAll(); // Hata olursa crash!
  res.json(users);
});
```

**Doğru Yaklaşım:**

```typescript
// ✅ Try-catch ile error handling
app.get('/users', async (req, res) => {
  try {
    const users = await userService.findAll();
    res.json(users);
  } catch (error) {
    logger.error('Failed to fetch users', { error });
    res.status(500).json({ message: 'Internal server error' });
  }
});

// ✅ Veya global error handler middleware
app.use((error, req, res, next) => {
  logger.error(error);
  res.status(error.statusCode || 500).json({
    message: error.message || 'Internal server error',
  });
});
```

---

### AP-CQ-3: Hardcoded Limits

**Sorun:** Bulk işlemlerde limit olmaması.

**Kötü Örnek:**

```typescript
// ❌ Sınırsız ID listesi - DoS riski
app.post('/bulk-delete', async (req, res) => {
  await service.deleteMany({ _id: { $in: req.body.ids } }); // 1M ID?
});
```

**Doğru Yaklaşım:**

```typescript
// ✅ Limit uygula
app.post('/bulk-delete', async (req, res) => {
  const ids = req.body.ids.slice(0, 100); // Max 100
  await service.deleteMany({ _id: { $in: ids } });
});
```

---

## TypeScript Antipatterns

### AP-TS-1: Using `any` Type

**Sorun:** Type safety'nin kaybedilmesi.

**Kötü Örnek:**

```typescript
// ❌ any kullanımı
function processData(data: any) {
  return data.value.nested.property; // Runtime error riski!
}
```

**Doğru Yaklaşım:**

```typescript
// ✅ Proper typing
interface DataType {
  value: {
    nested: {
      property: string;
    };
  };
}

function processData(data: DataType): string {
  return data.value.nested.property;
}

// ✅ Veya unknown + type guard
function processData(data: unknown): string {
  if (isValidData(data)) {
    return data.value.nested.property;
  }
  throw new Error('Invalid data');
}
```

---

## Review Severity Levels

| Level       | Kategori                    | Aksiyon                            |
| ----------- | --------------------------- | ---------------------------------- |
| 🔴 CRITICAL | Security vulnerability      | PR bloklanmalı, hemen düzeltilmeli |
| 🟠 HIGH     | Data integrity riski        | Merge öncesi düzeltilmeli          |
| 🟡 MEDIUM   | Performance/maintainability | Düzeltme önerilir                  |
| 🟢 LOW      | Code style/nitpick          | Opsiyonel düzeltme                 |

---

## Quick Checklist for Reviewers

### Security

- [ ] Query parametreleri whitelist'e karşı valide ediliyor mu?
- [ ] Document-level access control var mı?
- [ ] Client-side data trust yok mu?
- [ ] Input'lar sanitize ediliyor mu?

### Performance

- [ ] N+1 query yok mu?
- [ ] Bulk işlemlerde limit var mı?
- [ ] Gereksiz populate/relation yok mu?

### Error Handling

- [ ] Async hatalar yakalanıyor mu?
- [ ] Error response'lar tutarlı mı?
- [ ] Sensitive data log'lanmıyor mu?

### TypeScript

- [ ] `any` kullanılmıyor mu?
- [ ] Proper type definitions var mı?
- [ ] Null/undefined handle ediliyor mu?
