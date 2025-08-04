const express = require('express');
const db = require('../config/database');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// 获取当前用户信息
router.get('/profile', authenticateToken, async (req, res) => {
  try {
    const user = await db.get(
      `SELECT id, username, name, email, department, title, role, created_at 
       FROM users WHERE id = ?`,
      [req.user.id]
    );

    if (!user) {
      return res.status(404).json({ error: '用户不存在' });
    }

    res.json(user);
  } catch (error) {
    console.error('获取用户信息错误:', error);
    res.status(500).json({ error: '获取用户信息失败' });
  }
});

// 更新用户信息
router.put('/profile', authenticateToken, async (req, res) => {
  try {
    const { name, email, department, title } = req.body;
    const userId = req.user.id;

    if (!name) {
      return res.status(400).json({ error: '姓名不能为空' });
    }

    await db.run(
      `UPDATE users SET name = ?, email = ?, department = ?, title = ? 
       WHERE id = ?`,
      [name, email, department, title, userId]
    );

    res.json({ message: '用户信息更新成功' });
  } catch (error) {
    console.error('更新用户信息错误:', error);
    res.status(500).json({ error: '更新用户信息失败' });
  }
});

// 获取用户列表（管理员功能）
router.get('/', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 10, role, department, search } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = '';
    let params = [];

    // 构建查询条件
    const conditions = [];
    if (role) {
      conditions.push('role = ?');
      params.push(role);
    }
    if (department) {
      conditions.push('department LIKE ?');
      params.push(`%${department}%`);
    }
    if (search) {
      conditions.push('(name LIKE ? OR username LIKE ? OR email LIKE ?)');
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    if (conditions.length > 0) {
      whereClause = 'WHERE ' + conditions.join(' AND ');
    }

    // 获取用户列表，包含活动参与统计
    const users = await db.all(
      `SELECT u.id, u.username, u.name, u.email, u.department, u.title, u.role, u.created_at,
       (SELECT COUNT(*) FROM registrations r WHERE r.user_id = u.id) as activity_count,
       (SELECT SUM(a.credits) FROM registrations r JOIN activities a ON r.activity_id = a.id WHERE r.user_id = u.id) as total_credits
       FROM users u ${whereClause} 
       ORDER BY u.created_at DESC 
       LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), offset]
    );

    // 获取总数
    const total = await db.get(
      `SELECT COUNT(*) as count FROM users ${whereClause}`,
      params
    );

    res.json({
      users,
      total: total.count,
      pagination: {
        current: parseInt(page),
        pageSize: parseInt(limit),
        total: total.count,
        pages: Math.ceil(total.count / limit)
      }
    });
  } catch (error) {
    console.error('获取用户列表错误:', error);
    res.status(500).json({ error: '获取用户列表失败' });
  }
});

// 获取用户统计信息
router.get('/statistics/overview', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { start_date, end_date, role, department } = req.query;
    
    // 构建过滤条件
    let userFilter = '';
    let filterParams = [];
    const conditions = [];
    
    if (role) {
      conditions.push('role = ?');
      filterParams.push(role);
    }
    if (department) {
      conditions.push('department = ?');
      filterParams.push(department);
    }
    
    if (conditions.length > 0) {
      userFilter = 'WHERE ' + conditions.join(' AND ');
    }

    // 概览统计
    const overview = await db.get(`
      SELECT 
        COUNT(*) as totalUsers,
        COUNT(CASE WHEN role = 'teacher' THEN 1 END) as teacherCount,
        COUNT(CASE WHEN role = 'admin' THEN 1 END) as adminCount,
        (SELECT COUNT(DISTINCT r.user_id) FROM registrations r 
         JOIN users u ON r.user_id = u.id 
         WHERE r.registration_time >= date('now', '-30 days') 
         ${userFilter.replace('WHERE', 'AND')}) as activeUsers,
        (SELECT AVG(user_credits) FROM (
          SELECT SUM(a.credits) as user_credits 
          FROM registrations r 
          JOIN activities a ON r.activity_id = a.id 
          JOIN users u ON r.user_id = u.id
          WHERE r.status = 'attended' ${userFilter.replace('WHERE', 'AND')}
          GROUP BY r.user_id
        )) as averageCredits,
        COUNT(CASE WHEN date(created_at) >= date('now', 'start of month') THEN 1 END) as newUsers
      FROM users u ${userFilter}
    `, filterParams);

    // 用户增长趋势（月度）
    const monthlyTrend = await db.all(`
      SELECT 
        strftime('%Y-%m', created_at) as period,
        COUNT(*) as newUsers,
        (SELECT COUNT(DISTINCT r.user_id) FROM registrations r 
         JOIN users u2 ON r.user_id = u2.id
         WHERE strftime('%Y-%m', r.registration_time) = strftime('%Y-%m', u.created_at)) as activeUsers
      FROM users u
      WHERE created_at >= date('now', '-6 months') ${userFilter.replace('WHERE', 'AND')}
      GROUP BY strftime('%Y-%m', created_at)
      ORDER BY period ASC
    `, filterParams);

    // 用户增长趋势（周度）
    const weeklyTrend = await db.all(`
      SELECT 
        '第' || strftime('%W', created_at) || '周' as period,
        COUNT(*) as newUsers,
        (SELECT COUNT(DISTINCT r.user_id) FROM registrations r 
         JOIN users u2 ON r.user_id = u2.id
         WHERE strftime('%W', r.registration_time) = strftime('%W', u.created_at)) as activeUsers
      FROM users u
      WHERE created_at >= date('now', '-5 weeks') ${userFilter.replace('WHERE', 'AND')}
      GROUP BY strftime('%W', created_at)
      ORDER BY strftime('%W', created_at) ASC
    `, filterParams);

    // 角色分布
    const roleDistribution = await db.all(`
      SELECT 
        CASE 
          WHEN role = 'teacher' THEN '教师'
          WHEN role = 'admin' THEN '管理员'
          ELSE role
        END as name,
        COUNT(*) as value,
        CASE 
          WHEN role = 'teacher' THEN '#409EFF'
          WHEN role = 'admin' THEN '#67C23A'
          ELSE '#909399'
        END as color
      FROM users u ${userFilter}
      GROUP BY role
    `, filterParams);

    // 部门分布
    const departmentDistribution = await db.all(`
      SELECT 
        COALESCE(department, '未分配') as department,
        COUNT(*) as count
      FROM users u ${userFilter}
      GROUP BY department
      ORDER BY count DESC
      LIMIT 10
    `, filterParams);

    // 学分获得分布
    const creditsDistribution = await db.all(`
      SELECT 
        CASE 
          WHEN total_credits = 0 THEN '0学分'
          WHEN total_credits > 0 AND total_credits <= 5 THEN '0-5学分'
          WHEN total_credits > 5 AND total_credits <= 10 THEN '5-10学分'
          WHEN total_credits > 10 AND total_credits <= 15 THEN '10-15学分'
          WHEN total_credits > 15 AND total_credits <= 20 THEN '15-20学分'
          WHEN total_credits > 20 AND total_credits <= 30 THEN '20-30学分'
          WHEN total_credits > 30 THEN '30学分以上'
          ELSE '未知'
        END as range,
        COUNT(*) as count
      FROM (
        SELECT 
          u.id,
          COALESCE(SUM(CASE WHEN r.status = 'attended' THEN a.credits ELSE 0 END), 0) as total_credits
        FROM users u
        LEFT JOIN registrations r ON u.id = r.user_id
        LEFT JOIN activities a ON r.activity_id = a.id
        ${userFilter}
        GROUP BY u.id
      ) user_credits
      GROUP BY range
      ORDER BY 
        CASE range
          WHEN '0学分' THEN 1
          WHEN '0-5学分' THEN 2
          WHEN '5-10学分' THEN 3
          WHEN '10-15学分' THEN 4
          WHEN '15-20学分' THEN 5
          WHEN '20-30学分' THEN 6
          WHEN '30学分以上' THEN 7
          ELSE 8
        END
    `, filterParams);

    // 活跃用户排行
    const topUsers = await db.all(`
      SELECT 
        u.id,
        u.name,
        u.username,
        u.department,
        u.title,
        COUNT(r.id) as activity_count,
        SUM(CASE WHEN r.status = 'attended' THEN a.credits ELSE 0 END) as total_credits,
        CASE 
          WHEN COUNT(r.id) > 0 THEN 
            ROUND(COUNT(CASE WHEN r.status = 'attended' THEN 1 END) * 100.0 / COUNT(r.id), 0)
          ELSE 0 
        END as completion_rate,
        MAX(r.registration_time) as last_activity
      FROM users u
      LEFT JOIN registrations r ON u.id = r.user_id
      LEFT JOIN activities a ON r.activity_id = a.id
      ${userFilter}
      GROUP BY u.id, u.name, u.username, u.department, u.title
      HAVING activity_count > 0
      ORDER BY activity_count DESC, total_credits DESC
      LIMIT 10
    `, filterParams);

    // 用户活跃度分析
    const activityStats = await db.get(`
      SELECT 
        COUNT(CASE WHEN monthly_activities >= 5 THEN 1 END) as highActive,
        COUNT(CASE WHEN monthly_activities >= 2 AND monthly_activities < 5 THEN 1 END) as mediumActive,
        COUNT(CASE WHEN monthly_activities >= 0 AND monthly_activities < 2 THEN 1 END) as lowActive
      FROM (
        SELECT 
          u.id,
          COUNT(CASE WHEN r.registration_time >= date('now', '-30 days') THEN 1 END) as monthly_activities
        FROM users u
        LEFT JOIN registrations r ON u.id = r.user_id
        ${userFilter}
        GROUP BY u.id
      ) user_activity
    `, filterParams);

    res.json({
      overview: {
        totalUsers: overview.totalUsers || 0,
        activeUsers: overview.activeUsers || 0,
        averageCredits: Math.round((overview.averageCredits || 0) * 10) / 10,
        newUsers: overview.newUsers || 0
      },
      trendData: {
        monthly: monthlyTrend,
        weekly: weeklyTrend
      },
      roleDistribution,
      departmentDistribution,
      creditsDistribution,
      topUsers,
      activityStats: {
        highActive: activityStats.highActive || 0,
        mediumActive: activityStats.mediumActive || 0,
        lowActive: activityStats.lowActive || 0
      }
    });
  } catch (error) {
    console.error('获取用户统计错误:', error);
    res.status(500).json({ error: '获取用户统计失败' });
  }
});

// 保持原有的简单统计API以兼容性
router.get('/stats', authenticateToken, requireAdmin, async (req, res) => {
  try {
    // 获取用户总数统计
    const userStats = await db.all(`
      SELECT role, COUNT(*) as count 
      FROM users 
      GROUP BY role
    `);

    // 获取各部门教师数量
    const departmentStats = await db.all(`
      SELECT department, COUNT(*) as count 
      FROM users 
      WHERE role = 'teacher' AND department IS NOT NULL
      GROUP BY department
      ORDER BY count DESC
    `);

    // 最近注册的用户
    const recentUsers = await db.all(`
      SELECT name, role, department, created_at 
      FROM users 
      ORDER BY created_at DESC 
      LIMIT 5
    `);

    res.json({
      userStats,
      departmentStats,
      recentUsers
    });
  } catch (error) {
    console.error('获取用户统计错误:', error);
    res.status(500).json({ error: '获取用户统计失败' });
  }
});

// 创建用户（管理员功能）
router.post('/', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { username, password, name, email, department, title, role = 'teacher' } = req.body;

    // 验证必填字段
    if (!username || !password || !name) {
      return res.status(400).json({ error: '用户名、密码和姓名不能为空' });
    }

    // 检查用户名是否已存在
    const existingUser = await db.get('SELECT id FROM users WHERE username = ?', [username]);
    if (existingUser) {
      return res.status(400).json({ error: '用户名已存在' });
    }

    // 密码加密
    const bcrypt = require('bcryptjs');
    const hashedPassword = await bcrypt.hash(password, 10);

    const result = await db.run(
      `INSERT INTO users (username, password, name, email, department, title, role) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [username, hashedPassword, name, email, department, title, role]
    );

    res.status(201).json({
      message: '用户创建成功',
      userId: result.id
    });
  } catch (error) {
    console.error('创建用户错误:', error);
    res.status(500).json({ error: '创建用户失败' });
  }
});

// 更新用户信息（管理员功能）
router.put('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const userId = req.params.id;
    const { name, email, department, title, role } = req.body;

    // 检查用户是否存在
    const user = await db.get('SELECT id FROM users WHERE id = ?', [userId]);
    if (!user) {
      return res.status(404).json({ error: '用户不存在' });
    }

    // 不能修改自己的角色
    if (parseInt(userId) === req.user.id && role && role !== req.user.role) {
      return res.status(400).json({ error: '不能修改自己的角色' });
    }

    await db.run(
      `UPDATE users SET 
       name = COALESCE(?, name),
       email = COALESCE(?, email),
       department = COALESCE(?, department),
       title = COALESCE(?, title),
       role = COALESCE(?, role)
       WHERE id = ?`,
      [name, email, department, title, role, userId]
    );

    res.json({ message: '用户信息更新成功' });
  } catch (error) {
    console.error('更新用户信息错误:', error);
    res.status(500).json({ error: '更新用户信息失败' });
  }
});

// 重置用户密码（管理员功能）
router.put('/:id/password', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const userId = req.params.id;
    const { newPassword } = req.body;

    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ error: '新密码长度不能少于6位' });
    }

    // 检查用户是否存在
    const user = await db.get('SELECT id, name FROM users WHERE id = ?', [userId]);
    if (!user) {
      return res.status(404).json({ error: '用户不存在' });
    }

    // 密码加密
    const bcrypt = require('bcryptjs');
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await db.run('UPDATE users SET password = ? WHERE id = ?', [hashedPassword, userId]);

    res.json({ message: `用户 ${user.name} 密码重置成功` });
  } catch (error) {
    console.error('重置密码错误:', error);
    res.status(500).json({ error: '重置密码失败' });
  }
});

// 批量删除用户（管理员功能）
router.delete('/batch', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { ids } = req.body;

    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ error: '请提供有效的用户ID列表' });
    }

    // 不能删除自己
    if (ids.includes(req.user.id)) {
      return res.status(400).json({ error: '不能删除自己的账号' });
    }

    // 检查是否有用户参与了活动
    const placeholders = ids.map(() => '?').join(',');
    const registrationCheck = await db.all(
      `SELECT DISTINCT user_id, COUNT(*) as count 
       FROM registrations 
       WHERE user_id IN (${placeholders})
       GROUP BY user_id`,
      ids
    );

    if (registrationCheck.length > 0) {
      const userIds = registrationCheck.map(r => r.user_id);
      return res.status(400).json({ 
        error: `用户ID ${userIds.join(', ')} 已参与活动，无法删除` 
      });
    }

    const result = await db.run(
      `DELETE FROM users WHERE id IN (${placeholders})`,
      ids
    );

    res.json({ 
      message: `成功删除${result.changes}个用户`,
      deletedCount: result.changes
    });
  } catch (error) {
    console.error('批量删除用户错误:', error);
    res.status(500).json({ error: '批量删除用户失败' });
  }
});

// 删除用户（管理员功能）
router.delete('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const userId = req.params.id;

    // 不能删除自己
    if (parseInt(userId) === req.user.id) {
      return res.status(400).json({ error: '不能删除自己的账号' });
    }

    // 检查用户是否存在
    const user = await db.get('SELECT id, name FROM users WHERE id = ?', [userId]);
    if (!user) {
      return res.status(404).json({ error: '用户不存在' });
    }

    // 检查用户是否参与了活动
    const registrationCount = await db.get(
      'SELECT COUNT(*) as count FROM registrations WHERE user_id = ?',
      [userId]
    );

    if (registrationCount.count > 0) {
      return res.status(400).json({ error: '该用户已参与活动，无法删除' });
    }

    // 删除用户
    await db.run('DELETE FROM users WHERE id = ?', [userId]);

    res.json({ message: `用户 ${user.name} 删除成功` });
  } catch (error) {
    console.error('删除用户错误:', error);
    res.status(500).json({ error: '删除用户失败' });
  }
});

module.exports = router;