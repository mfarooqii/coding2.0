const jwt = require('jsonwebtoken');

/**
 * @route Middleware
 * @desc Verifies JWT token and attaches user info to request
 * @access Private
 */
const verifyToken = (req, res, next) => {
  const token = req.headers['authorization']?.replace('Bearer ', '');

  if (!token) {
    return res.status(401).json({ message: 'No token provided, authorization denied' });
  }

  jwt.verify(token, process.env.JWT_SECRET || 'SUPER_SECRET_KEY', (err, user) => {
    if (err) {
      console.error('Token verification error:', err.message);
      return res.status(403).json({ message: 'Token is not valid' });
    }

    req.user = user;
    next();
  });
};

module.exports = verifyToken;
