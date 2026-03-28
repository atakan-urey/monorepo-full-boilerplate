# Observability Stack

This directory contains configuration files for monitoring, logging, and alerting infrastructure.

## Components

| Component    | Purpose                 | Port |
| ------------ | ----------------------- | ---- |
| Prometheus   | Metrics collection      | 9090 |
| Grafana      | Visualization dashboard | 3000 |
| Alertmanager | Alert management        | 9093 |
| Loki         | Log aggregation         | 3100 |
| Promtail     | Log collector           | -    |

## Quick Start

```bash
# Start observability stack
docker-compose -f docker-compose.observability.yml up -d

# Access Grafana
open http://localhost:3000
# Default credentials: admin/admin

# Access Prometheus
open http://localhost:9090
```

## Directory Structure

```
observability/
├── prometheus.yml          # Prometheus configuration
├── alertmanager.yml        # Alert routing configuration
├── promtail.yml           # Log collector configuration
├── alerts/                # Alert rules
│   ├── system-health.yml  # Infrastructure alerts
│   ├── business.yml       # Business metric alerts
│   └── kafka.yml          # Kafka-specific alerts
└── grafana/
    ├── provisioning/      # Auto-provisioning configs
    └── dashboards/        # Pre-built dashboards
```

## Customization

### Adding New Services

1. Add scrape config in `prometheus.yml`:

```yaml
- job_name: 'your-service'
  static_configs:
    - targets: ['your-service:3000']
  metrics_path: '/metrics'
```

2. Add log collection in `promtail.yml`:

```yaml
- job_name: your-service
  static_configs:
    - targets:
        - localhost
      labels:
        job: your-service
        __path__: /app/logs/your-service/*.log
```

### Adding Alerts

Create new `.yml` files in `alerts/` directory following Prometheus alerting format.

### Creating Dashboards

1. Create dashboard in Grafana UI
2. Export as JSON
3. Save to `grafana/dashboards/`
4. Dashboard will be auto-provisioned on next restart
