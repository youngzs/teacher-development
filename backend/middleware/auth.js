const jwt = require('jsonwebtoken');
const db = require('../config/database');

// JWT认证中间件
const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ error: '访问令牌缺失' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // 从数据库验证用户是否存在
    const user = await db.get(
      'SELECT id, username, name, role FROM users WHERE id = ?',
      [decoded.userId]
    );

    if (!user) {
      return res.status(401).json({ error: '用户不存在' });
    }

    req.user = user; // 将用户信息添加到请求对象
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: '令牌已过期' });
    } else if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: '令牌无效' });
    } else {
      console.error('JWT验证错误:', error);
      return res.status(500).json({ error: '令牌验证失败' });
    }
  }
};

// 角色权限中间件
const requireRole = (roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: '用户未认证' });
    }

    const userRole = req.user.role;
    const allowedRoles = Array.isArray(roles) ? roles : [roles];

    if (!allowedRoles.includes(userRole)) {
      return res.status(403).json({ error: '权限不足' });
    }

    next();
  };
};

// 管理员权限中间件
const requireAdmin = requireRole('admin');

// 教师权限中间件（教师和管理员都可以访问）
const requireTeacher = requireRole(['teacher', 'admin']);

module.exports = {
  authenticateToken,
  requireRole,
  requireAdmin,
  requireTeacher
};