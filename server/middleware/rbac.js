const ROLE_PERMISSIONS = {
  'SUPER ADMIN': ['*'],
  'DEVOPS ADMIN': [
    'infra:*', 'servers:*', 'containers:*', 'clusters:*', 'pipelines:*',
    'deployments:*', 'monitoring:*', 'secrets:*', 'releases:*', 'reports:*'
  ],
  'DEVOPS ENGINEER': [
    'pipelines:read', 'pipelines:run', 'pipelines:create', 'pipelines:update',
    'deployments:read', 'deployments:create', 'deployments:rollback',
    'servers:read', 'servers:manage', 'containers:manage', 'monitoring:read',
    'logs:read', 'alerts:read', 'alerts:manage', 'incidents:manage'
  ],
  'DEVELOPER': [
    'projects:read', 'projects:create', 'repositories:read', 'repositories:manage',
    'pipelines:read', 'pipelines:run', 'builds:read', 'logs:read', 'monitoring:read'
  ],
  'RELEASE MANAGER': [
    'releases:*', 'deployments:*', 'environments:read', 'environments:manage',
    'approvals:*', 'reports:*', 'audit:read', 'monitoring:read'
  ],
  'VIEWER': [
    '*:read'
  ]
};

const restrictTo = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }
    if (req.user.role === 'SUPER ADMIN') {
      return next();
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Permission denied. Role '${req.user.role}' cannot perform this action. Required: ${roles.join(', ')}`
      });
    }
    next();
  };
};

module.exports = { restrictTo, ROLE_PERMISSIONS };
