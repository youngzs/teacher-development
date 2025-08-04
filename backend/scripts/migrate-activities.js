const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, '../database.db');
const db = new sqlite3.Database(dbPath);

const migrateActivities = () => {
  console.log('开始迁移活动表...');
  
  db.serialize(() => {
    // 检查是否已存在category字段
    db.all("PRAGMA table_info(activities)", (err, columns) => {
      if (err) {
        console.error('检查表结构失败:', err);
        return;
      }

      const hasCategory = columns.some(col => col.name === 'category');
      const hasRequirements = columns.some(col => col.name === 'requirements');

      // 添加category字段
      if (!hasCategory) {
        db.run(`ALTER TABLE activities ADD COLUMN category VARCHAR(50)`, (err) => {
          if (err) {
            console.error('添加category字段失败:', err);
          } else {
            console.log('✅ 成功添加category字段');
            
            // 为现有记录设置默认类型
            db.run(`UPDATE activities SET category = '培训' WHERE category IS NULL`, (err) => {
              if (err) {
                console.error('更新默认category失败:', err);
              } else {
                console.log('✅ 更新现有记录的category字段');
              }
            });
          }
        });
      } else {
        console.log('ℹ️ category字段已存在');
      }

      // 添加requirements字段
      if (!hasRequirements) {
        db.run(`ALTER TABLE activities ADD COLUMN requirements TEXT`, (err) => {
          if (err) {
            console.error('添加requirements字段失败:', err);
          } else {
            console.log('✅ 成功添加requirements字段');
          }
        });
      } else {
        console.log('ℹ️ requirements字段已存在');
      }
    });

    // 更新现有活动数据，添加类型信息
    setTimeout(() => {
      db.run(`
        UPDATE activities 
        SET category = CASE 
          WHEN title LIKE '%研修%' OR title LIKE '%培训%' THEN '培训'
          WHEN title LIKE '%讲座%' THEN '讲座'  
          WHEN title LIKE '%研讨%' THEN '研讨会'
          WHEN title LIKE '%工作坊%' THEN '工作坊'
          ELSE '培训'
        END
        WHERE category IS NULL
      `, (err) => {
        if (err) {
          console.error('更新活动类型失败:', err);
        } else {
          console.log('✅ 更新现有活动的类型分类');
        }
      });
    }, 1000);
  });
};

// 执行迁移
migrateActivities();

// 延迟关闭数据库连接，确保所有操作完成
setTimeout(() => {
  db.close((err) => {
    if (err) {
      console.error('关闭数据库时出错:', err.message);
    } else {
      console.log('数据库迁移完成，连接已关闭');
    }
  });
}, 3000);