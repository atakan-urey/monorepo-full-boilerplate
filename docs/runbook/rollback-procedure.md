# Rollback Procedure

This document describes how to rollback a failed deployment.

## Quick Rollback (< 5 minutes)

### Option 1: GitLab CI Rollback

```bash
# Find the last successful pipeline
glab ci list --status success

# Retry the deploy job from that pipeline
glab ci retry <pipeline-id> --job deploy-production
```

### Option 2: Kubernetes Rollback

```bash
# Rollback to previous revision
kubectl rollout undo deployment/api-service -n production

# Verify rollback
kubectl rollout status deployment/api-service -n production

# Check pods
kubectl get pods -n production -l app=api-service
```

### Option 3: Docker Compose Rollback

```bash
# SSH to production server
ssh production-server

# Pull previous image
docker pull registry.gitlab.com/your-org/your-app:v1.2.3

# Update docker-compose.yml with previous version
# Then restart
docker-compose -f docker-compose.prod.yml up -d

# Verify
docker ps
docker logs api-service --tail 100
```

## Rollback Decision Matrix

| Symptom                    | Severity | Action                           |
| -------------------------- | -------- | -------------------------------- |
| 5xx errors > 10%           | Critical | Immediate rollback               |
| Health check failing       | Critical | Immediate rollback               |
| Database connection errors | Critical | Immediate rollback, check DB     |
| P99 latency > 10s          | High     | Investigate 5 min, then rollback |
| Memory leak detected       | High     | Rollback within 15 min           |
| Specific feature broken    | Medium   | Disable feature flag if possible |
| Minor UI issue             | Low      | Fix forward                      |

## Detailed Rollback Steps

### 1. Announce Rollback

```
🚨 ROLLBACK INITIATED

Reason: [describe issue]
Current version: v1.3.0
Rolling back to: v1.2.5
ETA: 5-10 minutes

Please stand by.
```

### 2. Execute Rollback

#### GitLab CI Method

1. Go to **CI/CD > Pipelines**
2. Find last successful production deployment
3. Click on the pipeline
4. Click **Retry** on the `deploy-production` job

#### Manual Container Method

```bash
# On production server or via kubectl

# Get current deployment info
kubectl describe deployment/api-service -n production | grep Image

# Get available revisions
kubectl rollout history deployment/api-service -n production

# Rollback to specific revision
kubectl rollout undo deployment/api-service -n production --to-revision=<number>

# Or rollback to previous
kubectl rollout undo deployment/api-service -n production
```

### 3. Verify Rollback

```bash
# Check health endpoint
curl -f https://api.example.com/health

# Check version
curl https://api.example.com/health | jq '.version'

# Check error rate (wait 2-3 minutes)
curl -s https://api.example.com/metrics | grep 'http_requests_total{.*status="5'

# Check logs for errors
kubectl logs -l app=api-service -n production --tail=100 | grep -i error
```

### 4. Announce Completion

```
✅ ROLLBACK COMPLETE

Rolled back from: v1.3.0
Current version: v1.2.5
Status: All systems operational

Next steps:
1. Investigate root cause
2. Fix in development
3. Schedule re-deployment
```

## Database Rollback

### TypeORM Migration Rollback

```bash
# Revert last migration
pnpm typeorm migration:revert

# Or connect to database and run manually
psql $DATABASE_URL -f ./migrations/revert-1234567890-MigrationName.sql
```

### MongoDB Rollback

For MongoDB, you typically need to:

1. Restore from backup
2. Or apply compensating changes

```bash
# Restore from last backup
mongorestore --uri="$MONGODB_URI" --drop ./backup/

# Or run compensating script
mongo "$MONGODB_URI" < ./scripts/rollback-migration.js
```

### Rollback Best Practices

1. **Always have a rollback SQL/script ready** before deploying
2. **Test rollback on staging** before production
3. **Keep backups** - take a snapshot before migrations
4. **Avoid destructive changes** - use additive migrations

## Redis Cache Rollback

If cache structure changed:

```bash
# Flush specific prefix
redis-cli KEYS "app:v1.3.0:*" | xargs redis-cli DEL

# Or flush entire cache (use with caution)
redis-cli FLUSHDB
```

## Feature Flag Rollback

If the issue is isolated to a specific feature:

```bash
# Disable feature flag via API
curl -X PATCH https://api.example.com/admin/feature-flags/new-feature \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d '{"enabled": false}'

# Or directly in Redis
redis-cli SET "feature:new-feature:enabled" "false"
```

This is faster than a full rollback and preserves other changes.

## Post-Rollback Checklist

- [ ] All health checks passing
- [ ] Error rate returned to baseline
- [ ] Latency returned to baseline
- [ ] No customer-facing issues
- [ ] Incident timeline documented
- [ ] Root cause investigation started
- [ ] Post-mortem scheduled (within 48 hours)

## Rollback Automation

Consider automating rollback triggers:

```yaml
# .gitlab-ci.yml
rollback:auto:
  stage: post-deploy
  script:
    - sleep 300 # Wait 5 minutes
    - |
      ERROR_RATE=$(curl -s prometheus/api/v1/query?query=rate(http_requests_total{status=~"5.."}[5m]))
      if [ $(echo "$ERROR_RATE > 0.05" | bc) -eq 1 ]; then
        echo "High error rate detected, triggering rollback"
        kubectl rollout undo deployment/api-service -n production
        exit 1
      fi
  only:
    - main
  when: delayed
  start_in: 5 minutes
```

## Emergency Contacts

| Situation         | Contact             | Method                         |
| ----------------- | ------------------- | ------------------------------ |
| Cannot rollback   | Platform Team       | Slack: #platform-emergency     |
| Database issues   | DBA On-call         | PagerDuty                      |
| Security incident | Security Team       | security-emergency@company.com |
| Escalation        | Engineering Manager | Phone                          |

## Common Rollback Issues

### Issue: Pods stuck in "Terminating"

```bash
kubectl delete pod <pod-name> -n production --force --grace-period=0
```

### Issue: Database migration cannot be reverted

1. Take database snapshot
2. Manually apply compensating SQL
3. Verify data integrity
4. Schedule proper migration fix

### Issue: Cached data incompatible

```bash
# Flush application cache
redis-cli KEYS "app:*" | xargs redis-cli DEL

# Restart application to rebuild cache
kubectl rollout restart deployment/api-service -n production
```

### Issue: Rolling back causes downtime

Use blue-green or canary deployment to minimize downtime. Keep the old version running until the new version is verified.
