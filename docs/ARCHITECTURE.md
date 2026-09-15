# DevOpsHub System Architecture & Design Specification

## 1. High-Level Architecture Overview

DevOpsHub is an end-to-end Enterprise DevOps Automation and Infrastructure Management Platform. It consolidates software supply chain operations, continuous integration, continuous delivery, multi-cloud infrastructure orchestration, observability, and compliance auditing into a unified interface.

```
+-------------------------------------------------------------------------------+
|                       DevOpsHub Web Client (React 18 / Vite)                  |
|  - 4 Role-Specific Dashboards (Super Admin, DevOps, Developer, Release Ops)   |
|  - 26 Feature Modules (Projects, Pipelines, Deployments, K8s, Alerts, etc.)  |
|  - Global State Store & Live Telemetry Polling (JWT Auth & Role Switcher)     |
+---------------------------------------+---------------------------------------+
                                        | HTTP / REST API
                                        v
+-------------------------------------------------------------------------------+
|                      DevOpsHub Core REST API (Node / Express)                 |
|  - Authentication & JWT Middleware (bcrypt hashing, 7-day token rotation)     |
|  - Role-Based Access Control (RBAC) (6 roles with granular capability matrix) |
|  - Enterprise Audit Logger (records IP, user, resource, timestamp, and status)|
+---------------------------------------+---------------------------------------+
                                        |
      +---------------------------------+---------------------------------+
      |                                 |                                 |
      v                                 v                                 v
+---------------------+       +---------------------+       +---------------------+
|  CI/CD Pipeline     |       |  Deployment &       |       |  Infra & Workload   |
|  Execution Engine   |       |  Rollback Engine    |       |  Management Engine  |
|  - 9 Stages Matrix  |       |  - Promotion Gates  |       |  - Node Lifecycle   |
|  - Log Generation   |       |  - Manager Sign-off |       |  - Docker Container |
|  - Artifact Storage |       |  - 1-Click Rollback |       |  - K8s Workload HPA |
+---------------------+       +---------------------+       +---------------------+
                                        |
                                        v
+-------------------------------------------------------------------------------+
|               Universal Persistence Layer (MongoDB / Resilient Store)         |
|  - Native Mongoose Model Connectivity (Primary driver)                        |
|  - In-Process Resilient Storage Engine (Zero-friction local dev fallback)     |
|  - 26 Domain Schemas with Data Relationships & Indexes                       |
+-------------------------------------------------------------------------------+
```

## 2. Security & RBAC Specifications
The platform establishes 6 distinct access tiers:
1. **SUPER ADMIN**: Unrestricted root access, platform configuration, user provisioning, global auditing.
2. **DEVOPS ADMIN**: Cloud cluster management, server nodes, containers, vault secrets, templates.
3. **DEVOPS ENGINEER**: Pipeline construction and execution, rolling deployments, incident response.
4. **DEVELOPER**: Project workspaces, repositories, commits, pull requests, build analysis.
5. **RELEASE MANAGER**: Production sign-off approvals, semantic releases, changelogs, rollbacks.
6. **VIEWER**: Read-only observability across dashboards, metrics, and compliance logs.
