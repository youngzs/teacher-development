const express = require('express');
const db = require('../config/database');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// 用户报名活动
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { activity_id } = req.body;
    const user_id = req.user.id;

    if (!activity_id) {
      return res.status(400).json({ error: '活动ID不能为空' });
    }

    // 检查活动是否存在且已发布
    const activity = await db.get(
      'SELECT * FROM activities WHERE id = ? AND status = "published"',
      [activity_id]
    );

    if (!activity) {
      return res.status(404).json({ error: '活动不存在或未发布' });
    }

    // 检查是否已报名
    const existingRegistration = await db.get(
      'SELECT id FROM registrations WHERE user_id = ? AND activity_id = ?',
      [user_id, activity_id]
    );

    if (existingRegistration) {
      return res.status(409).json({ error: '您已报名该活动' });
    }

    // 检查报名截止时间
    if (activity.registration_deadline && new Date() > new Date(activity.registration_deadline)) {
      return res.status(400).json({ error: '报名时间已截止' });
    }

    // 检查活动是否已开始
    if (new Date() > new Date(activity.start_time)) {
      return res.status(400).json({ error: '活动已开始，无法报名' });
    }

    // 检查名额是否已满
    if (activity.max_participants) {
      const currentCount = await db.get(
        'SELECT COUNT(*) as count FROM registrations WHERE activity_id = ?',
        [activity_id]
      );

      if (currentCount.count >= activity.max_participants) {
        return res.status(400).json({ error: '活动名额已满' });
      }
    }

    // 创建报名记录
    const result = await db.run(
      'INSERT INTO registrations (user_id, activity_id) VALUES (?, ?)',
      [user_id, activity_id]
    );

    res.status(201).json({
      message: '报名成功',
      registrationId: result.id
    });
  } catch (error) {
    console.error('活动报名错误:', error);
    res.status(500).json({ error: '报名失败，请稍后重试' });
  }
});

// 取消报名
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const registrationId = req.params.id;
    const userId = req.user.id;

    // 检查报名记录是否存在且属于当前用户
    const registration = await db.get(
      `SELECT r.*, a.title, a.start_time 
       FROM registrations r 
       JOIN activities a ON r.activity_id = a.id
       WHERE r.id = ? AND r.user_id = ?`,
      [registrationId, userId]
    );

    if (!registration) {
      return res.status(404).json({ error: '报名记录不存在' });
    }

    // 检查活动是否已开始（已开始的活动不能取消报名）
    if (new Date() > new Date(registration.start_time)) {
      return res.status(400).json({ error: '活动已开始，无法取消报名' });
    }

    // 删除报名记录
    await db.run('DELETE FROM registrations WHERE id = ?', [registrationId]);

    res.json({ message: `已取消报名"${registration.title}"` });
  } catch (error) {
    console.error('取消报名错误:', error);
    res.status(500).json({ error: '取消报名失败' });
  }
});

// 获取用户的报名记录
router.get('/my', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const { status, page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = 'WHERE r.user_id = ?';
    let params = [userId];

    if (status) {
      whereClause += ' AND r.status = ?';
      params.push(status);
    }

    const registrations = await db.all(
      `SELECT r.*, a.title, a.description, a.start_time, a.end_time, 
       a.location, a.instructor, a.credits
       FROM registrations r 
       JOIN activities a ON r.activity_id = a.id
       ${whereClause}
       ORDER BY a.start_time DESC
       LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), offset]
    );

    // 获取总数
    const total = await db.get(
      `SELECT COUNT(*) as count FROM registrations r ${whereClause}`,
      params
    );

    res.json({
      registrations,
      pagination: {
        current: parseInt(page),
        pageSize: parseInt(limit),
        total: total.count,
        pages: Math.ceil(total.count / limit)
      }
    });
  } catch (error) {
    console.error('获取报名记录错误:', error);
    res.status(500).json({ error: '获取报名记录失败' });
  }
});

// 提交培训感想
router.put('/:id/feedback', authenticateToken, async (req, res) => {
  try {
    const registrationId = req.params.id;
    const userId = req.user.id;
    const { feedback } = req.body;

    if (!feedback || feedback.trim().length === 0) {
      return res.status(400).json({ error: '培训感想不能为空' });
    }

    // 检查报名记录是否存在且属于当前用户
    const registration = await db.get(
      `SELECT r.*, a.end_time 
       FROM registrations r 
       JOIN activities a ON r.activity_id = a.id
       WHERE r.id = ? AND r.user_id = ?`,
      [registrationId, userId]
    );

    if (!registration) {
      return res.status(404).json({ error: '报名记录不存在' });
    }

    // 检查活动是否已结束（只有结束的活动才能提交感想）
    if (new Date() < new Date(registration.end_time)) {
      return res.status(400).json({ error: '活动未结束，无法提交感想' });
    }

    // 更新培训感想
    await db.run(
      'UPDATE registrations SET feedback = ? WHERE id = ?',
      [feedback.trim(), registrationId]
    );

    res.json({ message: '培训感想提交成功' });
  } catch (error) {
    console.error('提交培训感想错误:', error);
    res.status(500).json({ error: '提交培训感想失败' });
  }
});

// 管理员更新参与状态
router.put('/:id/status', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const registrationId = req.params.id;
    const { status } = req.body;

    if (!status || !['registered', 'attended', 'absent'].includes(status)) {
      return res.status(400).json({ error: '状态值无效' });
    }

    // 检查报名记录是否存在
    const registration = await db.get(
      'SELECT id FROM registrations WHERE id = ?',
      [registrationId]
    );

    if (!registration) {
      return res.status(404).json({ error: '报名记录不存在' });
    }

    // 更新状态
    await db.run(
      'UPDATE registrations SET status = ? WHERE id = ?',
      [status, registrationId]
    );

    res.json({ message: '参与状态更新成功' });
  } catch (error) {
    console.error('更新参与状态错误:', error);
    res.status(500).json({ error: '更新参与状态失败' });
  }
});

// 获取活动的报名列表（管理员功能）
router.get('/activity/:activityId', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const activityId = req.params.activityId;
    const { status, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = 'WHERE r.activity_id = ?';
    let params = [activityId];

    if (status) {
      whereClause += ' AND r.status = ?';
      params.push(status);
    }

    const registrations = await db.all(
      `SELECT r.*, u.name, u.email, u.department, u.title
       FROM registrations r 
       JOIN users u ON r.user_id = u.id
       ${whereClause}
       ORDER BY r.registration_time DESC
       LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), offset]
    );

    // 获取总数
    const total = await db.get(
      `SELECT COUNT(*) as count FROM registrations r ${whereClause}`,
      params
    );

    // 获取活动信息
    const activity = await db.get(
      'SELECT title, max_participants FROM activities WHERE id = ?',
      [activityId]
    );

    res.json({
      activity,
      registrations,
      pagination: {
        current: parseInt(page),
        pageSize: parseInt(limit),
        total: total.count,
        pages: Math.ceil(total.count / limit)
      }
    });
  } catch (error) {
    console.error('获取报名列表错误:', error);
    res.status(500).json({ error: '获取报名列表失败' });
  }
});

// 导出报名数据（管理员功能）
router.get('/activity/:activityId/export', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const activityId = req.params.activityId;

    const registrations = await db.all(
      `SELECT 
        u.name as "姓名",
        u.department as "部门",
        u.title as "职称",
        u.email as "邮箱",
        r.status as "状态",
        datetime(r.registration_time, 'localtime') as "报名时间",
        r.feedback as "培训感想"
       FROM registrations r 
       JOIN users u ON r.user_id = u.id
       WHERE r.activity_id = ?
       ORDER BY r.registration_time DESC`,
      [activityId]
    );

    const activity = await db.get(
      'SELECT title FROM activities WHERE id = ?',
      [activityId]
    );

    if (!activity) {
      return res.status(404).json({ error: '活动不存在' });
    }

    // 转换状态显示
    const statusMap = {
      'registered': '已报名',
      'attended': '已参加',
      'absent': '缺席'
    };

    const exportData = registrations.map(item => ({
      ...item,
      状态: statusMap[item.状态] || item.状态
    }));

    res.json({
      filename: `${activity.title}-报名名单.csv`,
      data: exportData
    });
  } catch (error) {
    console.error('导出报名数据错误:', error);
    res.status(500).json({ error: '导出报名数据失败' });
  }
});

// 获取综合统计数据（管理员功能）
router.get('/statistics/overview', authenticateToken, requireAdmin, async (req, res) => {
  try {
    // 报名总数统计
    const totalRegistrations = await db.get(
      'SELECT COUNT(*) as count FROM registrations'
    );

    // 各状态报名统计
    const statusStats = await db.all(`
      SELECT status, COUNT(*) as count 
      FROM registrations 
      GROUP BY status
    `);

    // 月度报名趋势
    const monthlyRegistrations = await db.all(`
      SELECT 
        strftime('%Y-%m', registration_time) as month,
        COUNT(*) as count
      FROM registrations 
      WHERE registration_time >= date('now', '-12 months')
      GROUP BY strftime('%Y-%m', registration_time)
      ORDER BY month DESC
    `);

    // 部门参与统计
    const departmentParticipation = await db.all(`
      SELECT 
        u.department,
        COUNT(DISTINCT r.user_id) as unique_users,
        COUNT(r.id) as total_registrations,
        SUM(CASE WHEN r.status = 'attended' THEN a.credits ELSE 0 END) as total_credits
      FROM registrations r
      JOIN users u ON r.user_id = u.id
      JOIN activities a ON r.activity_id = a.id
      WHERE u.department IS NOT NULL
      GROUP BY u.department
      ORDER BY total_registrations DESC
    `);

    // 活动完成率统计
    const completionStats = await db.get(`
      SELECT 
        COUNT(CASE WHEN status = 'attended' THEN 1 END) as attended,
        COUNT(CASE WHEN status = 'absent' THEN 1 END) as absent,
        COUNT(CASE WHEN status = 'registered' THEN 1 END) as pending,
        COUNT(*) as total
      FROM registrations
    `);

    // 反馈提交率
    const feedbackStats = await db.get(`
      SELECT 
        COUNT(CASE WHEN feedback IS NOT NULL AND feedback != '' THEN 1 END) as with_feedback,
        COUNT(*) as total
      FROM registrations
    `);

    res.json({
      totalRegistrations: totalRegistrations.count,
      statusStats,
      monthlyRegistrations,
      departmentParticipation,
      completionRate: Math.round((completionStats.attended / completionStats.total) * 100),
      feedbackRate: Math.round((feedbackStats.with_feedback / feedbackStats.total) * 100),
      completionStats,
      feedbackStats
    });
  } catch (error) {
    console.error('获取综合统计错误:', error);
    res.status(500).json({ error: '获取综合统计失败' });
  }
});

// 获取所有报名记录（管理员功能）
router.get('/', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { 
      activity_title, 
      user_name, 
      status, 
      start_date, 
      end_date, 
      page = 1, 
      limit = 20 
    } = req.query;
    
    const offset = (page - 1) * limit;
    let whereClause = 'WHERE 1=1';
    const params = [];
    
    // 构建查询条件
    if (activity_title) {
      whereClause += ' AND a.title LIKE ?';
      params.push(`%${activity_title}%`);
    }
    
    if (user_name) {
      whereClause += ' AND u.name LIKE ?';
      params.push(`%${user_name}%`);
    }
    
    if (status) {
      whereClause += ' AND r.status = ?';
      params.push(status);
    }
    
    if (start_date && end_date) {
      whereClause += ' AND DATE(r.registration_time) BETWEEN ? AND ?';
      params.push(start_date, end_date);
    }
    
    // 获取报名列表
    const registrations = await db.all(
      `SELECT 
         r.*,
         u.name as user_name,
         u.username,
         u.email,
         u.department,
         u.title,
         a.title as activity_title,
         a.start_time as activity_start_time,
         a.location as activity_location,
         a.credits as activity_credits
       FROM registrations r
       JOIN users u ON r.user_id = u.id
       JOIN activities a ON r.activity_id = a.id
       ${whereClause}
       ORDER BY r.registration_time DESC
       LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), offset]
    );
    
    // 获取总数
    const total = await db.get(
      `SELECT COUNT(*) as count 
       FROM registrations r
       JOIN users u ON r.user_id = u.id
       JOIN activities a ON r.activity_id = a.id
       ${whereClause}`,
      params
    );
    
    res.json({
      registrations,
      total: total.count,
      pagination: {
        current: parseInt(page),
        pageSize: parseInt(limit),
        total: total.count,
        pages: Math.ceil(total.count / limit)
      }
    });
  } catch (error) {
    console.error('获取所有报名记录错误:', error);
    res.status(500).json({ error: '获取报名记录失败' });
  }
});

module.exports = router;