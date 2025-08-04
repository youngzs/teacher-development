<template>
  <div class="dashboard">
    <div class="welcome-section">
      <h1>欢迎回来，{{ userStore.user?.name }}！</h1>
      <p>{{ getCurrentGreeting() }}</p>
    </div>

    <!-- 统计卡片 -->
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-icon" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);">
          <el-icon size="24"><Medal /></el-icon>
        </div>
        <div class="stat-content">
          <div class="stat-value">{{ stats.totalCredits || 0 }}</div>
          <div class="stat-label">总学分</div>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon" style="background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);">
          <el-icon size="24"><Calendar /></el-icon>
        </div>
        <div class="stat-content">
          <div class="stat-value">{{ stats.totalActivities || 0 }}</div>
          <div class="stat-label">参与活动</div>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon" style="background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);">
          <el-icon size="24"><Trophy /></el-icon>
        </div>
        <div class="stat-content">
          <div class="stat-value">{{ stats.totalAchievements || 0 }}</div>
          <div class="stat-label">学术成果</div>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon" style="background: linear-gradient(135deg, #fa709a 0%, #fee140 100%);">
          <el-icon size="24"><Clock /></el-icon>
        </div>
        <div class="stat-content">
          <div class="stat-value">{{ stats.pendingActivities || 0 }}</div>
          <div class="stat-label">待参加</div>
        </div>
      </div>
    </div>

    <div class="content-row">
      <!-- 最近活动 -->
      <div class="content-card recent-activities">
        <h3 class="section-title">最近活动</h3>
        
        <div v-if="recentActivities.length === 0" class="empty-state">
          <el-empty description="暂无活动" />
        </div>
        
        <div v-else class="activity-list">
          <div
            v-for="activity in recentActivities"
            :key="activity.id"
            class="activity-item"
          >
            <div class="activity-date">
              <div class="date-day">{{ formatDate(activity.start_time, 'DD') }}</div>
              <div class="date-month">{{ formatDate(activity.start_time, 'MMM') }}</div>
            </div>
            <div class="activity-info">
              <h4>{{ activity.title }}</h4>
              <p>
                <el-icon><Location /></el-icon>
                {{ activity.location }}
              </p>
              <p>
                <el-icon><Clock /></el-icon>
                {{ formatDate(activity.start_time, 'YYYY-MM-DD HH:mm') }}
              </p>
            </div>
            <div class="activity-status">
              <el-tag :type="getActivityStatusType(activity.status)">
                {{ getActivityStatusText(activity.status) }}
              </el-tag>
            </div>
          </div>
        </div>
        
        <div class="card-footer">
          <el-button type="primary" link @click="$router.push('/teacher/registrations')">
            查看全部
          </el-button>
        </div>
      </div>

      <!-- 学分进度 -->
      <div class="content-card credit-progress">
        <h3 class="section-title">学分进度</h3>
        
        <div class="progress-circle">
          <el-progress
            type="circle"
            :percentage="creditProgress"
            :width="120"
            :stroke-width="8"
            color="#667eea"
          >
            <template #default="{ percentage }">
              <span class="progress-text">{{ percentage }}%</span>
            </template>
          </el-progress>
        </div>
        
        <div class="progress-details">
          <div class="progress-item">
            <span>已获得学分</span>
            <span class="progress-value">{{ stats.totalCredits || 0 }}</span>
          </div>
          <div class="progress-item">
            <span>年度目标</span>
            <span class="progress-value">30</span>
          </div>
          <div class="progress-item">
            <span>还需学分</span>
            <span class="progress-value">{{ Math.max(0, 30 - (stats.totalCredits || 0)) }}</span>
          </div>
        </div>
        
        <div class="card-footer">
          <el-button type="primary" link @click="$router.push('/teacher/credits')">
            详细统计
          </el-button>
        </div>
      </div>
    </div>

    <!-- 快速操作 -->
    <div class="content-card quick-actions">
      <h3 class="section-title">快速操作</h3>
      <div class="action-grid">
        <div class="action-item" @click="$router.push('/teacher/activities')">
          <el-icon size="32"><Calendar /></el-icon>
          <span>活动报名</span>
        </div>
        <div class="action-item" @click="$router.push('/teacher/achievements')">
          <el-icon size="32"><Trophy /></el-icon>
          <span>添加成果</span>
        </div>
        <div class="action-item" @click="$router.push('/teacher/credits')">
          <el-icon size="32"><Medal /></el-icon>
          <span>学分统计</span>
        </div>
        <div class="action-item" @click="$router.push('/teacher/profile')">
          <el-icon size="32"><User /></el-icon>
          <span>个人信息</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useUserStore } from '@/stores/user'
import api from '@/utils/api'

const userStore = useUserStore()

const stats = ref({
  totalCredits: 0,
  totalActivities: 0,
  totalAchievements: 0,
  pendingActivities: 0
})

const recentActivities = ref([])

const creditProgress = computed(() => {
  const target = 30 // 年度目标学分
  const current = stats.value.totalCredits || 0
  return Math.min(100, Math.round((current / target) * 100))
})

const getCurrentGreeting = () => {
  const hour = new Date().getHours()
  if (hour < 12) return '早上好！新的一天开始了，继续您的学习之旅吧'
  if (hour < 18) return '下午好！希望您今天过得充实愉快'
  return '晚上好！感谢您的辛勤工作'
}

const formatDate = (dateStr, format) => {
  const date = new Date(dateStr)
  const map = {
    'YYYY': date.getFullYear(),
    'MM': String(date.getMonth() + 1).padStart(2, '0'),
    'MMM': ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'][date.getMonth()],
    'DD': String(date.getDate()).padStart(2, '0'),
    'HH': String(date.getHours()).padStart(2, '0'),
    'mm': String(date.getMinutes()).padStart(2, '0')
  }
  
  return format.replace(/YYYY|MMM|MM|DD|HH|mm/g, match => map[match])
}

const getActivityStatusType = (status) => {
  const map = {
    'registered': 'warning',
    'attended': 'success',
    'absent': 'danger'
  }
  return map[status] || 'info'
}

const getActivityStatusText = (status) => {
  const map = {
    'registered': '已报名',
    'attended': '已参加',
    'absent': '缺席'
  }
  return map[status] || '未知'
}

const loadDashboardData = async () => {
  try {
    // 获取用户的报名记录
    const registrationsRes = await api.get('/registrations/my?limit=5')
    recentActivities.value = registrationsRes.data.registrations

    // 获取学分统计
    const creditsRes = await api.get('/achievements/credits/summary')
    stats.value.totalCredits = creditsRes.data.totalCredits

    // 统计数据
    stats.value.totalActivities = registrationsRes.data.pagination.total
    
    // 获取成果数量
    const achievementsRes = await api.get('/achievements?limit=1')
    stats.value.totalAchievements = achievementsRes.data.pagination.total

    // 统计待参加活动
    const pendingRes = await api.get('/registrations/my?status=registered&limit=1')
    stats.value.pendingActivities = pendingRes.data.pagination.total

  } catch (error) {
    console.error('加载仪表盘数据失败:', error)
  }
}

onMounted(() => {
  loadDashboardData()
})
</script>

<style scoped>
.dashboard {
  max-width: 1200px;
  margin: 0 auto;
}

.welcome-section {
  margin-bottom: 32px;
}

.welcome-section h1 {
  font-size: 32px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 8px;
}

.welcome-section p {
  font-size: 16px;
  color: #606266;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 20px;
  margin-bottom: 32px;
}

.stat-card {
  background: white;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  display: flex;
  align-items: center;
  gap: 16px;
  transition: transform 0.3s;
}

.stat-card:hover {
  transform: translateY(-4px);
}

.stat-icon {
  width: 56px;
  height: 56px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
}

.stat-content {
  flex: 1;
}

.stat-value {
  font-size: 28px;
  font-weight: 700;
  color: #303133;
  line-height: 1;
}

.stat-label {
  font-size: 14px;
  color: #909399;
  margin-top: 4px;
}

.content-row {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 24px;
  margin-bottom: 32px;
}

.content-card {
  background: white;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
}

.section-title {
  font-size: 18px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 20px;
  padding-bottom: 12px;
  border-bottom: 2px solid #f0f2f5;
}

.activity-list {
  space-y: 16px;
}

.activity-item {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px;
  border-radius: 8px;
  border: 1px solid #e4e7ed;
  transition: all 0.3s;
  margin-bottom: 12px;
}

.activity-item:hover {
  border-color: #409eff;
  background-color: #f0f9ff;
}

.activity-date {
  text-align: center;
  min-width: 48px;
}

.date-day {
  font-size: 20px;
  font-weight: 700;
  color: #409eff;
  line-height: 1;
}

.date-month {
  font-size: 12px;
  color: #909399;
  margin-top: 2px;
}

.activity-info {
  flex: 1;
}

.activity-info h4 {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 8px;
}

.activity-info p {
  font-size: 14px;
  color: #606266;
  display: flex;
  align-items: center;
  gap: 4px;
  margin-bottom: 4px;
}

.progress-circle {
  text-align: center;
  margin-bottom: 24px;
}

.progress-text {
  font-size: 18px;
  font-weight: 600;
  color: #667eea;
}

.progress-details {
  space-y: 12px;
}

.progress-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
  border-bottom: 1px solid #f0f2f5;
}

.progress-item:last-child {
  border-bottom: none;
}

.progress-value {
  font-weight: 600;
  color: #409eff;
}

.quick-actions {
  grid-column: 1 / -1;
}

.action-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
}

.action-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 24px;
  border-radius: 12px;
  border: 2px solid #e4e7ed;
  cursor: pointer;
  transition: all 0.3s;
}

.action-item:hover {
  border-color: #409eff;
  background: linear-gradient(135deg, #f0f9ff 0%, #e6f7ff 100%);
  transform: translateY(-2px);
}

.action-item span {
  font-size: 16px;
  font-weight: 500;
  color: #303133;
}

.card-footer {
  margin-top: 20px;
  text-align: center;
  border-top: 1px solid #f0f2f5;
  padding-top: 16px;
}

.empty-state {
  text-align: center;
  padding: 40px 0;
}

@media (max-width: 768px) {
  .content-row {
    grid-template-columns: 1fr;
  }
  
  .stats-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  
  .action-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>