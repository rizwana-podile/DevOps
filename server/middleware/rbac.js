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

const normalizeRole = (role) => (typeof role === 'string' ? role.trim().toUpperCase() : '');

const hasPermission = (role, permission) => {
  const normalizedRole = normalizeRole(role);
  if (!normalizedRole || !Object.prototype.hasOwnProperty.call(ROLE_PERMISSIONS, normalizedRole)) {
    return false;
  }
  if (typeof permission !== 'string' || !permission.trim()) {
    return false;
  }
  const target = permission.trim().toLowerCase();
  const [resource, action] = target.split(':');
  const grants = ROLE_PERMISSIONS[normalizedRole];
  return grants.some((grant) => {
    const g = grant.toLowerCase();
    if (g === '*' || g === target) return true;
    const [gRes, gAct] = g.split(':');
    if (gRes === '*' && gAct === action) return true;
    if (gRes === resource && gAct === '*') return true;
    return false;
  });
};

const restrictTo = (...roles) => {
  const allowed = roles.map(normalizeRole).filter(Boolean);
  return (req, res, next) => {
    if (!req || !req.user) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }
    const userRole = normalizeRole(req.user.role);
    if (userRole === 'SUPER ADMIN') {
      return next();
    }
    if (!allowed.includes(userRole)) {
      return res.status(403).json({
        success: false,
        message: `Permission denied. Role '${req.user.role}' cannot perform this action. Required: ${roles.join(', ')}`
      });
    }
    return next();
  };
};

const requirePermission = (permission) => {
  return (req, res, next) => {
    if (!req || !req.user) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }
    if (!hasPermission(req.user.role, permission)) {
      return res.status(403).json({
        success: false,
        message: `Permission denied. Missing required permission '${permission}'.`
      });
    }
    return next();
  };
};

module.exports = { restrictTo, requirePermission, hasPermission, normalizeRole, ROLE_PERMISSIONS };
