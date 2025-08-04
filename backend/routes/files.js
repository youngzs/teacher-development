const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('../config/database');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// 配置文件存储
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadPath = path.join(__dirname, '../uploads');
    
    // 确保上传目录存在
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    
    cb(null, uploadPath);
  },
  filename: function (req, file, cb) {
    // 生成唯一文件名: timestamp-random-originalname
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    const name = path.basename(file.originalname, ext);
    cb(null, `${uniqueSuffix}-${name}${ext}`);
  }
});

// 文件过滤器
const fileFilter = (req, file, cb) => {
  // 允许的文件类型
  const allowedTypes = /jpeg|jpg|png|gif|pdf|doc|docx|ppt|pptx|xls|xlsx|txt|zip|rar/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (mimetype && extname) {
    return cb(null, true);
  } else {
    cb(new Error('不支持的文件类型'));
  }
};

// 配置multer
const upload = multer({
  storage: storage,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024 // 10MB
  },
  fileFilter: fileFilter
});

// 单文件上传
router.post('/upload', authenticateToken, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: '请选择要上传的文件' });
    }

    const { related_type, related_id } = req.body;

    // 保存文件信息到数据库
    const result = await db.run(
      `INSERT INTO files (filename, original_name, file_path, file_size, mime_type, 
       related_type, related_id, uploaded_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.file.filename,
        req.file.originalname,
        req.file.path,
        req.file.size,
        req.file.mimetype,
        related_type,
        related_id,
        req.user.id
      ]
    );

    res.json({
      message: '文件上传成功',
      file: {
        id: result.id,
        filename: req.file.filename,
        originalName: req.file.originalname,
        size: req.file.size,
        mimeType: req.file.mimetype,
        url: `/api/files/${result.id}/download`
      }
    });
  } catch (error) {
    console.error('文件上传错误:', error);
    res.status(500).json({ error: '文件上传失败' });
  }
});

// 多文件上传
router.post('/upload-multiple', authenticateToken, upload.array('files', 5), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: '请选择要上传的文件' });
    }

    const { related_type, related_id } = req.body;
    const uploadedFiles = [];

    // 批量保存文件信息
    for (const file of req.files) {
      const result = await db.run(
        `INSERT INTO files (filename, original_name, file_path, file_size, mime_type, 
         related_type, related_id, uploaded_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          file.filename,
          file.originalname,
          file.path,
          file.size,
          file.mimetype,
          related_type,
          related_id,
          req.user.id
        ]
      );

      uploadedFiles.push({
        id: result.id,
        filename: file.filename,
        originalName: file.originalname,
        size: file.size,
        mimeType: file.mimetype,
        url: `/api/files/${result.id}/download`
      });
    }

    res.json({
      message: `成功上传 ${uploadedFiles.length} 个文件`,
      files: uploadedFiles
    });
  } catch (error) {
    console.error('批量文件上传错误:', error);
    res.status(500).json({ error: '文件上传失败' });
  }
});

// 获取文件列表
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { related_type, related_id, page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = '';
    let params = [];

    // 构建查询条件
    const conditions = [];
    
    if (related_type) {
      conditions.push('f.related_type = ?');
      params.push(related_type);
    }
    
    if (related_id) {
      conditions.push('f.related_id = ?');
      params.push(related_id);
    }

    // 普通用户只能看到自己上传的文件
    if (req.user.role !== 'admin') {
      conditions.push('f.uploaded_by = ?');
      params.push(req.user.id);
    }

    if (conditions.length > 0) {
      whereClause = 'WHERE ' + conditions.join(' AND ');
    }

    const files = await db.all(
      `SELECT f.*, u.name as uploader_name
       FROM files f
       LEFT JOIN users u ON f.uploaded_by = u.id
       ${whereClause}
       ORDER BY f.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), offset]
    );

    // 获取总数
    const total = await db.get(
      `SELECT COUNT(*) as count FROM files f ${whereClause}`,
      params
    );

    // 添加下载URL
    const filesWithUrl = files.map(file => ({
      ...file,
      url: `/api/files/${file.id}/download`
    }));

    res.json({
      files: filesWithUrl,
      pagination: {
        current: parseInt(page),
        pageSize: parseInt(limit),
        total: total.count,
        pages: Math.ceil(total.count / limit)
      }
    });
  } catch (error) {
    console.error('获取文件列表错误:', error);
    res.status(500).json({ error: '获取文件列表失败' });
  }
});

// 下载文件
router.get('/:id/download', authenticateToken, async (req, res) => {
  try {
    const fileId = req.params.id;

    const file = await db.get(
      'SELECT * FROM files WHERE id = ?',
      [fileId]
    );

    if (!file) {
      return res.status(404).json({ error: '文件不存在' });
    }

    // 检查文件权限（普通用户只能下载自己上传的文件）
    if (req.user.role !== 'admin' && file.uploaded_by !== req.user.id) {
      return res.status(403).json({ error: '权限不足' });
    }

    // 检查文件是否存在于磁盘
    if (!fs.existsSync(file.file_path)) {
      return res.status(404).json({ error: '文件已丢失' });
    }

    // 设置响应头
    res.set({
      'Content-Disposition': `attachment; filename="${encodeURIComponent(file.original_name)}"`,
      'Content-Type': file.mime_type || 'application/octet-stream'
    });

    // 发送文件
    res.sendFile(path.resolve(file.file_path));
  } catch (error) {
    console.error('文件下载错误:', error);
    res.status(500).json({ error: '文件下载失败' });
  }
});

// 获取文件信息
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const fileId = req.params.id;

    const file = await db.get(
      `SELECT f.*, u.name as uploader_name
       FROM files f
       LEFT JOIN users u ON f.uploaded_by = u.id
       WHERE f.id = ?`,
      [fileId]
    );

    if (!file) {
      return res.status(404).json({ error: '文件不存在' });
    }

    // 检查权限
    if (req.user.role !== 'admin' && file.uploaded_by !== req.user.id) {
      return res.status(403).json({ error: '权限不足' });
    }

    res.json({
      ...file,
      url: `/api/files/${file.id}/download`
    });
  } catch (error) {
    console.error('获取文件信息错误:', error);
    res.status(500).json({ error: '获取文件信息失败' });
  }
});

// 删除文件
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const fileId = req.params.id;

    const file = await db.get(
      'SELECT * FROM files WHERE id = ?',
      [fileId]
    );

    if (!file) {
      return res.status(404).json({ error: '文件不存在' });
    }

    // 检查权限（只能删除自己上传的文件，管理员可以删除任何文件）
    if (req.user.role !== 'admin' && file.uploaded_by !== req.user.id) {
      return res.status(403).json({ error: '权限不足' });
    }

    // 从数据库删除记录
    await db.run('DELETE FROM files WHERE id = ?', [fileId]);

    // 删除磁盘文件
    if (fs.existsSync(file.file_path)) {
      fs.unlinkSync(file.file_path);
    }

    res.json({ message: `文件"${file.original_name}"删除成功` });
  } catch (error) {
    console.error('删除文件错误:', error);
    res.status(500).json({ error: '删除文件失败' });
  }
});

// 获取文件统计信息（管理员功能）
router.get('/statistics/overview', authenticateToken, requireAdmin, async (req, res) => {
  try {
    // 文件类型统计
    const typeStats = await db.all(`
      SELECT 
        CASE 
          WHEN mime_type LIKE 'image/%' THEN '图片'
          WHEN mime_type LIKE 'application/pdf' THEN 'PDF'
          WHEN mime_type LIKE 'application/msword' OR mime_type LIKE 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' THEN 'Word文档'
          WHEN mime_type LIKE 'application/vnd.ms-powerpoint' OR mime_type LIKE 'application/vnd.openxmlformats-officedocument.presentationml.presentation' THEN 'PPT演示文稿'
          WHEN mime_type LIKE 'application/vnd.ms-excel' OR mime_type LIKE 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' THEN 'Excel表格'
          ELSE '其他'
        END as type,
        COUNT(*) as count,
        SUM(file_size) as total_size
      FROM files
      GROUP BY type
      ORDER BY count DESC
    `);

    // 存储空间使用统计
    const storageStats = await db.get(`
      SELECT 
        COUNT(*) as total_files,
        SUM(file_size) as total_size,
        AVG(file_size) as avg_size,
        MAX(file_size) as max_size
      FROM files
    `);

    // 最近上传的文件
    const recentFiles = await db.all(`
      SELECT f.original_name, f.file_size, f.created_at, u.name as uploader_name
      FROM files f
      LEFT JOIN users u ON f.uploaded_by = u.id
      ORDER BY f.created_at DESC
      LIMIT 10
    `);

    // 上传活跃用户
    const activeUploaders = await db.all(`
      SELECT u.name, u.department, COUNT(f.id) as file_count, SUM(f.file_size) as total_size
      FROM files f
      JOIN users u ON f.uploaded_by = u.id
      GROUP BY u.id, u.name, u.department
      ORDER BY file_count DESC
      LIMIT 10
    `);

    res.json({
      typeStats,
      storageStats,
      recentFiles,
      activeUploaders
    });
  } catch (error) {
    console.error('获取文件统计错误:', error);
    res.status(500).json({ error: '获取文件统计失败' });
  }
});

// 错误处理中间件
router.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: '文件大小超出限制' });
    }
    if (error.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({ error: '文件数量超出限制' });
    }
  }
  
  if (error.message === '不支持的文件类型') {
    return res.status(400).json({ error: '不支持的文件类型' });
  }

  next(error);
});

module.exports = router;