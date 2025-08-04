<template>
  <div class="credits-page">
    <!-- 页面标题 -->
    <div class="page-header">
      <div class="header-left">
        <h1>学分统计</h1>
        <p>查看您的学分获得情况和进度统计</p>
      </div>
      <div class="header-right">
        <el-button type="primary" @click="exportCredits">
          <el-icon><Download /></el-icon>
          导出学分报告
        </el-button>
      </div>
    </div>

    <!-- 学分概览 -->
    <div class="overview-section">
      <div class="overview-card main-card">
        <div class="card-header">
          <h3>年度学分进度</h3>
          <div class="progress-info">
            <span class="current">{{ creditsSummary.totalCredits || 0 }}</span>
            <span class="separator">/</span>
            <span class="target">30</span>
            <span class="unit">学分</span>
          </div>
        </div>
        <div class="progress-container">
          <el-progress
            :percentage="progressPercentage"
            :stroke-width="20"
            :color="progressColor"
            class="main-progress"
          />
          <div class="progress-text">
            <span v-if="progressPercentage >= 100" class="completed">🎉 恭喜！已完成年度学分目标</span>
            <span v-else class="remaining">还需 {{ 30 - (creditsSummary.totalCredits || 0) }} 学分完成年度目标</span>
          </div>
        </div>
      </div>

      <div class="overview-stats">
        <div class="stat-item">
          <div class="stat-value">{{ activityStats.count || 0 }}</div>
          <div class="stat-label">参与活动</div>
        </div>
        <div class="stat-item">
          <div class="stat-value">{{ achievementStats.count || 0 }}</div>
          <div class="stat-label">学术成果</div>
        </div>
        <div class="stat-item">
          <div class="stat-value">{{ Math.round((creditsSummary.totalCredits || 0) / 30 * 100) }}%</div>
          <div class="stat-label">完成率</div>
        </div>
      </div>
    </div>

    <!-- 学分分类统计 -->
    <div class="content-row">
      <div class="content-card credits-breakdown">
        <h3 class="section-title">学分分类统计</h3>
        
        <div v-if="loading" class="loading-container">
          <el-skeleton :rows="3" animated />
        </div>
        
        <div v-else class="breakdown-content">
          <div class="breakdown-chart">
            <!-- 这里可以集成图表库，暂时用简单的条形图 -->
            <div class="chart-placeholder">
              <div
                v-for="(item, index) in creditsByType"
                :key="index"
                class="chart-bar"
              >
                <div class="bar-info">
                  <span class="bar-label">{{ item.type }}</span>
                  <span class="bar-value">{{ item.total_credits }}学分</span>
                </div>
                <div class="bar-container">
                  <div 
                    class="bar-fill"
                    :style="{ 
                      width: `${Math.max(10, (item.total_credits / maxCredits) * 100)}%`,
                      backgroundColor: getBarColor(index)
                    }"
                  ></div>
                </div>
                <div class="bar-count">{{ item.count }}项</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="content-card monthly-trend">
        <h3 class="section-title">月度趋势</h3>
        
        <div class="trend-chart">
          <div v-if="monthlyTrend.length === 0" class="empty-chart">
            <el-empty description="暂无数据" :image-size="80" />
          </div>
          <div v-else class="trend-lines">
            <div
              v-for="(month, index) in monthlyTrend"
              :key="month.month"
              class="trend-item"
            >
              <div class="trend-bar">
                <div 
                  class="trend-fill"
                  :style="{ 
                    height: `${Math.max(5, (month.credits / maxMonthlyCredits) * 100)}%`
                  }"
                ></div>
              </div>
              <div class="trend-label">{{ formatMonth(month.month) }}</div>
              <div class="trend-value">{{ month.credits }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 学分详细记录 -->
    <div class="content-card">
      <div class="section-header">
        <h3 class="section-title">学分详细记录</h3>
        <div class="section-filters">
          <el-select v-model="recordFilter" placeholder="筛选类型" style="width: 120px" @change="filterRecords">
            <el-option label="全部" value="" />
            <el-option label="活动" value="activity" />
            <el-option label="论文" value="paper" />
            <el-option label="讲座" value="lecture" />
            <el-option label="项目" value="project" />
          </el-select>
        </div>
      </div>

      <div class="records-container">
        <el-table
          :data="filteredRecords"
          style="width: 100%"
          :default-sort="{ prop: 'date', order: 'descending' }"
        >
          <el-table-column
            prop="title"
            label="项目名称"
            min-width="200"
            show-overflow-tooltip
          />
          <el-table-column
            prop="source"
            label="类型"
            width="100"
            :formatter="formatSource"
          />
          <el-table-column
            prop="credits"
            label="学分"
            width="80"
            align="center"
          >
            <template #default="scope">
              <el-tag type="success" size="small">+{{ scope.row.credits }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column
            prop="date"
            label="获得时间"
            width="180"
            sortable
            :formatter="formatTableDate"
          />
        </el-table>

        <div v-if="filteredRecords.length === 0" class="empty-records">
          <el-empty description="暂无记录" />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import api from '@/utils/api'

const loading = ref(false)
const recordFilter = ref('')

const creditsSummary = ref({
  totalCredits: 0,
  activityCredits: [],
  achievementCredits: [],
  creditsByType: [],
  monthlyTrend: []
})

const progressPercentage = computed(() => {
  const current = creditsSummary.value.totalCredits || 0
  const target = 30
  return Math.min(100, Math.round((current / target) * 100))
})

const progressColor = computed(() => {
  const percentage = progressPercentage.value
  if (percentage >= 100) return '#67C23A'
  if (percentage >= 80) return '#E6A23C'
  if (percentage >= 60) return '#409EFF'
  return '#F56C6C'
})

const creditsByType = computed(() => {
  return creditsSummary.value.creditsByType || []
})

const monthlyTrend = computed(() => {
  return (creditsSummary.value.monthlyTrend || []).slice(0, 6).reverse()
})

const maxCredits = computed(() => {
  const credits = creditsByType.value.map(item => item.total_credits)
  return credits.length > 0 ? Math.max(...credits) : 1
})

const maxMonthlyCredits = computed(() => {
  const credits = monthlyTrend.value.map(item => item.credits)
  return credits.length > 0 ? Math.max(...credits) : 1
})

const activityStats = computed(() => {
  const activities = creditsSummary.value.activityCredits || []
  return {
    count: activities.length,
    credits: activities.reduce((sum, item) => sum + item.credits, 0)
  }
})

const achievementStats = computed(() => {
  const achievements = creditsSummary.value.achievementCredits || []
  return {
    count: achievements.length,
    credits: achievements.reduce((sum, item) => sum + item.credits, 0)
  }
})

const allRecords = computed(() => {
  const activities = (creditsSummary.value.activityCredits || []).map(item => ({
    ...item,
    source: 'activity'
  }))
  const achievements = (creditsSummary.value.achievementCredits || []).map(item => ({
    ...item,
    source: item.source // paper, lecture, project
  }))
  
  return [...activities, ...achievements].sort((a, b) => new Date(b.date) - new Date(a.date))
})

const filteredRecords = computed(() => {
  if (!recordFilter.value) return allRecords.value
  return allRecords.value.filter(record => record.source === recordFilter.value)
})

// 加载学分统计数据
const loadCreditsData = async () => {
  loading.value = true
  try {
    const response = await api.get('/achievements/credits/summary')
    creditsSummary.value = response.data
  } catch (error) {
    ElMessage.error('加载学分数据失败')
    console.error(error)
  } finally {
    loading.value = false
  }
}

// 获取条形图颜色
const getBarColor = (index) => {
  const colors = ['#409EFF', '#67C23A', '#E6A23C', '#F56C6C', '#909399']
  return colors[index % colors.length]
}

// 格式化月份
const formatMonth = (monthStr) => {
  const [year, month] = monthStr.split('-')
  return `${month}月`
}

// 格式化来源
const formatSource = (row) => {
  const sourceMap = {
    'activity': '活动',
    'paper': '论文',
    'lecture': '讲座',
    'project': '项目'
  }
  return sourceMap[row.source] || row.source
}

// 格式化表格日期
const formatTableDate = (row) => {
  return new Date(row.date).toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  })
}

// 筛选记录
const filterRecords = () => {
  // 触发计算属性重新计算
}

// 导出学分报告
const exportCredits = async () => {
  try {
    // 构建导出数据
    const exportData = []
    
    // 添加标题行
    exportData.push(['学分统计报告'])
    exportData.push(['导出时间：' + new Date().toLocaleString('zh-CN')])
    exportData.push([])
    
    // 添加总计信息
    exportData.push(['总计信息'])
    exportData.push(['总学分', creditSummary.total])
    exportData.push(['活动学分', creditSummary.activities])
    exportData.push(['成果学分', creditSummary.achievements])
    exportData.push([])
    
    // 添加活动学分详情
    exportData.push(['活动学分详情'])
    exportData.push(['活动名称', '学分', '参与时间', '状态'])
    
    activityCredits.value.forEach(activity => {
      exportData.push([
        activity.title,
        activity.credits,
        new Date(activity.registration_time).toLocaleDateString('zh-CN'),
        activity.status === 'attended' ? '已参加' : activity.status === 'registered' ? '已报名' : '未参加'
      ])
    })
    
    exportData.push([])
    
    // 添加成果学分详情
    exportData.push(['成果学分详情'])
    exportData.push(['成果标题', '类型', '学分', '创建时间'])
    
    achievementCredits.value.forEach(achievement => {
      const typeMap = {
        paper: '论文',
        lecture: '讲座',
        project: '项目'
      }
      exportData.push([
        achievement.title,
        typeMap[achievement.type] || achievement.type,
        achievement.credits,
        new Date(achievement.created_at).toLocaleDateString('zh-CN')
      ])
    })
    
    // 转换为CSV格式
    const csvContent = exportData.map(row => 
      row.map(cell => `"${cell}"`).join(',')
    ).join('\n')
    
    // 创建下载链接
    const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', `学分统计_${new Date().toISOString().slice(0, 10)}.csv`)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    
    ElMessage.success('学分报告导出成功')
  } catch (error) {
    console.error('导出失败:', error)
    ElMessage.error('导出失败')
  }
}

onMounted(() => {
  loadCreditsData()
})
</script>

<style scoped>
.credits-page {
  max-width: 1200px;
  margin: 0 auto;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  margin-bottom: 32px;
}

.header-left h1 {
  font-size: 28px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 8px;
}

.header-left p {
  color: #606266;
  margin: 0;
}

.overview-section {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 24px;
  margin-bottom: 32px;
}

.overview-card {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border-radius: 16px;
  padding: 32px;
  box-shadow: 0 8px 32px rgba(102, 126, 234, 0.3);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.card-header h3 {
  font-size: 20px;
  font-weight: 600;
  margin: 0;
}

.progress-info {
  display: flex;
  align-items: baseline;
  gap: 4px;
}

.current {
  font-size: 36px;
  font-weight: 700;
}

.separator {
  font-size: 24px;
  opacity: 0.7;
}

.target {
  font-size: 20px;
  opacity: 0.8;
}

.unit {
  font-size: 14px;
  opacity: 0.7;
}

.progress-container {
  margin-bottom: 16px;
}

.main-progress {
  margin-bottom: 16px;
}

:deep(.el-progress-bar__outer) {
  background-color: rgba(255, 255, 255, 0.2);
}

:deep(.el-progress__text) {
  color: white !important;
  font-weight: 600;
}

.progress-text {
  text-align: center;
  font-size: 16px;
  font-weight: 500;
}

.completed {
  color: #67C23A;
}

.remaining {
  opacity: 0.9;
}

.overview-stats {
  background: white;
  border-radius: 16px;
  padding: 24px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
  display: flex;
  flex-direction: column;
  justify-content: space-around;
}

.stat-item {
  text-align: center;
  padding: 16px 0;
}

.stat-item:not(:last-child) {
  border-bottom: 1px solid #f0f2f5;
}

.stat-value {
  font-size: 28px;
  font-weight: 700;
  color: #303133;
  line-height: 1;
  margin-bottom: 8px;
}

.stat-label {
  font-size: 14px;
  color: #909399;
}

.content-row {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 24px;
  margin-bottom: 32px;
}

.section-title {
  font-size: 18px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 20px;
}

.breakdown-content {
  min-height: 300px;
}

.chart-placeholder {
  padding: 20px 0;
}

.chart-bar {
  display: flex;
  align-items: center;
  margin-bottom: 20px;
  gap: 16px;
}

.bar-info {
  min-width: 100px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.bar-label {
  font-size: 14px;
  color: #303133;
  font-weight: 500;
}

.bar-value {
  font-size: 12px;
  color: #409EFF;
  font-weight: 600;
}

.bar-container {
  flex: 1;
  height: 24px;
  background: #f5f7fa;
  border-radius: 12px;
  overflow: hidden;
}

.bar-fill {
  height: 100%;
  border-radius: 12px;
  transition: width 0.8s ease;
}

.bar-count {
  min-width: 40px;
  text-align: right;
  font-size: 12px;
  color: #909399;
}

.trend-chart {
  height: 300px;
  padding: 20px 0;
}

.trend-lines {
  display: flex;
  align-items: end;
  justify-content: space-between;
  height: 100%;
  gap: 8px;
}

.trend-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  height: 100%;
}

.trend-bar {
  flex: 1;
  width: 30px;
  background: #f5f7fa;
  border-radius: 4px 4px 0 0;
  display: flex;
  align-items: end;
  margin-bottom: 8px;
}

.trend-fill {
  width: 100%;
  background: linear-gradient(to top, #409EFF, #66b1ff);
  border-radius: 4px 4px 0 0;
  min-height: 5px;
  transition: height 0.8s ease;
}

.trend-label {
  font-size: 12px;
  color: #909399;
  margin-bottom: 4px;
}

.trend-value {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
}

.empty-chart {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 200px;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.records-container {
  min-height: 300px;
}

.empty-records {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 200px;
}

.loading-container {
  padding: 40px;
}

@media (max-width: 768px) {
  .page-header {
    flex-direction: column;
    gap: 16px;
    align-items: stretch;
  }

  .overview-section {
    grid-template-columns: 1fr;
  }

  .content-row {
    grid-template-columns: 1fr;
  }

  .overview-stats {
    flex-direction: row;
  }

  .stat-item {
    padding: 12px;
    flex: 1;
  }

  .stat-item:not(:last-child) {
    border-bottom: none;
    border-right: 1px solid #f0f2f5;
  }

  .progress-info {
    flex-direction: column;
    gap: 0;
  }

  .chart-bar {
    flex-direction: column;
    gap: 8px;
  }

  .bar-info {
    min-width: auto;
    align-items: center;
    text-align: center;
  }
}
</style>