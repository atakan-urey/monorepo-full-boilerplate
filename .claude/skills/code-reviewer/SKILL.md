---
name: code-reviewer
description: Boilerplate-focused code review. TypeScript strict mode, base class patterns, security whitelists, shared types policy, SOLID compliance. Use when reviewing pull requests, providing code feedback, identifying issues, or ensuring code quality standards. Even a quick "review this" should trigger this skill.
---

# Code Reviewer

Boilerplate monorepo'ya ozel kod inceleme rehberi. Her review bu kurallara gore yapilir.

## Review Akisi

```
1. Degisiklikleri oku (git diff veya dosya bazli)
2. Asagidaki checklist'i siraya gore uygula
3. Severity seviyesine gore raporla
4. Duzeltme onerileri sun
```

## Severity Seviyeleri

| Seviye   | Anlam                      | Aksiyon                            |
| -------- | -------------------------- | ---------------------------------- |
| CRITICAL | Security vulnerability     | PR bloklanmali, hemen duzeltilmeli |
| HIGH     | Data integrity / type risk | Merge oncesi duzeltilmeli          |
| MEDIUM   | Performance / maintenance  | Duzeltme onerilir                  |
| LOW      | Style / nitpick            | Opsiyonel                          |

---

## 1. Shared Types Policy (CRITICAL)

Tum TypeScript type tanimlari `@boilerplate/types` paketinde olmali. Local type tanimini FLAG'le.

```typescript
// REJECT — Local type definition
interface User {
  id: string;
  email: string;
}

// APPROVE — Import from shared types
import { User } from '@boilerplate/types';
```

**Kontrol:**

- [ ] Yeni interface/type tanimlanmis mi? `@boilerplate/types`'da mi?
- [ ] Type re-export varsa, kaynak `@boilerplate/types` mi?

---

## 2. Base Class Pattern (CRITICAL)

Backend service ve controller'lar base class extend etmeli.

```typescript
// REJECT — Standalone service
export class UserService {
  async findAll() {
    /* kendi CRUD'u */
  }
}

// APPROVE — NestJS Injectable service + base class inheritance
@Injectable()
export class UserService extends BaseService<User> {
  constructor(@InjectRepository(User) repository: Repository<User>) {
    super(repository, ['name', 'email']);
  }
}

// APPROVE — NestJS Controller + base class inheritance
@Controller('users')
export class UserController extends NestBaseController<User> {
  constructor(protected readonly service: UserService) {
    super();
  }
}
```

**Kontrol:**

- [ ] Service `@Injectable()` ve `BaseService<Entity>` extend ediyor mu?
- [ ] Controller `NestBaseController<Entity>` extend ediyor mu?
- [ ] NestJS module'de dogru register edilmis mi? (`@Module({ providers, controllers })`)

---

## 3. Security Whitelists (CRITICAL)

Controller'larda kullanici kontrollü parametreler icin whitelist zorunlu. Detaylar: `references/common_antipatterns.md`

```typescript
// REJECT — No whitelists
@Controller('products')
class ProductController extends NestBaseController<Product> {
  constructor(protected readonly service: ProductService) {
    super();
  }
}

// APPROVE — Whitelists defined
@Controller('products')
class ProductController extends NestBaseController<Product> {
  protected override allowedSortFields = ['createdAt', 'price', 'name'];
  protected override allowedSearchFields = ['name', 'description'];
  protected override allowedSelectFields = ['id', 'name', 'price', 'category'];
  constructor(protected readonly service: ProductService) {
    super();
  }
}
```

**Kontrol:**

- [ ] `allowedSortFields` tanimli mi?
- [ ] `allowedSearchFields` tanimli mi? (arama varsa)
- [ ] `allowedSelectFields` tanimli mi?
- [ ] MongoDB populate `public: true` flag'i var mi?
- [ ] Bulk islemlerde limit var mi? (max 100)
- [ ] "Kendi kaydi" endpoint'lerinde CASL/ownership kontrolu var mi?

---

## 4. TypeScript Strict Mode (HIGH)

`exactOptionalPropertyTypes: true` aktif. Su pattern'leri kontrol et:

### 4a. Optional Property Atama

```typescript
// REJECT
function updateUser(name?: string) {
  return { name: name }; // name undefined olabilir!
}

// APPROVE
function updateUser(name?: string) {
  return { ...(name !== undefined && { name }) };
}
```

### 4b. Index Signature Erisim

```typescript
// REJECT
const auth = req.headers.authorization;

// APPROVE
const auth = req.headers['authorization'];
```

### 4c. Optional Peer Dependency

```typescript
// REJECT
import { GraphQLSchema } from 'graphql';

// APPROVE
// @ts-expect-error - optional peer dependency
const { GraphQLSchema } = await import('graphql');
```

### 4d. Unused Variables

```typescript
// REJECT
const result = someFunction();

// APPROVE
const _result = someFunction();
void _result;
```

**Kontrol:**

- [ ] Optional property'ler conditional spreading ile mi ataniyor?
- [ ] Index signature erisimi bracket notation ile mi?
- [ ] Optional peer dependency'ler dynamic import ile mi?
- [ ] Unused variable'lar underscore + void ile mi?

---

## 5. Client Trust (CRITICAL)

Backend hicbir zaman client verilerine guvenmemeli.

**Kontrol:**

- [ ] userId, createdBy session/token'dan mi aliniyor?
- [ ] createdAt, updatedAt DB default mu?
- [ ] Fiyat, toplam, indirim backend'de mi hesaplaniyor?
- [ ] Status degisiklikleri state machine ile mi yonetiliyor?

---

## 6. Validation (HIGH)

Tum request body'ler Zod schema ile valide edilmeli (`@boilerplate/validation`).

**Kontrol:**

- [ ] Endpoint'te Zod validation var mi?
- [ ] Required field'lar `.min(1)` ile mi zorunlu?
- [ ] Max length tanimli mi?
- [ ] Schema `@boilerplate/validation`'dan mi import ediliyor?

---

## 7. Error Handling (HIGH)

**Kontrol:**

- [ ] Async handler'larda try-catch veya global error middleware var mi?
- [ ] Error response'da stack trace, DB detayi, dosya yolu yok mu?
- [ ] `requestId` dondruluyor mu?
- [ ] Log'larda hassas veri yok mu?

---

## 8. Code Quality (MEDIUM)

**Kontrol:**

- [ ] Dosya 400 satirdan kisa mi?
- [ ] Fonksiyon 50 satirdan kisa mi?
- [ ] `any` type kullanilmamis mi?
- [ ] N+1 query yok mu?
- [ ] Magic string yok mu? (constants/enum kullan)
- [ ] Duplicate kod yok mu?
- [ ] Named export kullaniliyor mu?

---

## 9. Multi-Node Uyumluluk (HIGH)

**Kontrol:**

- [ ] In-memory state yok mu? (Redis/DB kullan)
- [ ] Cron job'larda distributed lock var mi?
- [ ] WebSocket broadcast Redis pub/sub ile mi?
- [ ] Rate limiting Redis-backed mi?
- [ ] Session Redis/DB'de mi?

---

## 10. Test Coverage (MEDIUM)

**Kontrol:**

- [ ] Yeni fonksiyon/method icin test var mi?
- [ ] Happy path + error case + edge case test edilmis mi?
- [ ] Mock sadece DB, Redis, external API icin mi?
- [ ] Test assertion gercek davranisi mi kontrol ediyor? (mock davranisi degil)

---

## 11. Build Verification (MEDIUM)

**Kontrol:**

- [ ] `pnpm build` basarili mi?
- [ ] `pnpm typecheck` basarili mi?
- [ ] `pnpm lint` basarili mi?
- [ ] `pnpm test` basarili mi?

---

## Review Rapor Formati

```markdown
## Code Review: [PR/Dosya adi]

### CRITICAL

- [Dosya:satir] Aciklama ve duzeltme onerisi

### HIGH

- [Dosya:satir] Aciklama ve duzeltme onerisi

### MEDIUM

- [Dosya:satir] Aciklama ve duzeltme onerisi

### LOW

- [Dosya:satir] Aciklama ve duzeltme onerisi

### Ozet

- Toplam bulgu: X (C: X, H: X, M: X, L: X)
- Merge tavsiyesi: Approve / Request Changes / Needs Discussion
```

## Reference

Security antipattern'lerin detayli ornekleri: `references/common_antipatterns.md`
