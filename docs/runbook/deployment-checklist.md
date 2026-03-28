# Deployment Checklist

Use this checklist for every production deployment.

## Pre-Deployment Checklist

### Code Quality

- [ ] All tests passing in CI
- [ ] Code reviewed and approved
- [ ] No critical/high vulnerabilities in security scan
- [ ] Lint checks passing
- [ ] TypeScript type checks passing

### Documentation

- [ ] CHANGELOG.md updated
- [ ] API documentation updated (if applicable)
- [ ] Runbook updated (if new features/dependencies)

### Database

- [ ] Database migrations tested on staging
- [ ] Migration rollback tested
- [ ] No breaking schema changes without deprecation plan
- [ ] Indexes added for new queries
- [ ] Large data migrations scheduled for low-traffic window

### Dependencies

- [ ] New dependencies reviewed for security
- [ ] No deprecated dependencies used
- [ ] Peer dependency warnings resolved
- [ ] Lock file (`pnpm-lock.yaml`) committed

### Environment

- [ ] Environment variables documented
- [ ] New secrets added to GitLab CI Variables
- [ ] Feature flags configured (if applicable)

### Monitoring

- [ ] New metrics/alerts added (if applicable)
- [ ] Grafana dashboards updated
- [ ] Logging covers new features

## Deployment Steps

### 1. Notify Team

```
📢 Deployment starting for v{version}

Changes:
- Feature A
- Bug fix B

ETA: ~15 minutes
Monitor: https://grafana.example.com/d/api-dashboard
```

### 2. Create Release Tag

```bash
# Update version
pnpm version patch|minor|major

# Create tag
git tag v$(node -p "require('./package.json').version")
git push origin --tags
```

### 3. Verify Staging

```bash
# Check staging deployment
curl https://staging.example.com/health

# Run smoke tests
pnpm test:smoke --env=staging

# Check recent logs
glab ci view --job deploy-staging
```

### 4. Deploy to Production

1. Go to GitLab CI/CD > Pipelines
2. Find the latest pipeline on `main` branch
3. Click **"Deploy to Production"** button
4. Wait for deployment to complete

### 5. Verify Production

```bash
# Health check
curl https://api.example.com/health

# Readiness check (all dependencies)
curl https://api.example.com/health/ready

# Quick smoke test
curl https://api.example.com/api/v1/ping
```

### 6. Monitor Metrics (15 minutes)

Watch for anomalies in:

- Error rate (should stay < 1%)
- Response time (p99 < 1s)
- Memory usage (should stabilize)
- Database connections

```bash
# Quick metrics check
curl -s https://api.example.com/metrics | grep http_requests_total
```

## Post-Deployment Checklist

### Immediate (0-15 minutes)

- [ ] Health check passing
- [ ] No spike in error rate
- [ ] Response times normal
- [ ] No memory leaks
- [ ] Database connections stable

### Short-term (15-60 minutes)

- [ ] All background jobs running
- [ ] Message queues processing
- [ ] Scheduled tasks executing
- [ ] No degraded dependencies

### Validation

- [ ] Key user flows tested manually
- [ ] Integration tests passing in production
- [ ] External monitoring (e.g., Pingdom) green

### Communication

- [ ] Deployment announced in #deployments channel
- [ ] Stakeholders notified
- [ ] CHANGELOG published

## Rollback Triggers

Initiate rollback if any of these occur:

| Condition       | Threshold              | Action                          |
| --------------- | ---------------------- | ------------------------------- |
| Error rate      | > 5% for 2 min         | Immediate rollback              |
| P99 latency     | > 5s for 5 min         | Investigate, rollback if no fix |
| Database errors | Any connection issues  | Immediate rollback              |
| Memory leak     | Heap > 90% and growing | Rollback                        |
| Health check    | Failing > 1 min        | Immediate rollback              |

See [Rollback Procedure](./rollback-procedure.md) for detailed steps.

## Deployment Windows

### Preferred Times

- **Best:** Tuesday-Thursday, 10:00-15:00 local time
- **OK:** Monday/Friday, 10:00-14:00
- **Avoid:** Weekends, after 17:00, before 09:00

### Blackout Periods

- Major sales/marketing events
- Public holidays
- Friday after 14:00
- Known high-traffic periods

## Emergency Deployment

For critical hotfixes:

1. Skip feature branch, commit directly to `main`
2. Minimal code review (1 senior developer)
3. Deploy immediately after staging verification
4. Post-mortem required within 24 hours

```bash
# Emergency hotfix flow
git checkout main
git pull
# Make fix
git add . && git commit -m "hotfix: critical security fix"
git push origin main
# Monitor staging, then manually trigger production
```

## Canary Deployment (Optional)

For high-risk changes:

1. Deploy to 10% of traffic first
2. Monitor for 30 minutes
3. If stable, increase to 50%
4. Monitor for 30 minutes
5. Full rollout

```yaml
# In .gitlab-ci.yml
deploy:canary:
  script:
    - kubectl set image deployment/api api=$IMAGE --namespace=production
    - kubectl patch deployment/api -p '{"spec":{"replicas":1}}' # 10%
```

## Version Naming

```
v{major}.{minor}.{patch}[-{prerelease}][+{build}]

Examples:
- v1.0.0       # Initial release
- v1.1.0       # New feature
- v1.1.1       # Bug fix
- v2.0.0       # Breaking change
- v1.2.0-beta.1 # Pre-release
```

## Deployment Metrics to Track

| Metric                | Target   | Current |
| --------------------- | -------- | ------- |
| Deploy frequency      | Daily    | -       |
| Lead time             | < 1 day  | -       |
| Change failure rate   | < 5%     | -       |
| Mean time to recovery | < 1 hour | -       |
