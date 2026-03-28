---
paths:
  - 'devops/**'
  - 'docker-compose*'
  - 'Dockerfile*'
  - '**/Dockerfile*'
---

# Production Test Deploy

SSH: ssh.startjump.ai (Cloudflare Tunnel). Runner: production-test-server (shell). Dir: /home/projects/$PROJECT_NAME

Port format (X = project number): Frontend 3X00, API 3X01, PostgreSQL 54X2, Redis 63X9, MongoDB 270X7

docker-compose.prod-test.yml required: Unique container names, ports, volumes, network (${PROJECT_NAME}-\*).

Domain: {project}.startjump.ai (frontend), {project}-api.startjump.ai (API).

Deploy: GitLab CI → runner → Cloudflare DNS/Tunnel → Docker Compose up → health check. Manual: docker compose -f docker-compose.prod-test.yml up -d
