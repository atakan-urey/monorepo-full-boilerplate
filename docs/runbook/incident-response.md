# Incident Response

This document outlines the incident response process for production issues.

## Severity Levels

| Level    | Definition          | Examples                              | Response Time | Escalation |
| -------- | ------------------- | ------------------------------------- | ------------- | ---------- |
| **SEV1** | Complete outage     | Service down, data loss               | 15 min        | Immediate  |
| **SEV2** | Major degradation   | >50% error rate, major feature broken | 30 min        | 1 hour     |
| **SEV3** | Partial degradation | Single feature broken, high latency   | 2 hours       | 4 hours    |
| **SEV4** | Minor issue         | UI glitch, non-critical bug           | 24 hours      | As needed  |

## Incident Commander Responsibilities

1. **Acknowledge** - Claim the incident
2. **Assess** - Determine severity
3. **Communicate** - Update stakeholders
4. **Coordinate** - Direct response team
5. **Resolve** - Lead to resolution
6. **Document** - Ensure post-mortem

## Response Workflow

```mermaid
graph TD
    A[Alert Triggered] --> B{Acknowledge}
    B --> C[Assess Severity]
    C --> D[Notify Team]
    D --> E{Can Fix Quickly?}
    E -->|Yes| F[Apply Fix]
    E -->|No| G[Rollback?]
    G -->|Yes| H[Execute Rollback]
    G -->|No| I[Mitigate Impact]
    F --> J[Verify Resolution]
    H --> J
    I --> J
    J --> K[Update Status]
    K --> L[Schedule Post-mortem]
```

## Step-by-Step Response

### 1. Acknowledge (0-5 minutes)

```bash
# Claim incident in Slack
/incident claim

# Or acknowledge PagerDuty alert
# Click "Acknowledge" in alert
```

**Update status page:**

```
Status: Investigating
Impact: [describe user impact]
Started: [timestamp]
```

### 2. Assess (5-15 minutes)

**Quick diagnostics:**

```bash
# Check health
curl https://api.example.com/health

# Check recent logs
kubectl logs -l app=api-service -n production --tail=500 --since=10m

# Check metrics
open https://grafana.example.com/d/api-dashboard

# Check recent deployments
glab ci list --per-page=5

# Check error rate
curl -s prometheus/api/v1/query?query=rate(http_requests_total{status=~"5.."}[5m])
```

**Determine:**

- What is broken?
- Who is affected?
- When did it start?
- What changed recently?

### 3. Communicate (Ongoing)

**Initial update (within 15 min):**

```
🚨 INCIDENT: [Title]

Severity: SEV[X]
Impact: [describe user impact]
Status: Investigating

Incident Commander: @[name]
Updates: Every 15 minutes in #incidents
```

**Regular updates (every 15-30 min):**

```
📊 Update: [Title]

Status: [Investigating/Identified/Monitoring/Resolved]
Progress: [what we've done]
Next steps: [what we're doing next]
ETA: [estimated resolution time]
```

### 4. Resolve

**Option A: Quick Fix**

```bash
# Apply configuration change
kubectl set env deployment/api-service FEATURE_X=disabled -n production

# Or apply hotfix
git checkout main
git pull
# ... make fix ...
git commit -m "hotfix: [description]"
git push
```

**Option B: Rollback**

```bash
# See rollback-procedure.md
kubectl rollout undo deployment/api-service -n production
```

**Option C: Failover**

```bash
# Switch to backup region/service
kubectl patch ingress api-ingress -p '{"spec":{"rules":[{"host":"api.example.com","http":{"paths":[{"path":"/","backend":{"serviceName":"api-service-backup"}}]}}]}}'
```

### 5. Verify Resolution

```bash
# Health check
curl https://api.example.com/health

# Error rate check
watch -n 10 'curl -s prometheus/api/v1/query?query=rate(http_requests_total{status=~"5.."}[1m]) | jq .'

# Synthetic monitoring
pnpm test:smoke --env=production
```

### 6. Post-Incident

**Resolution announcement:**

```
✅ RESOLVED: [Title]

Duration: [X hours Y minutes]
Impact: [summary of impact]
Root cause: [brief description]
Resolution: [what fixed it]

Post-mortem scheduled: [date/time]
```

**Status page update:**

```
Status: Resolved
Summary: [brief description]
```

## Communication Templates

### Slack - Initial Alert

```
🚨 *INCIDENT ALERT*

*Service:* API Service
*Severity:* SEV2
*Impact:* Users unable to login

*Symptoms:*
- 500 errors on /api/auth/login
- Error rate: 45%

*Status:* Investigating
*Commander:* @[name]

_Thread for updates_
```

### Email - Customer Communication (SEV1/SEV2)

```
Subject: [Service Name] - Incident in Progress

Dear Customer,

We are currently experiencing issues with [service description].

Impact: [what users are experiencing]
Status: Our team is actively investigating
Started: [timestamp]

We will provide updates every [30 minutes / 1 hour].

For urgent matters, please contact: support@company.com

We apologize for any inconvenience.

[Your Name]
[Company] Engineering Team
```

### Twitter/Social Media

```
We're aware of issues affecting [service]. Our team is working on a fix.
Status updates: [status page URL]
```

## Escalation Matrix

### SEV1 Escalation

| Time    | Action                       |
| ------- | ---------------------------- |
| 0 min   | On-call engineer alerted     |
| 15 min  | Team lead notified           |
| 30 min  | Engineering manager notified |
| 1 hour  | VP Engineering notified      |
| 2 hours | Executive team briefed       |

### Who to Contact

| Role              | When to Contact        | Contact Method                 |
| ----------------- | ---------------------- | ------------------------------ |
| On-call Engineer  | First responder        | PagerDuty                      |
| Backend Team Lead | Needs expertise        | Slack @team-backend            |
| Platform Team     | Infrastructure issues  | Slack #platform                |
| DBA               | Database issues        | PagerDuty DBA rotation         |
| Security          | Security incidents     | security-emergency@company.com |
| Communications    | Customer-facing SEV1/2 | Slack @communications          |

## Common Incidents

### High Error Rate

1. Check recent deployments
2. Check database connectivity
3. Check external service dependencies
4. Review error logs for patterns
5. Consider rollback if deploy-related

### High Latency

1. Check database query performance
2. Check cache hit rate
3. Check external API response times
4. Check for traffic spike
5. Scale up if needed

### Database Issues

1. Check connection pool metrics
2. Check for long-running queries
3. Check disk space
4. Check replication lag
5. Contact DBA if unclear

### Memory Leak

1. Capture heap dump if possible
2. Check for traffic patterns
3. Restart affected pods (one at a time)
4. Plan fix for next deploy

### DDoS/Traffic Spike

1. Enable rate limiting
2. Scale up resources
3. Contact CloudFlare/CDN
4. Block malicious IPs if identified

## Post-Mortem Template

After every SEV1/SEV2 incident, schedule a blameless post-mortem within 48 hours.

```markdown
# Incident Post-Mortem: [Title]

**Date:** [date]
**Duration:** [start time] - [end time]
**Severity:** SEV[X]
**Author:** [name]

## Summary

[2-3 sentence summary]

## Impact

- Users affected: [number/percentage]
- Revenue impact: [if applicable]
- Data impact: [if applicable]

## Timeline

| Time  | Event                 |
| ----- | --------------------- |
| 10:00 | Alert triggered       |
| 10:05 | Incident acknowledged |
| ...   | ...                   |

## Root Cause

[Detailed description of what caused the incident]

## Resolution

[What was done to resolve it]

## Lessons Learned

- What went well
- What went poorly
- Where we got lucky

## Action Items

| Action   | Owner | Due Date | Status |
| -------- | ----- | -------- | ------ |
| [action] | @name | [date]   | Open   |
```

## Tools Quick Reference

| Tool         | Purpose            | Access                   |
| ------------ | ------------------ | ------------------------ |
| Grafana      | Metrics dashboards | grafana.example.com      |
| Prometheus   | Metrics queries    | prometheus.example.com   |
| Loki         | Log aggregation    | Via Grafana              |
| Alertmanager | Alert management   | alertmanager.example.com |
| PagerDuty    | On-call management | pagerduty.com            |
| Status Page  | Public status      | status.example.com       |
| Sentry       | Error tracking     | sentry.io                |
