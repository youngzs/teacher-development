# 智慧教师发展平台

一个现代化的教师职业发展管理系统，支持活动报名、学分统计、成果管理等功能。

## 🚀 快速开始

### 环境要求
- Node.js 16.0+
- npm 或 yarn

### 启动后端服务

```bash
# 进入后端目录
cd backend

# 安装依赖
npm install

# 初始化数据库
npm run init-db

# 启动开发服务器
npm start
```

后端服务将运行在 `http://localhost:4000`

### 启动前端服务

```bash
# 进入前端目录
cd frontend

# 安装依赖
npm install

# 启动开发服务器
npm run dev
```

前端服务将运行在 `http://localhost:5173` (或其他可用端口)

## 📱 演示账号

### 教师账号
- **用户名**: teacher
- **密码**: 123456
- **功能**: 活动报名、学分查看、成果管理

### 管理员账号
- **用户名**: admin
- **密码**: 123456
- **功能**: 活动管理、用户管理、统计报表

## 🎯 主要功能

### 教师端功能
- ✅ **仪表盘** - 学分进度、活动概览、快速操作
- ✅ **活动报名** - 浏览活动、在线报名、活动详情
- ✅ **我的活动** - 报名记录、提交感想、取消报名
- ✅ **学分统计** - 学分进度、分类统计、详细记录
- ✅ **成果管理** - 添加论文、讲座、项目等学术成果
- ✅ **个人信息** - 修改个人资料、密码管理、账号安全

### 管理员端功能
- ✅ **数据概览** - 全局统计、用户活跃度分析
- ✅ **活动管理** - 创建活动、管理报名、活动详情
- ✅ **用户管理** - 用户列表、权限管理、批量操作
- ✅ **报名管理** - 全系统报名记录管理和统计
- ✅ **文件管理** - 文件上传下载、分类管理
- ✅ **统计报表** - 数据分析、导出报告、趋势分析
- ✅ **系统设置** - 系统配置、参数管理、维护工具

## 🛠️ 技术栈

### 后端
- **框架**: Node.js + Express
- **数据库**: SQLite
- **认证**: JWT
- **文件上传**: Multer

### 前端
- **框架**: Vue 3 + Vite
- **UI库**: Element Plus
- **状态管理**: Pinia
- **路由**: Vue Router
- **HTTP客户端**: Axios

## 📁 项目结构

```
teacher-development/
├── backend/                 # 后端服务
│   ├── config/             # 数据库配置
│   ├── middleware/         # 中间件
│   ├── routes/            # API路由
│   ├── scripts/           # 脚本文件
│   └── server.js          # 主服务器文件
├── frontend/              # 前端应用
│   ├── src/
│   │   ├── components/    # 公共组件
│   │   ├── layouts/       # 布局组件
│   │   ├── router/        # 路由配置
│   │   ├── stores/        # 状态管理
│   │   ├── utils/         # 工具函数
│   │   └── views/         # 页面组件
│   └── package.json
└── README.md
```

## 🔧 开发指南

### API接口
后端提供完整的REST API，主要接口包括：

- `POST /api/auth/login` - 用户登录
- `GET /api/activities` - 获取活动列表
- `POST /api/registrations` - 活动报名
- `GET /api/achievements` - 获取成果列表
- `GET /api/achievements/credits/summary` - 学分统计

### 数据库
使用SQLite作为数据库，主要数据表：
- `users` - 用户信息
- `activities` - 活动信息
- `registrations` - 报名记录
- `achievements` - 成果记录
- `files` - 文件记录

## 🚀 部署说明

### 生产环境部署
1. 构建前端项目：`npm run build`
2. 配置环境变量
3. 使用PM2或类似工具管理Node.js进程
4. 配置Nginx反向代理

### Docker部署
```bash
# 构建镜像
docker build -t teacher-platform .

# 运行容器
docker run -p 4000:4000 teacher-platform
```

## 📈 开发进度

- ✅ 项目基础架构 (100%)
- ✅ 用户认证系统 (100%)
- ✅ 教师端核心功能 (100%)
- 🚧 管理员端功能 (0%)
- 🚧 文件上传功能 (50%)
- 🚧 数据可视化 (0%)

## 🤝 贡献

欢迎提交Issue和Pull Request！

## 📄 许可证

MIT License