# Deployment Runbook

This runbook provides operational procedures for deploying, maintaining, and troubleshooting the application in production environments.

## Table of Contents

1. [Deployment Checklist](./deployment-checklist.md) - Pre/post deployment procedures
2. [Rollback Procedure](./rollback-procedure.md) - How to rollback failed deployments
3. [Incident Response](./incident-response.md) - Incident handling and escalation
4. [Monitoring](./monitoring.md) - Prometheus, Grafana, and alerting setup

## Quick Reference

### Deployment Commands

```bash
# Deploy to staging (auto on main branch)
git push origin main

# Manual deploy to staging
glab ci run -b main

# Promote to production (manual gate)
# Go to GitLab CI/CD > Pipelines > Click "Deploy to Production"

# Check deployment status
glab ci status

# View pipeline logs
glab ci view
```

### Rollback Commands

```bash
# Quick rollback to previous version
glab ci retry <pipeline-id> --job rollback

# Manual rollback via Docker
docker pull registry.gitlab.com/your-org/your-app:previous-tag
docker-compose -f docker-compose.prod.yml up -d

# Kubernetes rollback
kubectl rollout undo deployment/api-service -n production
```

### Health Checks

```bash
# Check application health
curl https://api.example.com/health

# Check readiness (dependencies)
curl https://api.example.com/health/ready

# Check metrics
curl https://api.example.com/metrics
```

### Incident Contacts

| Role             | Name | Contact                            |
| ---------------- | ---- | ---------------------------------- |
| On-call Engineer | -    | [PagerDuty](https://pagerduty.com) |
| Team Lead        | -    | Slack: #team-backend               |
| Platform Team    | -    | Slack: #platform                   |
| Security Team    | -    | security@company.com               |

## Environment Overview

| Environment | URL                 | Branch        | Auto-Deploy |
| ----------- | ------------------- | ------------- | ----------- |
| Development | localhost:3000      | feature/\*    | N/A         |
| Staging     | staging.example.com | main          | Yes         |
| Production  | api.example.com     | main (manual) | No          |

## Service Dependencies

```mermaid
graph LR
    A[API Service] --> B[PostgreSQL]
    A --> C[Redis]
    A --> D[Kafka]
    A --> E[S3]
    F[Frontend] --> A
    G[Mobile] --> A
```

## Key Metrics to Monitor

| Metric                              | Alert Threshold | Description            |
| ----------------------------------- | --------------- | ---------------------- |
| `http_request_duration_seconds`     | p99 > 1s        | Request latency        |
| `http_requests_total{status="5xx"}` | > 10/min        | Error rate             |
| `database_pool_waiting_requests`    | > 10            | DB connection pressure |
| `nodejs_heap_size_used_bytes`       | > 80% max       | Memory usage           |
| `rate_limit_blocked_total`          | > 100/min       | Rate limiting          |

## Database Migrations

```bash
# Generate migration
pnpm typeorm migration:generate -n MigrationName

# Run migrations (staging)
pnpm typeorm migration:run

# Revert last migration
pnpm typeorm migration:revert
```

**⚠️ Production Migration Rules:**

1. Always test migrations on staging first
2. Take database backup before migration
3. Run during low-traffic window
4. Have rollback SQL ready
5. Monitor for lock contention

## Secrets Management

Secrets are managed via GitLab CI/CD Variables:

1. Go to **Settings > CI/CD > Variables**
2. Add variable with `Protected` and `Masked` flags
3. Reference in `.gitlab-ci.yml` as `$VARIABLE_NAME`

**Never commit secrets to the repository.**

## Useful Links

- [GitLab CI/CD Dashboard](https://gitlab.com/your-org/your-app/-/pipelines)
- [Grafana Dashboard](https://grafana.example.com)
- [Prometheus](https://prometheus.example.com)
- [Alertmanager](https://alertmanager.example.com)
- [Sentry](https://sentry.io)
