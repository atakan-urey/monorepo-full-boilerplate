---
paths:
  - 'devops/**'
  - '.gitlab-ci.yml'
  - '**/.gitlab-ci.yml'
---

# CI/CD (GitLab CI)

Config: devops/ci-cd/gitlab/.gitlab-ci.yml. Stages: lint → test → integration → e2e → build → security → deploy.

Security: detect-secrets (BLOCKING), Semgrep (SAST), pnpm audit (dependency).

Known issues: CRLF → fix with sed, needs dependency → same rules, volume mount → install directly, vulnerability → pnpm.overrides.
