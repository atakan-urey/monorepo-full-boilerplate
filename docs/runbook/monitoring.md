# Monitoring Guide

This document describes the monitoring setup for observability.

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      Application                             │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐    │
│  │ /metrics │  │  Logs    │  │  Traces  │  │  Errors  │    │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬─────┘    │
└───────┼─────────────┼─────────────┼─────────────┼──────────┘
        │             │             │             │
        ▼             ▼             ▼             ▼
   ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌─────────┐
   │Prometheus│  │  Loki   │  │  Jaeger │  │ Sentry  │
   └────┬─────┘  └────┬─────┘  └────┬─────┘  └─────────┘
        │             │             │
        └─────────────┴─────────────┘
                      │
                      ▼
                ┌─────────┐
                │ Grafana │
                └────┬────┘
                     │
                     ▼
              ┌────────────┐
              │Alertmanager│
              └─────┬──────┘
                    │
        ┌───────────┴───────────┐
        ▼                       ▼
   ┌─────────┐            ┌──────────┐
   │Telegram │            │PagerDuty │
   └─────────┘            └──────────┘
```

## Prometheus Metrics

### Accessing Metrics

```bash
# Local development
curl http://localhost:3000/metrics

# Production
curl https://api.example.com/metrics
```

### Key Application Metrics

#### HTTP Metrics

| Metric                          | Type      | Description         |
| ------------------------------- | --------- | ------------------- |
| `http_requests_total`           | Counter   | Total HTTP requests |
| `http_request_duration_seconds` | Histogram | Request latency     |
| `http_requests_in_progress`     | Gauge     | Active requests     |

```promql
# Request rate (per second)
rate(http_requests_total[5m])

# Error rate (5xx)
rate(http_requests_total{status_code=~"5.."}[5m]) / rate(http_requests_total[5m])

# P99 latency
histogram_quantile(0.99, rate(http_request_duration_seconds_bucket[5m]))
```

#### Database Metrics

| Metric                             | Type      | Description            |
| ---------------------------------- | --------- | ---------------------- |
| `database_pool_active_connections` | Gauge     | Active DB connections  |
| `database_pool_idle_connections`   | Gauge     | Idle DB connections    |
| `database_pool_waiting_requests`   | Gauge     | Waiting for connection |
| `database_query_duration_seconds`  | Histogram | Query latency          |
| `database_queries_total`           | Counter   | Total queries          |

```promql
# Connection pool utilization
database_pool_active_connections / database_pool_max_connections

# Query error rate
rate(database_queries_total{status="error"}[5m])

# Slow queries (>1s)
rate(database_query_duration_seconds_bucket{le="1"}[5m])
```

#### Rate Limit Metrics

| Metric                     | Type    | Description        |
| -------------------------- | ------- | ------------------ |
| `rate_limit_hits_total`    | Counter | Rate limit hits    |
| `rate_limit_blocked_total` | Counter | Blocked requests   |
| `rate_limit_remaining`     | Gauge   | Remaining requests |

```promql
# Blocked rate
rate(rate_limit_blocked_total[5m])

# Most limited endpoints
topk(5, sum by (endpoint) (rate(rate_limit_blocked_total[1h])))
```

#### Business Metrics

| Metric                      | Type    | Description          |
| --------------------------- | ------- | -------------------- |
| `auth_login_attempts_total` | Counter | Login attempts       |
| `auth_active_sessions`      | Gauge   | Active sessions      |
| `business_operations_total` | Counter | Business operations  |
| `payments_total`            | Counter | Payment transactions |

```promql
# Failed login rate
rate(auth_login_attempts_total{status="failure"}[5m])

# Active sessions by type
sum by (session_type) (auth_active_sessions)
```

#### Queue Metrics

| Metric                              | Type      | Description       |
| ----------------------------------- | --------- | ----------------- |
| `queue_messages_pending`            | Gauge     | Pending messages  |
| `queue_messages_produced_total`     | Counter   | Produced messages |
| `queue_messages_consumed_total`     | Counter   | Consumed messages |
| `queue_processing_duration_seconds` | Histogram | Processing time   |
| `queue_consumer_lag`                | Gauge     | Consumer lag      |

```promql
# Queue backlog
sum by (queue_name) (queue_messages_pending)

# Processing throughput
rate(queue_messages_consumed_total[5m])

# Consumer lag trend
delta(queue_consumer_lag[1h])
```

### Node.js Metrics

Default metrics from prom-client:

| Metric                         | Description      |
| ------------------------------ | ---------------- |
| `nodejs_heap_size_used_bytes`  | Heap memory used |
| `nodejs_heap_size_total_bytes` | Total heap size  |
| `nodejs_eventloop_lag_seconds` | Event loop lag   |
| `nodejs_active_handles_total`  | Active handles   |
| `process_cpu_seconds_total`    | CPU usage        |

```promql
# Memory usage percentage
nodejs_heap_size_used_bytes / nodejs_heap_size_total_bytes * 100

# Event loop latency
histogram_quantile(0.99, rate(nodejs_eventloop_lag_seconds_bucket[5m]))
```

## Grafana Dashboards

### Dashboard Locations

```
config/observability/grafana/dashboards/
├── api-overview.json      # Main API dashboard
├── database.json          # Database metrics
├── queue.json             # Queue metrics
├── business.json          # Business metrics
└── nodejs.json            # Node.js internals
```

### Importing Dashboards

1. Open Grafana (http://localhost:3001 or grafana.example.com)
2. Go to **Dashboards > Import**
3. Upload JSON or paste ID
4. Select Prometheus data source
5. Click Import

### Key Dashboard Panels

#### API Overview Dashboard

- Request rate by endpoint
- Error rate trend
- P50/P95/P99 latency
- Active requests
- Top errors

#### Database Dashboard

- Connection pool status
- Query duration histogram
- Queries per second
- Slow query log
- Error breakdown

#### Node.js Dashboard

- Heap memory usage
- GC pause duration
- Event loop lag
- Active handles
- CPU usage

## Loki Logging

### Log Query Examples

```logql
# All errors from API service
{app="api-service"} |= "error"

# Errors with JSON parsing
{app="api-service"} | json | level="error"

# Specific request ID
{app="api-service"} |= "requestId=abc123"

# Slow requests (>1s)
{app="api-service"} | json | duration > 1000

# Rate of errors per minute
sum(rate({app="api-service"} |= "error" [1m]))
```

### Log Labels

| Label      | Description                    |
| ---------- | ------------------------------ |
| `app`      | Application name               |
| `env`      | Environment (dev/staging/prod) |
| `instance` | Pod/container instance         |
| `level`    | Log level                      |

### Structured Logging

Application logs are structured JSON:

```json
{
  "level": "info",
  "message": "Request completed",
  "timestamp": "2024-01-15T10:30:00Z",
  "correlationId": "abc-123",
  "requestId": "def-456",
  "method": "GET",
  "path": "/api/users",
  "statusCode": 200,
  "duration": 45,
  "userId": "user-789"
}
```

## Alerting

### Alertmanager Configuration

Located at: `config/observability/alertmanager/alertmanager.yml`

```yaml
global:
  resolve_timeout: 5m

route:
  receiver: 'default'
  group_by: ['alertname', 'severity']
  group_wait: 30s
  group_interval: 5m
  repeat_interval: 4h
  routes:
    - match:
        severity: critical
      receiver: 'critical'
    - match:
        severity: warning
      receiver: 'warning'

receivers:
  - name: 'default'
    webhook_configs:
      - url: 'http://api:3000/webhooks/alertmanager/telegram'

  - name: 'critical'
    pagerduty_configs:
      - service_key: $PAGERDUTY_KEY
    webhook_configs:
      - url: 'http://api:3000/webhooks/alertmanager/telegram'

  - name: 'warning'
    webhook_configs:
      - url: 'http://api:3000/webhooks/alertmanager/telegram'
```

### Alert Rules

Located at: `config/observability/prometheus/alerts/`

#### High Error Rate

```yaml
- alert: HighErrorRate
  expr: |
    (
      sum(rate(http_requests_total{status_code=~"5.."}[5m]))
      /
      sum(rate(http_requests_total[5m]))
    ) > 0.05
  for: 2m
  labels:
    severity: critical
  annotations:
    summary: 'High error rate detected'
    description: 'Error rate is {{ $value | humanizePercentage }}'
    runbook: 'https://docs/runbook/incident-response.md#high-error-rate'
```

#### High Latency

```yaml
- alert: HighLatency
  expr: |
    histogram_quantile(0.99,
      sum(rate(http_request_duration_seconds_bucket[5m])) by (le)
    ) > 1
  for: 5m
  labels:
    severity: warning
  annotations:
    summary: 'High P99 latency'
    description: 'P99 latency is {{ $value | humanizeDuration }}'
```

#### Database Connection Pool Exhausted

```yaml
- alert: DatabasePoolExhausted
  expr: database_pool_waiting_requests > 10
  for: 1m
  labels:
    severity: critical
  annotations:
    summary: 'Database connection pool exhausted'
    description: '{{ $value }} requests waiting for connection'
```

#### Memory Usage High

```yaml
- alert: HighMemoryUsage
  expr: |
    nodejs_heap_size_used_bytes / nodejs_heap_size_total_bytes > 0.85
  for: 5m
  labels:
    severity: warning
  annotations:
    summary: 'High memory usage'
    description: 'Heap usage is {{ $value | humanizePercentage }}'
```

### Alert Silencing

To silence alerts during maintenance:

```bash
# Via Alertmanager API
curl -X POST alertmanager:9093/api/v1/silences -d '{
  "matchers": [{"name": "alertname", "value": "HighLatency"}],
  "startsAt": "2024-01-15T10:00:00Z",
  "endsAt": "2024-01-15T12:00:00Z",
  "createdBy": "admin",
  "comment": "Maintenance window"
}'

# Via Alertmanager UI
# Go to alertmanager:9093 > Silences > New Silence
```

## Local Development

### Starting the Stack

```bash
# Start all observability services
docker-compose -f docker-compose.observability.yml up -d

# Services:
# - Prometheus: http://localhost:9090
# - Grafana: http://localhost:3001 (admin/admin)
# - Loki: http://localhost:3100
# - Alertmanager: http://localhost:9093
```

### Testing Alerts

```bash
# Trigger test alert
curl -X POST alertmanager:9093/api/v1/alerts -d '[{
  "labels": {
    "alertname": "TestAlert",
    "severity": "warning"
  },
  "annotations": {
    "summary": "Test alert",
    "description": "This is a test"
  }
}]'

# Check alert status
curl alertmanager:9093/api/v1/alerts
```

### Debugging

```bash
# Check Prometheus targets
curl http://localhost:9090/api/v1/targets

# Check Prometheus config
curl http://localhost:9090/api/v1/status/config

# Query Prometheus
curl 'http://localhost:9090/api/v1/query?query=up'

# Check Loki logs
curl 'http://localhost:3100/loki/api/v1/query_range?query={app="api-service"}&limit=10'
```

## Production Checklist

- [ ] Prometheus scraping all targets
- [ ] Grafana dashboards imported
- [ ] Alert rules configured
- [ ] Alertmanager routing to Telegram/PagerDuty
- [ ] Log retention configured (30 days default)
- [ ] Metrics retention configured (15 days default)
- [ ] Dashboard access restricted
- [ ] API metrics endpoint protected
