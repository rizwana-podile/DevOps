const normalizeStatusCode = (raw) => {
  const code = Number(raw);
  if (Number.isInteger(code) && code >= 400 && code <= 599) return code;
  return 500;
};

const errorHandler = (err, req, res, next) => {
  const safeErr = err && typeof err === 'object' ? err : { message: String(err || 'Internal Server Error') };

  if (process.env.NODE_ENV !== 'test') {
    console.error('[Error]', safeErr.message);
  }

  if (safeErr instanceof SyntaxError && safeErr.status === 400 && 'body' in safeErr) {
    return res.status(400).json({
      success: false,
      message: 'Invalid JSON payload in request body.',
      statusCode: 400
    });
  }

  if (safeErr.name === 'JsonWebTokenError' || safeErr.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired token.',
      statusCode: 401
    });
  }

  if (safeErr.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: 'Invalid resource identifier.',
      statusCode: 400
    });
  }

  if (safeErr.name === 'ValidationError' && safeErr.errors && typeof safeErr.errors === 'object') {
    const details = Object.values(safeErr.errors)
      .map((item) => (item && item.message ? String(item.message) : null))
      .filter(Boolean);
    return res.status(400).json({
      success: false,
      message: details.length ? details.join('; ') : 'Validation failed.',
      statusCode: 400
    });
  }

  if (safeErr.code === 11000) {
    const keys = safeErr.keyValue && typeof safeErr.keyValue === 'object' ? Object.keys(safeErr.keyValue) : [];
    const field = keys.length ? keys.join(', ') : 'field';
    return res.status(409).json({
      success: false,
      message: `Duplicate value for ${field}.`,
      statusCode: 409
    });
  }

  const statusCode = normalizeStatusCode(safeErr.statusCode || safeErr.status);
  const message = statusCode >= 500 && process.env.NODE_ENV === 'production'
    ? 'Internal Server Error'
    : (safeErr.message || 'Internal Server Error');

  return res.status(statusCode).json({
    success: false,
    message,
    statusCode
  });
};

module.exports = errorHandler;
module.exports.normalizeStatusCode = normalizeStatusCode;
