# DevOpsHub – Enterprise DevOps Automation & Infrastructure Management Platform

A production-grade, full-stack Enterprise DevOps and CI/CD Management platform built with React, Vite, Tailwind CSS, Node.js, Express, and MongoDB.

## Features & Capabilities
- **4 Role-Specific Dashboards**: Tailored command centers for Super Admin, DevOps Engineer, Developer, and Release Operations.
- **26 Fully Wired Functional Modules**:
  - **Projects & Repositories**: Multi-cloud VCS bindings (GitHub, GitLab, Bitbucket) with branches, commits, and PRs.
  - **CI/CD Pipeline Engine**: 9-stage validation matrix (Source, Install, Build, Test, Code Quality, Security Scan, Package, Deploy, Verify) with real-time log generation and artifact generation.
  - **Multi-Environment Deployments**: Development, Testing, Staging, Production with approval gates and 1-click rollbacks.
  - **Infrastructure & Cloud Fleet**: Server inventory, Docker container controls (Start/Stop/Restart/Inspect), and Kubernetes Workload HPA scaling.
  - **Observability Suite**: Real-time telemetry streaming (CPU, RAM, Disk, Network I/O, RPS, Latency), centralized log manager, and alert rules.
  - **Incident Command Center**: SEV1-SEV4 incident triage, timeline events, and team war-room discussion threads.
  - **Governance & Compliance**: Vault secret rotation, API keys with one-time copy reveal, outbound webhooks, immutable audit trail, and executive reports.

## Default Demo Credentials

| Role | Corporate Email | Password | Access Level |
| :--- | :--- | :--- | :--- |
| **Super Admin** | `admin@devopshub.io` | `DevOpsHub@2026!` | Full global administrative access |
| **DevOps Admin** | `devops.admin@devopshub.io` | `DevOpsHub@2026!` | Infra, clusters, servers, secrets |
| **DevOps Engineer** | `engineer@devopshub.io` | `DevOpsHub@2026!` | Pipelines, deployments, servers |
| **Developer** | `dev@devopshub.io` | `DevOpsHub@2026!` | Repos, PRs, builds, logs |
| **Release Manager**| `release@devopshub.io` | `DevOpsHub@2026!` | Production sign-off approvals & releases |
| **Viewer** | `viewer@devopshub.io` | `DevOpsHub@2026!` | Read-only telemetry & reports |

## Quick Start Guide

### Option 1: Instant Local Execution
```bash
# 1. Install dependencies
cd server && npm install
cd ../client && npm install

# 2. Seed database with enterprise records
cd ../server && npm run seed

# 3. Build frontend and start the unified server
cd ../client && npm run build
cd ../server && npm start
```
Visit **`http://localhost:5000`** in your browser.

### Option 2: Docker Compose Deployment
```bash
docker compose up -d --build
```
Frontend will be available at **`http://localhost:3000`** and API at **`http://localhost:5000`**.

### Automated Tests
```bash
cd server
npm test
```

---

## Environment & Testing

Copy `server/.env.example` to `server/.env` and set a strong `JWT_SECRET`.

```bash
cd server
npm install
npm run seed
node --test tests/unit/*.test.js
```
