const jwt = require('jsonwebtoken');

const verifyToken = (req, res, next) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ message: 'Access denied. No token provided.' });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'supersecretkey');
    req.user = decoded;
    next();
  } catch (ex) {
    res.status(400).json({ message: 'Invalid token.' });
  }
};

const requireAuthor = (req, res, next) => {
  if (req.user && req.user.role === 'Author') {
    next();
  } else {
    res.status(403).json({ message: 'Access denied. Author privileges required.' });
  }
};

module.exports = { verifyToken, requireAuthor };
