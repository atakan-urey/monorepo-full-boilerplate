# Multi-Node Architecture (CRITICAL)

Every feature must work correctly when multiple backend instances run simultaneously. Never assume a single process.

- Cron Jobs — Use distributed locks (Redis/DB) to ensure only one instance executes a scheduled job. Never use node-cron or setInterval without a lock mechanism.
- Background Jobs — Use a proper job queue (BullMQ/Redis, Kafka, RabbitMQ). Never process async work in-memory. Jobs must be idempotent.
- In-Memory State — FORBIDDEN for shared state. No in-process caches, counters, or maps that need consistency. Use Redis or DB instead.
- File Storage — Never write to local disk for user-facing files. Use S3/MinIO or shared storage. Temp files must be cleaned up within the same request.
- WebSockets — Use Redis pub/sub (or Socket.IO Redis adapter) to broadcast across instances. Never assume all connected clients are on the same node.
- Rate Limiting — Must be centralized (Redis-backed). In-memory rate limiters only protect a single instance.
- Logging — Structured JSON logs to stdout. Use centralized aggregation (Loki, ELK). Never rely on local log files for debugging in production.
- Leader Election — For singleton tasks (cleanup jobs, migration runners), implement leader election via Redis or DB advisory locks.
- Session/Auth State — Always in Redis or DB. Never in process memory.
- Graceful Shutdown — Handle SIGTERM properly. Drain connections, finish in-progress jobs, release locks before exit.
