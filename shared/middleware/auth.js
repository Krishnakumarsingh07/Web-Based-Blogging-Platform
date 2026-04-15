const jwt = require('jsonwebtoken');

const verifyToken = (req, res, next) => {
  try {
    const authHeader = req.header('Authorization');
    
    if (!authHeader) {
      return res.status(401).json({ message: 'Access denied. No token provided.' });
    }
    
    const token = authHeader.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ message: 'Access denied. Invalid token format.' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'supersecretkey');
    
    if (!decoded || !decoded.id) {
      return res.status(400).json({ message: 'Invalid token structure.' });
    }
    
    req.user = decoded;
    next();
  } catch (ex) {
    if (ex instanceof jwt.TokenExpiredError) {
      return res.status(401).json({ message: 'Token has expired.' });
    }
    if (ex instanceof jwt.JsonWebTokenError) {
      return res.status(400).json({ message: 'Invalid token.' });
    }
    res.status(400).json({ message: 'Token verification failed.' });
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
