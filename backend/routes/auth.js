const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// 用户登录
router.post('/login', async (req, res) => {
  try {
    const { username, password, role } = req.body;

    // 验证输入
    if (!username || !password || !role) {
      return res.status(400).json({ error: '用户名、密码和角色不能为空' });
    }

    // 查找用户
    const user = await db.get(
      'SELECT * FROM users WHERE username = ? AND role = ?',
      [username, role]
    );

    if (!user) {
      return res.status(401).json({ error: '用户名、密码或角色错误' });
    }

    // 验证密码
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({ error: '用户名、密码或角色错误' });
    }

    // 生成JWT令牌
    const token = jwt.sign(
      { 
        userId: user.id,
        username: user.username,
        role: user.role 
      },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    // 返回用户信息（不包含密码）
    const { password: _, ...userInfo } = user;
    
    res.json({
      message: '登录成功',
      token,
      user: userInfo
    });

  } catch (error) {
    console.error('登录错误:', error);
    res.status(500).json({ error: '登录失败，请稍后重试' });
  }
});

// 用户注册（管理员功能）
router.post('/register', authenticateToken, async (req, res) => {
  try {
    // 只有管理员可以注册新用户
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: '权限不足' });
    }

    const { username, password, name, email, department, title, role } = req.body;

    // 验证必填字段
    if (!username || !password || !name || !role) {
      return res.status(400).json({ error: '用户名、密码、姓名和角色不能为空' });
    }

    // 检查用户名是否已存在
    const existingUser = await db.get(
      'SELECT id FROM users WHERE username = ?',
      [username]
    );

    if (existingUser) {
      return res.status(409).json({ error: '用户名已存在' });
    }

    // 加密密码
    const hashedPassword = await bcrypt.hash(password, 10);

    // 插入新用户
    const result = await db.run(
      `INSERT INTO users (username, password, name, email, department, title, role)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [username, hashedPassword, name, email, department, title, role]
    );

    res.status(201).json({
      message: '用户注册成功',
      userId: result.id
    });

  } catch (error) {
    console.error('注册错误:', error);
    res.status(500).json({ error: '注册失败，请稍后重试' });
  }
});

// 验证令牌
router.get('/verify', authenticateToken, (req, res) => {
  res.json({
    message: '令牌有效',
    user: req.user
  });
});

// 用户登出（前端清除token即可，这里可以做一些日志记录）
router.post('/logout', authenticateToken, (req, res) => {
  res.json({ message: '登出成功' });
});

// 修改密码
router.put('/change-password', authenticateToken, async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;
    const userId = req.user.id;

    if (!oldPassword || !newPassword) {
      return res.status(400).json({ error: '旧密码和新密码不能为空' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ error: '新密码长度不能少于6位' });
    }

    // 获取用户当前密码
    const user = await db.get('SELECT password FROM users WHERE id = ?', [userId]);
    
    // 验证旧密码
    const isValidOldPassword = await bcrypt.compare(oldPassword, user.password);
    if (!isValidOldPassword) {
      return res.status(400).json({ error: '旧密码错误' });
    }

    // 加密新密码
    const hashedNewPassword = await bcrypt.hash(newPassword, 10);

    // 更新密码
    await db.run(
      'UPDATE users SET password = ? WHERE id = ?',
      [hashedNewPassword, userId]
    );

    res.json({ message: '密码修改成功' });

  } catch (error) {
    console.error('修改密码错误:', error);
    res.status(500).json({ error: '修改密码失败，请稍后重试' });
  }
});

module.exports = router;