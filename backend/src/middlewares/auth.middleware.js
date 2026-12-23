const jwt = require('jsonwebtoken');
const { env } = require('../config/env');

const allowedRoles = new Set(['customer', 'admin']);

function authenticate(req, res, next) {
  const authorization = req.get('authorization');
  const match = /^Bearer ([^\s]+)$/i.exec(authorization || '');

  if (!match) {
    const error = new Error('Authentication required');
    error.status = 401;
    return next(error);
  }

  try {
    const claims = jwt.verify(match[1], env.JWT_SECRET);
    if (
      typeof claims === 'string' ||
      typeof claims.sub !== 'string' ||
      !allowedRoles.has(claims.role)
    ) {
      const error = new Error('Invalid authentication token');
      error.status = 401;
      return next(error);
    }

    req.user = { id: claims.sub, role: claims.role };
    return next();
  } catch {
    const error = new Error('Invalid authentication token');
    error.status = 401;
    return next(error);
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      const error = new Error('Insufficient permissions');
      error.status = 403;
      return next(error);
    }
    return next();
  };
}

module.exports = { authenticate, requireRole };