const jwt = require('jsonwebtoken');
const config = require('../config/config');
const User = require('../models/User');

const parseBearerToken = (headerValue) => {
  if (typeof headerValue !== 'string') return null;
  const parts = headerValue.trim().split(/\s+/);
  if (parts.length !== 2 || parts[0].toLowerCase() !== 'bearer') return null;
  const token = parts[1].trim();
  return token.length > 0 ? token : null;
};

const protect = async (req, res, next) => {
  const authHeader = req && req.headers ? req.headers.authorization : undefined;
  const token = parseBearerToken(authHeader);

  if (!token) {
    return res.status(401).json({ success: false, message: 'Authentication required. No token provided.' });
  }

  try {
    const decoded = jwt.verify(token, config.JWT_SECRET, { algorithms: ['HS256'] });
    if (!decoded || typeof decoded !== 'object' || !decoded.id) {
      return res.status(401).json({ success: false, message: 'Invalid or expired token.' });
    }
    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({ success: false, message: 'User belonging to this token no longer exists.' });
    }
    const status = String(user.status || '').toLowerCase();
    if (status === 'inactive' || status === 'suspended') {
      return res.status(403).json({ success: false, message: 'Your account is disabled or suspended.' });
    }
    req.user = user;
    return next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Invalid or expired token.' });
  }
};

module.exports = { protect, parseBearerToken };
