const express = require('express');
const db = require('../config/database');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// 获取用户成果列表
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { page = 1, limit = 10, type, user_id } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = '';
    let params = [];

    // 构建查询条件
    const conditions = [];
    
    // 如果是管理员查询特定用户，或者普通用户查询自己的成果
    if (user_id && req.user.role === 'admin') {
      conditions.push('a.user_id = ?');
      params.push(user_id);
    } else {
      conditions.push('a.user_id = ?');
      params.push(req.user.id);
    }
    
    if (type) {
      conditions.push('a.type = ?');
      params.push(type);
    }

    if (conditions.length > 0) {
      whereClause = 'WHERE ' + conditions.join(' AND ');
    }

    // 获取成果列表
    const achievements = await db.all(
      `SELECT a.*, u.name as user_name, u.department
       FROM achievements a
       LEFT JOIN users u ON a.user_id = u.id
       ${whereClause}
       ORDER BY a.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), offset]
    );

    // 获取总数
    const total = await db.get(
      `SELECT COUNT(*) as count FROM achievements a ${whereClause}`,
      params
    );

    res.json({
      achievements,
      pagination: {
        current: parseInt(page),
        pageSize: parseInt(limit),
        total: total.count,
        pages: Math.ceil(total.count / limit)
      }
    });
  } catch (error) {
    console.error('获取成果列表错误:', error);
    res.status(500).json({ error: '获取成果列表失败' });
  }
});

// 获取单个成果详情
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const achievementId = req.params.id;

    const achievement = await db.get(
      `SELECT a.*, u.name as user_name, u.department
       FROM achievements a
       LEFT JOIN users u ON a.user_id = u.id
       WHERE a.id = ?`,
      [achievementId]
    );

    if (!achievement) {
      return res.status(404).json({ error: '成果不存在' });
    }

    // 普通用户只能查看自己的成果
    if (req.user.role !== 'admin' && achievement.user_id !== req.user.id) {
      return res.status(403).json({ error: '权限不足' });
    }

    res.json(achievement);
  } catch (error) {
    console.error('获取成果详情错误:', error);
    res.status(500).json({ error: '获取成果详情失败' });
  }
});

// 创建成果记录
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { type, title, description, credits = 0 } = req.body;
    const userId = req.user.id;

    // 验证必填字段
    if (!type || !title) {
      return res.status(400).json({ error: '成果类型和标题不能为空' });
    }

    // 验证成果类型
    const validTypes = ['paper', 'lecture', 'project'];
    if (!validTypes.includes(type)) {
      return res.status(400).json({ error: '成果类型无效' });
    }

    const result = await db.run(
      `INSERT INTO achievements (user_id, type, title, description, credits)
       VALUES (?, ?, ?, ?, ?)`,
      [userId, type, title, description, credits]
    );

    res.status(201).json({
      message: '成果记录创建成功',
      achievementId: result.id
    });
  } catch (error) {
    console.error('创建成果记录错误:', error);
    res.status(500).json({ error: '创建成果记录失败' });
  }
});

// 更新成果记录
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const achievementId = req.params.id;
    const { type, title, description, credits } = req.body;

    // 检查成果是否存在
    const existingAchievement = await db.get(
      'SELECT user_id FROM achievements WHERE id = ?',
      [achievementId]
    );

    if (!existingAchievement) {
      return res.status(404).json({ error: '成果不存在' });
    }

    // 普通用户只能修改自己的成果
    if (req.user.role !== 'admin' && existingAchievement.user_id !== req.user.id) {
      return res.status(403).json({ error: '权限不足' });
    }

    // 验证成果类型
    if (type) {
      const validTypes = ['paper', 'lecture', 'project'];
      if (!validTypes.includes(type)) {
        return res.status(400).json({ error: '成果类型无效' });
      }
    }

    await db.run(
      `UPDATE achievements SET 
       type = COALESCE(?, type),
       title = COALESCE(?, title),
       description = COALESCE(?, description),
       credits = COALESCE(?, credits)
       WHERE id = ?`,
      [type, title, description, credits, achievementId]
    );

    res.json({ message: '成果记录更新成功' });
  } catch (error) {
    console.error('更新成果记录错误:', error);
    res.status(500).json({ error: '更新成果记录失败' });
  }
});

// 删除成果记录
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const achievementId = req.params.id;

    // 检查成果是否存在
    const achievement = await db.get(
      'SELECT user_id, title FROM achievements WHERE id = ?',
      [achievementId]
    );

    if (!achievement) {
      return res.status(404).json({ error: '成果不存在' });
    }

    // 普通用户只能删除自己的成果
    if (req.user.role !== 'admin' && achievement.user_id !== req.user.id) {
      return res.status(403).json({ error: '权限不足' });
    }

    await db.run('DELETE FROM achievements WHERE id = ?', [achievementId]);

    res.json({ message: `成果"${achievement.title}"删除成功` });
  } catch (error) {
    console.error('删除成果记录错误:', error);
    res.status(500).json({ error: '删除成果记录失败' });
  }
});

// 获取用户学分统计
router.get('/credits/summary', authenticateToken, async (req, res) => {
  try {
    const { user_id } = req.query;
    let targetUserId = req.user.id;

    // 管理员可以查询任意用户的学分统计
    if (user_id && req.user.role === 'admin') {
      targetUserId = user_id;
    }

    // 从活动报名获得的学分
    const activityCredits = await db.all(
      `SELECT 
        a.title,
        a.credits,
        datetime(a.end_time, 'localtime') as date,
        'activity' as source
       FROM registrations r
       JOIN activities a ON r.activity_id = a.id
       WHERE r.user_id = ? AND r.status = 'attended'
       ORDER BY a.end_time DESC`,
      [targetUserId]
    );

    // 从成果记录获得的学分
    const achievementCredits = await db.all(
      `SELECT 
        title,
        credits,
        datetime(created_at, 'localtime') as date,
        type as source
       FROM achievements
       WHERE user_id = ? AND credits > 0
       ORDER BY created_at DESC`,
      [targetUserId]
    );

    // 按类型统计学分
    const creditsByType = await db.all(
      `SELECT 
        '活动' as type,
        COALESCE(SUM(a.credits), 0) as total_credits,
        COUNT(*) as count
       FROM registrations r
       JOIN activities a ON r.activity_id = a.id
       WHERE r.user_id = ? AND r.status = 'attended'
       UNION ALL
       SELECT 
        CASE 
          WHEN type = 'paper' THEN '论文'
          WHEN type = 'lecture' THEN '讲座'
          WHEN type = 'project' THEN '项目'
          ELSE type
        END as type,
        COALESCE(SUM(credits), 0) as total_credits,
        COUNT(*) as count
       FROM achievements
       WHERE user_id = ? AND credits > 0
       GROUP BY type`,
      [targetUserId, targetUserId]
    );

    // 总学分统计
    const totalCredits = await db.get(
      `SELECT 
        (SELECT COALESCE(SUM(a.credits), 0) 
         FROM registrations r
         JOIN activities a ON r.activity_id = a.id
         WHERE r.user_id = ? AND r.status = 'attended') +
        (SELECT COALESCE(SUM(credits), 0) 
         FROM achievements
         WHERE user_id = ? AND credits > 0) as total_credits`,
      [targetUserId, targetUserId]
    );

    // 月度学分趋势
    const monthlyTrend = await db.all(
      `SELECT 
        strftime('%Y-%m', date) as month,
        SUM(credits) as credits
       FROM (
         SELECT a.credits, a.end_time as date
         FROM registrations r
         JOIN activities a ON r.activity_id = a.id
         WHERE r.user_id = ? AND r.status = 'attended'
         UNION ALL
         SELECT credits, created_at as date
         FROM achievements
         WHERE user_id = ? AND credits > 0
       )
       WHERE date >= date('now', '-12 months')
       GROUP BY strftime('%Y-%m', date)
       ORDER BY month DESC`,
      [targetUserId, targetUserId]
    );

    res.json({
      totalCredits: totalCredits.total_credits || 0,
      activityCredits,
      achievementCredits,
      creditsByType,
      monthlyTrend
    });
  } catch (error) {
    console.error('获取学分统计错误:', error);
    res.status(500).json({ error: '获取学分统计失败' });
  }
});

// 获取成果统计（管理员功能）
router.get('/statistics/overview', authenticateToken, requireAdmin, async (req, res) => {
  try {
    // 按类型统计成果
    const typeStats = await db.all(`
      SELECT 
        CASE 
          WHEN type = 'paper' THEN '论文'
          WHEN type = 'lecture' THEN '讲座'
          WHEN type = 'project' THEN '项目'
          ELSE type
        END as type,
        COUNT(*) as count,
        SUM(credits) as total_credits
      FROM achievements
      GROUP BY type
      ORDER BY count DESC
    `);

    // 按部门统计成果
    const departmentStats = await db.all(`
      SELECT 
        u.department,
        COUNT(a.id) as achievement_count,
        SUM(a.credits) as total_credits
      FROM achievements a
      JOIN users u ON a.user_id = u.id
      WHERE u.department IS NOT NULL
      GROUP BY u.department
      ORDER BY achievement_count DESC
      LIMIT 10
    `);

    // 月度成果趋势
    const monthlyStats = await db.all(`
      SELECT 
        strftime('%Y-%m', created_at) as month,
        COUNT(*) as count
      FROM achievements
      WHERE created_at >= date('now', '-12 months')
      GROUP BY strftime('%Y-%m', created_at)
      ORDER BY month DESC
    `);

    // 高产用户排行
    const topUsers = await db.all(`
      SELECT 
        u.name,
        u.department,
        COUNT(a.id) as achievement_count,
        SUM(a.credits) as total_credits
      FROM achievements a
      JOIN users u ON a.user_id = u.id
      GROUP BY u.id, u.name, u.department
      ORDER BY achievement_count DESC
      LIMIT 10
    `);

    res.json({
      typeStats,
      departmentStats,
      monthlyStats,
      topUsers
    });
  } catch (error) {
    console.error('获取成果统计错误:', error);
    res.status(500).json({ error: '获取成果统计失败' });
  }
});

module.exports = router;