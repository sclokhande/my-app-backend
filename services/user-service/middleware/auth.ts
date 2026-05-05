import jwt from 'jsonwebtoken';
const JWT_SECRET = process.env.JWT_SECRET || 'supersecretkey123';

const verifyToken = (req, res, next) => {
  const token = req.headers['authorization'];
  if (!token) return res.status(403).json({ error: 'No token provided' });
  const bearerToken = token.split(' ')[1] || token;

  jwt.verify(bearerToken, JWT_SECRET, (err, decoded) => {
    if (err) return res.status(401).json({ error: 'Unauthorized!' });
    req.userId = decoded.userId;
    req.globalUserId = decoded.globalUserId;
    req.username = decoded.username;
    req.role = decoded.role;
    req.org_id = decoded.org_id;
    req.org_name = decoded.org_name;
    req.permissions = decoded.permissions || [];
    next();
  });
};

const verifyPermission = (requiredPerm) => {
  return (req, res, next) => {
    const requiredPerms = Array.isArray(requiredPerm) ? requiredPerm : [requiredPerm];
    const hasPerm = requiredPerms.some(p => req.permissions && req.permissions.includes(p));
    // If the user's DB role inherently contains at least one of these permissions, allow pass.
    if (!hasPerm) {
      return res.status(403).json({ error: `Requires strictly mapped one of [${requiredPerms.join(', ')}] permission.` });
    }
    next();
  };
};

export { verifyToken, verifyPermission };
