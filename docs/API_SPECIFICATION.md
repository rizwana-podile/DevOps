# DevOpsHub API Endpoint Specification

## Base URL
```
http://localhost:5000/api
```

## Authentication
Bearer token passed in `Authorization: Bearer <TOKEN>` header.

### Endpoints
- **POST /auth/login**: Authenticate user and receive JWT.
- **POST /auth/register**: Register new user account.
- **GET /auth/me**: Retrieve authenticated user profile.
- **PUT /auth/profile**: Update user profile information.
- **PUT /auth/change-password**: Update account password.
- **GET /projects**: Retrieve all organizational projects.
- **POST /projects**: Create a new project.
- **GET /pipelines**: List all CI/CD pipelines.
- **POST /pipelines/:id/run**: Trigger asynchronous 9-stage pipeline execution.
- **POST /deployments**: Trigger environment deployment rollout.
- **POST /deployments/:id/approve**: Release Manager approval for gated environments.
- **POST /deployments/:id/rollback**: Revert deployment to previous stable version.
- **GET /servers**: Inventory of fleet server nodes.
- **POST /servers/:id/restart**: Reboot server instance.
- **GET /containers**: Docker container workloads.
- **POST /containers/:id/start**: Start container process.
- **GET /kubernetes/workloads**: List Kubernetes pods and deployments.
- **POST /kubernetes/workloads/:id/scale**: Scale desired replica count.
- **GET /monitoring/metrics**: Time-series telemetry stream for CPU, RAM, Network, Latency.
- **GET /monitoring/logs**: Centralized system log stream with search and level filters.
- **GET /alerts**: Active alerts and threshold warning rules.
- **POST /alerts/:id/resolve**: Mark alert as resolved.
- **GET /incidents**: Ongoing and resolved service incidents.
- **POST /incidents/:id/comments**: Append collaboration message to incident war room.
- **GET /secrets**: Masked vault secrets.
- **POST /secrets/:id/rotate**: Rotate secret token.
- **GET /audit**: Immutable compliance audit logs.
- **GET /reports**: Consolidated executive KPI report.
