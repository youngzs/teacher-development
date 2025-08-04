const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const path = require('path');

const dbPath = path.join(__dirname, '../database.db');
const db = new sqlite3.Database(dbPath);

const initDatabase = () => {
  db.serialize(() => {
    // 创建用户表
    db.run(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username VARCHAR(50) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(100),
        department VARCHAR(100),
        title VARCHAR(50),
        role VARCHAR(20) NOT NULL CHECK (role IN ('teacher', 'admin')),
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 创建活动表
    db.run(`
      CREATE TABLE IF NOT EXISTS activities (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title VARCHAR(200) NOT NULL,
        description TEXT,
        start_time DATETIME NOT NULL,
        end_time DATETIME NOT NULL,
        location VARCHAR(200),
        instructor VARCHAR(100),
        max_participants INTEGER,
        credits INTEGER DEFAULT 0,
        status VARCHAR(20) DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'ended')),
        registration_deadline DATETIME,
        created_by INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (created_by) REFERENCES users(id)
      )
    `);

    // 创建报名表
    db.run(`
      CREATE TABLE IF NOT EXISTS registrations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        activity_id INTEGER NOT NULL,
        status VARCHAR(20) DEFAULT 'registered' CHECK (status IN ('registered', 'attended', 'absent')),
        registration_time DATETIME DEFAULT CURRENT_TIMESTAMP,
        feedback TEXT,
        FOREIGN KEY (user_id) REFERENCES users(id),
        FOREIGN KEY (activity_id) REFERENCES activities(id),
        UNIQUE(user_id, activity_id)
      )
    `);

    // 创建成果表
    db.run(`
      CREATE TABLE IF NOT EXISTS achievements (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        type VARCHAR(20) NOT NULL CHECK (type IN ('paper', 'lecture', 'project')),
        title VARCHAR(200) NOT NULL,
        description TEXT,
        credits INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
      )
    `);

    // 创建文件表
    db.run(`
      CREATE TABLE IF NOT EXISTS files (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        filename VARCHAR(255) NOT NULL,
        original_name VARCHAR(255) NOT NULL,
        file_path VARCHAR(500) NOT NULL,
        file_size INTEGER,
        mime_type VARCHAR(100),
        related_type VARCHAR(20) CHECK (related_type IN ('activity', 'registration', 'achievement')),
        related_id INTEGER,
        uploaded_by INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (uploaded_by) REFERENCES users(id)
      )
    `);

    // 插入默认管理员用户
    const adminPassword = bcrypt.hashSync('123456', 10);
    db.run(`
      INSERT OR IGNORE INTO users (username, password, name, email, department, title, role)
      VALUES ('admin', ?, '系统管理员', 'admin@university.edu', '教务处', '管理员', 'admin')
    `, [adminPassword]);

    // 插入默认教师用户
    const teacherPassword = bcrypt.hashSync('123456', 10);
    db.run(`
      INSERT OR IGNORE INTO users (username, password, name, email, department, title, role)
      VALUES ('teacher', ?, '张教授', 'teacher@university.edu', '计算机科学系', '副教授', 'teacher')
    `, [teacherPassword]);

    // 插入示例活动数据
    db.run(`
      INSERT OR IGNORE INTO activities (
        id, title, description, start_time, end_time, location, instructor, 
        max_participants, credits, status, registration_deadline, created_by
      ) VALUES 
      (1, '新时代教师教学能力提升研修班', 
       '深入学习新时代教育理念，提升教师教学能力和教学质量', 
       '2025-07-15 09:00:00', '2025-07-15 17:00:00', '教学楼A座301', '王教授', 
       50, 8, 'published', '2025-07-10 23:59:59', 1),
      (2, '教学信息化技术应用培训', 
       '学习最新的教学信息化技术，掌握智慧教室使用方法', 
       '2025-07-20 14:00:00', '2025-07-20 17:00:00', '智慧教室B205', '刘博士', 
       30, 4, 'published', '2025-07-18 23:59:59', 1),
      (3, '课程思政建设专题讲座', 
       '探讨如何在专业课教学中融入思政元素，实现育人目标', 
       '2025-07-25 09:00:00', '2025-07-25 12:00:00', '学术报告厅', '陈院长', 
       100, 4, 'published', '2025-07-22 23:59:59', 1)
    `);

    console.log('数据库初始化完成！');
    console.log('默认账号信息：');
    console.log('管理员: admin / 123456');
    console.log('教师: teacher / 123456');
  });
};

// 执行初始化
initDatabase();

db.close((err) => {
  if (err) {
    console.error('关闭数据库时出错:', err.message);
  } else {
    console.log('数据库连接已关闭');
  }
});