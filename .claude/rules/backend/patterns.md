---
paths:
  - 'packages/backend/**'
  - 'packages/shared/backend/**'
---

# Backend Development

Base Classes (packages/shared/backend/src/): base.entity.ts (TypeORM), base.service.ts (TypeORM CRUD + tsvector), base-mongo.service.ts (Mongoose CRUD), base.controller.ts, base.router.ts. Connections: MongoDB, PostgreSQL, Redis, Meilisearch. Messaging: Kafka, RabbitMQ.

Pattern: Entity → BaseEntity. Service → BaseService/BaseMongoService. Controller → BaseController. Router → BaseRouter.

Public-Safe API: TypeORM publicRelations array, Mongoose populateFields.public. Use findByIdPublic/findAllPublic/paginatePublic.

Search: tsvector (built-in, server-side) or Meilisearch (Docker, typo-tolerant, user-facing).

AI: Vector Store (pgvector dev / MongoDB Atlas prod), Embedding (OpenAI), Memory (Buffer dev / Redis prod).

Messaging: MessageBrokerFactory.create('kafka'|'rabbitmq', config) → connect, produce, subscribe.

DB: PostgreSQL migrations, soft-delete, UUID, timestamps. MongoDB Turkish collation, lean(), indexes. Redis prefixed keys, TTL.
