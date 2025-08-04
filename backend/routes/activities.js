const express = require('express');
const db = require('../config/database');
const { authenticateToken, requireAdmin, requireTeacher } = require('../middleware/auth');

const router = express.Router();

// 获取活动列表
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { page = 1, limit = 10, status, search, category } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = '';
    let params = [];

    // 构建查询条件
    const conditions = [];
    
    // 普通用户只能看到已发布的活动
    if (req.user.role !== 'admin') {
      conditions.push("status = 'published'");
    }
    
    if (status) {
      conditions.push('status = ?');
      params.push(status);
    }
    
    if (category) {
      conditions.push('category = ?');
      params.push(category);
    }
    
    if (search) {
      conditions.push('(title LIKE ? OR description LIKE ?)');
      params.push(`%${search}%`, `%${search}%`);
    }

    if (conditions.length > 0) {
      whereClause = 'WHERE ' + conditions.join(' AND ');
    }

    // 获取活动列表
    const activities = await db.all(
      `SELECT a.*, u.name as creator_name,
       (SELECT COUNT(*) FROM registrations r WHERE r.activity_id = a.id) as current_participants
       FROM activities a 
       LEFT JOIN users u ON a.created_by = u.id
       ${whereClause} 
       ORDER BY a.start_time DESC 
       LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), offset]
    );

    // 获取总数
    const total = await db.get(
      `SELECT COUNT(*) as count FROM activities a ${whereClause}`,
      params
    );

    res.json({
      activities,
      total: total.count,
      pagination: {
        current: parseInt(page),
        pageSize: parseInt(limit),
        total: total.count,
        pages: Math.ceil(total.count / limit)
      }
    });
  } catch (error) {
    console.error('获取活动列表错误:', error);
    res.status(500).json({ error: '获取活动列表失败' });
  }
});

// 获取单个活动详情
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const activityId = req.params.id;

    const activity = await db.get(
      `SELECT a.*, u.name as creator_name,
       (SELECT COUNT(*) FROM registrations r WHERE r.activity_id = a.id) as current_participants
       FROM activities a 
       LEFT JOIN users u ON a.created_by = u.id
       WHERE a.id = ?`,
      [activityId]
    );

    if (!activity) {
      return res.status(404).json({ error: '活动不存在' });
    }

    // 普通用户只能查看已发布的活动
    if (req.user.role !== 'admin' && activity.status !== 'published') {
      return res.status(403).json({ error: '活动未发布' });
    }

    // 获取报名列表（管理员可以看到）
    if (req.user.role === 'admin') {
      const registrations = await db.all(
        `SELECT r.*, u.name, u.department, u.title 
         FROM registrations r 
         JOIN users u ON r.user_id = u.id 
         WHERE r.activity_id = ?
         ORDER BY r.registration_time DESC`,
        [activityId]
      );
      activity.registrations = registrations;
    }

    // 检查当前用户是否已报名
    const userRegistration = await db.get(
      'SELECT * FROM registrations WHERE user_id = ? AND activity_id = ?',
      [req.user.id, activityId]
    );
    activity.isRegistered = !!userRegistration;
    activity.userRegistration = userRegistration;

    res.json(activity);
  } catch (error) {
    console.error('获取活动详情错误:', error);
    res.status(500).json({ error: '获取活动详情失败' });
  }
});

// 创建活动（管理员功能）
router.post('/', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const {
      title, description, category, start_time, end_time, location,
      instructor, max_participants, credits, status = 'draft',
      registration_deadline, requirements
    } = req.body;

    // 验证必填字段
    if (!title || !start_time || !end_time || !location) {
      return res.status(400).json({ error: '标题、开始时间、结束时间和地点不能为空' });
    }

    // 验证时间
    if (new Date(start_time) >= new Date(end_time)) {
      return res.status(400).json({ error: '开始时间必须早于结束时间' });
    }

    if (registration_deadline && new Date(registration_deadline) >= new Date(start_time)) {
      return res.status(400).json({ error: '报名截止时间必须早于活动开始时间' });
    }

    const result = await db.run(
      `INSERT INTO activities (
        title, description, category, start_time, end_time, location, instructor,
        max_participants, credits, status, registration_deadline, requirements, created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        title, description, category, start_time, end_time, location, instructor,
        max_participants, credits, status, registration_deadline, requirements, req.user.id
      ]
    );

    res.status(201).json({
      message: '活动创建成功',
      activityId: result.id
    });
  } catch (error) {
    console.error('创建活动错误:', error);
    res.status(500).json({ error: '创建活动失败' });
  }
});

// 更新活动（管理员功能）
router.put('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const activityId = req.params.id;
    const {
      title, description, category, start_time, end_time, location,
      instructor, max_participants, credits, status,
      registration_deadline, requirements
    } = req.body;

    // 检查活动是否存在
    const existingActivity = await db.get('SELECT id FROM activities WHERE id = ?', [activityId]);
    if (!existingActivity) {
      return res.status(404).json({ error: '活动不存在' });
    }

    // 验证时间
    if (start_time && end_time && new Date(start_time) >= new Date(end_time)) {
      return res.status(400).json({ error: '开始时间必须早于结束时间' });
    }

    await db.run(
      `UPDATE activities SET 
       title = COALESCE(?, title),
       description = COALESCE(?, description),
       category = COALESCE(?, category),
       start_time = COALESCE(?, start_time),
       end_time = COALESCE(?, end_time),
       location = COALESCE(?, location),
       instructor = COALESCE(?, instructor),
       max_participants = COALESCE(?, max_participants),
       credits = COALESCE(?, credits),
       status = COALESCE(?, status),
       registration_deadline = COALESCE(?, registration_deadline),
       requirements = COALESCE(?, requirements)
       WHERE id = ?`,
      [
        title, description, category, start_time, end_time, location, instructor,
        max_participants, credits, status, registration_deadline, requirements, activityId
      ]
    );

    res.json({ message: '活动更新成功' });
  } catch (error) {
    console.error('更新活动错误:', error);
    res.status(500).json({ error: '更新活动失败' });
  }
});

// 删除活动（管理员功能）
router.delete('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const activityId = req.params.id;

    // 检查活动是否存在
    const activity = await db.get('SELECT title FROM activities WHERE id = ?', [activityId]);
    if (!activity) {
      return res.status(404).json({ error: '活动不存在' });
    }

    // 检查是否有用户已报名
    const registrationCount = await db.get(
      'SELECT COUNT(*) as count FROM registrations WHERE activity_id = ?',
      [activityId]
    );

    if (registrationCount.count > 0) {
      return res.status(400).json({ error: '该活动已有用户报名，无法删除' });
    }

    await db.run('DELETE FROM activities WHERE id = ?', [activityId]);

    res.json({ message: `活动"${activity.title}"删除成功` });
  } catch (error) {
    console.error('删除活动错误:', error);
    res.status(500).json({ error: '删除活动失败' });
  }
});

// 更新活动状态（管理员功能）
router.put('/:id/status', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const activityId = req.params.id;
    const { status } = req.body;

    // 验证状态值
    const validStatuses = ['draft', 'published', 'ended'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: '无效的状态值' });
    }

    // 检查活动是否存在
    const activity = await db.get('SELECT id, title FROM activities WHERE id = ?', [activityId]);
    if (!activity) {
      return res.status(404).json({ error: '活动不存在' });
    }

    await db.run('UPDATE activities SET status = ? WHERE id = ?', [status, activityId]);

    res.json({ 
      message: `活动"${activity.title}"状态已更新为${status}`,
      status: status
    });
  } catch (error) {
    console.error('更新活动状态错误:', error);
    res.status(500).json({ error: '更新活动状态失败' });
  }
});

// 批量更新活动状态（管理员功能）
router.put('/batch/status', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { ids, status } = req.body;

    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ error: '请提供有效的活动ID列表' });
    }

    // 验证状态值
    const validStatuses = ['draft', 'published', 'ended'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: '无效的状态值' });
    }

    // 构建占位符字符串
    const placeholders = ids.map(() => '?').join(',');
    
    const result = await db.run(
      `UPDATE activities SET status = ? WHERE id IN (${placeholders})`,
      [status, ...ids]
    );

    res.json({ 
      message: `成功更新${result.changes}个活动的状态`,
      updatedCount: result.changes
    });
  } catch (error) {
    console.error('批量更新活动状态错误:', error);
    res.status(500).json({ error: '批量更新活动状态失败' });
  }
});

// 批量删除活动（管理员功能）
router.delete('/batch', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { ids } = req.body;

    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ error: '请提供有效的活动ID列表' });
    }

    // 检查是否有已报名的活动
    const placeholders = ids.map(() => '?').join(',');
    const registrationCheck = await db.all(
      `SELECT DISTINCT activity_id, COUNT(*) as count 
       FROM registrations 
       WHERE activity_id IN (${placeholders})
       GROUP BY activity_id`,
      ids
    );

    if (registrationCheck.length > 0) {
      const activityIds = registrationCheck.map(r => r.activity_id);
      return res.status(400).json({ 
        error: `活动ID ${activityIds.join(', ')} 已有用户报名，无法删除` 
      });
    }

    const result = await db.run(
      `DELETE FROM activities WHERE id IN (${placeholders})`,
      ids
    );

    res.json({ 
      message: `成功删除${result.changes}个活动`,
      deletedCount: result.changes
    });
  } catch (error) {
    console.error('批量删除活动错误:', error);
    res.status(500).json({ error: '批量删除活动失败' });
  }
});

// 获取活动统计信息
router.get('/statistics/overview', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { start_date, end_date } = req.query;
    
    // 构建时间过滤条件
    let dateFilter = '';
    let dateParams = [];
    if (start_date && end_date) {
      dateFilter = 'WHERE start_time >= ? AND start_time <= ?';
      dateParams = [start_date, end_date + ' 23:59:59'];
    }

    // 概览统计
    const overview = await db.get(`
      SELECT 
        COUNT(*) as totalActivities,
        COUNT(CASE WHEN status = 'published' THEN 1 END) as publishedActivities,
        COUNT(CASE WHEN status = 'ended' THEN 1 END) as endedActivities,
        COUNT(CASE WHEN status = 'draft' THEN 1 END) as draftActivities,
        SUM(CASE WHEN status != 'draft' THEN credits ELSE 0 END) as totalCredits,
        (SELECT COUNT(*) FROM registrations r 
         JOIN activities a ON r.activity_id = a.id 
         ${dateFilter.replace('start_time', 'a.start_time')}) as totalRegistrations,
        (SELECT AVG(reg_count) FROM (
          SELECT COUNT(*) as reg_count 
          FROM registrations r 
          JOIN activities a ON r.activity_id = a.id 
          ${dateFilter.replace('start_time', 'a.start_time')}
          GROUP BY a.id
        )) as averageParticipation
      FROM activities a ${dateFilter}
    `, dateParams);

    // 月度趋势数据
    const trendData = await db.all(`
      SELECT 
        strftime('%Y-%m', start_time) as period,
        COUNT(*) as activities,
        (SELECT COUNT(*) FROM registrations r WHERE r.activity_id IN (
          SELECT id FROM activities WHERE strftime('%Y-%m', start_time) = strftime('%Y-%m', a.start_time)
        )) as registrations
      FROM activities a
      WHERE start_time >= date('now', '-6 months')
      GROUP BY strftime('%Y-%m', start_time)
      ORDER BY period ASC
    `);

    // 周度趋势数据
    const weeklyTrendData = await db.all(`
      SELECT 
        '第' || strftime('%W', start_time) || '周' as period,
        COUNT(*) as activities,
        (SELECT COUNT(*) FROM registrations r WHERE r.activity_id IN (
          SELECT id FROM activities WHERE strftime('%W', start_time) = strftime('%W', a.start_time)
        )) as registrations
      FROM activities a
      WHERE start_time >= date('now', '-5 weeks')
      GROUP BY strftime('%W', start_time)
      ORDER BY strftime('%W', start_time) ASC
    `);

    // 活动状态分布
    const statusDistribution = await db.all(`
      SELECT 
        CASE 
          WHEN status = 'published' THEN '已发布'
          WHEN status = 'draft' THEN '草稿'
          WHEN status = 'ended' THEN '已结束'
          ELSE status
        END as name,
        COUNT(*) as value,
        CASE 
          WHEN status = 'published' THEN '#67C23A'
          WHEN status = 'draft' THEN '#E6A23C'
          WHEN status = 'ended' THEN '#909399'
          ELSE '#409EFF'
        END as color
      FROM activities a ${dateFilter}
      GROUP BY status
    `, dateParams);

    // 学分分布
    const creditsDistribution = await db.all(`
      SELECT 
        CASE 
          WHEN credits = 1 THEN '1学分'
          WHEN credits = 2 THEN '2学分'
          WHEN credits = 2.5 THEN '2.5学分'
          WHEN credits = 3 THEN '3学分'
          WHEN credits = 4 THEN '4学分'
          WHEN credits >= 5 THEN '5学分+'
          ELSE '其他'
        END as credits,
        COUNT(*) as count
      FROM activities a ${dateFilter}
      GROUP BY credits
      ORDER BY credits
    `, dateParams);

    // 热门活动排行
    const topActivities = await db.all(`
      SELECT 
        a.id,
        a.title,
        a.instructor,
        a.credits,
        a.start_time,
        COUNT(r.id) as registration_count,
        CASE 
          WHEN COUNT(r.id) > 0 THEN 
            ROUND(COUNT(CASE WHEN r.status = 'attended' THEN 1 END) * 100.0 / COUNT(r.id), 0)
          ELSE 0 
        END as attendance_rate
      FROM activities a
      LEFT JOIN registrations r ON a.id = r.activity_id
      ${dateFilter}
      GROUP BY a.id, a.title, a.instructor, a.credits, a.start_time
      ORDER BY registration_count DESC, attendance_rate DESC
      LIMIT 10
    `, dateParams);

    // 完成情况统计
    const completion = await db.get(`
      SELECT 
        COUNT(CASE WHEN status = 'ended' THEN 1 END) as completed,
        COUNT(CASE WHEN status = 'published' THEN 1 END) as ongoing,
        COUNT(CASE WHEN status = 'draft' THEN 1 END) as planned
      FROM activities a ${dateFilter}
    `, dateParams);

    res.json({
      overview: {
        totalActivities: overview.totalActivities || 0,
        totalRegistrations: overview.totalRegistrations || 0,
        averageParticipation: Math.round(overview.averageParticipation || 0),
        totalCredits: overview.totalCredits || 0
      },
      trendData: {
        monthly: trendData,
        weekly: weeklyTrendData
      },
      statusDistribution,
      creditsDistribution,
      topActivities,
      completion
    });
  } catch (error) {
    console.error('获取活动统计错误:', error);
    res.status(500).json({ error: '获取活动统计失败' });
  }
});

module.exports = router;