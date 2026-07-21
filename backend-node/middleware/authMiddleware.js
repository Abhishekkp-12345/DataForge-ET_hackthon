const jwt = require('jsonwebtoken');

// Verify JWT Token
exports.protect = (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  } else if (req.query && req.query.token) {
    token = req.query.token;
  }

  if (!token) {
    const err = new Error('Not authorized to access this route');
    err.status = 401;
    return next(err);
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // { id, role }
    next();
  } catch (err) {
    const error = new Error('Token is invalid or expired');
    error.status = 401;
    return next(error);
  }
};

// Grant access to specific roles
exports.authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      const err = new Error(`User role '${req.user.role}' is not authorized to access this route`);
      err.status = 403;
      return next(err);
    }
    next();
  };
};
