<template>
  <div class="statistics-activities-container">
    <div class="page-header">
      <h1>活动统计分析</h1>
      <p>详细的活动数据分析和报告</p>
    </div>

    <div class="statistics-content">
      <!-- 筛选器 -->
      <el-card class="filter-card">
        <el-form :inline="true" class="filter-form">
          <el-form-item label="时间范围">
            <el-date-picker
              v-model="dateRange"
              type="daterange"
              range-separator="至"
              start-placeholder="开始日期"
              end-placeholder="结束日期"
              format="YYYY-MM-DD"
              value-format="YYYY-MM-DD"
              @change="loadData"
            />
          </el-form-item>
          
          <el-form-item label="活动状态">
            <el-select v-model="statusFilter" placeholder="全部状态" @change="loadData">
              <el-option label="全部状态" value="" />
              <el-option label="草稿" value="draft" />
              <el-option label="已发布" value="published" />
              <el-option label="已结束" value="ended" />
            </el-select>
          </el-form-item>
          
          <el-form-item>
            <el-button type="primary" @click="exportReport">
              <el-icon><Download /></el-icon>
              导出报告
            </el-button>
          </el-form-item>
        </el-form>
      </el-card>

      <!-- 概览统计 -->
      <el-row :gutter="20" class="overview-stats">
        <el-col :span="6">
          <el-card class="stat-card">
            <div class="stat-item">
              <div class="stat-icon" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);">
                <el-icon><Calendar /></el-icon>
              </div>
              <div class="stat-content">
                <div class="stat-value">{{ overview.totalActivities }}</div>
                <div class="stat-label">总活动数</div>
              </div>
            </div>
          </el-card>
        </el-col>
        
        <el-col :span="6">
          <el-card class="stat-card">
            <div class="stat-item">
              <div class="stat-icon" style="background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);">
                <el-icon><User /></el-icon>
              </div>
              <div class="stat-content">
                <div class="stat-value">{{ overview.totalRegistrations }}</div>
                <div class="stat-label">总报名数</div>
              </div>
            </div>
          </el-card>
        </el-col>
        
        <el-col :span="6">
          <el-card class="stat-card">
            <div class="stat-item">
              <div class="stat-icon" style="background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);">
                <el-icon><TrendCharts /></el-icon>
              </div>
              <div class="stat-content">
                <div class="stat-value">{{ overview.averageParticipation }}%</div>
                <div class="stat-label">平均参与率</div>
              </div>
            </div>
          </el-card>
        </el-col>
        
        <el-col :span="6">
          <el-card class="stat-card">
            <div class="stat-item">
              <div class="stat-icon" style="background: linear-gradient(135deg, #fa709a 0%, #fee140 100%);">
                <el-icon><Medal /></el-icon>
              </div>
              <div class="stat-content">
                <div class="stat-value">{{ overview.totalCredits }}</div>
                <div class="stat-label">总学分数</div>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>

      <!-- 活动趋势图表 -->
      <el-card class="chart-card">
        <template #header>
          <div class="card-header">
            <span>活动趋势分析</span>
            <el-radio-group v-model="trendType" @change="loadTrendData">
              <el-radio-button label="monthly">月度</el-radio-button>
              <el-radio-button label="weekly">周度</el-radio-button>
            </el-radio-group>
          </div>
        </template>
        
        <div class="chart-container" v-loading="chartLoading">
          <div ref="trendChart" style="width: 100%; height: 400px;"></div>
        </div>
      </el-card>

      <!-- 活动类型分布 -->
      <el-row :gutter="20">
        <el-col :span="12">
          <el-card class="chart-card">
            <template #header>
              <span>活动状态分布</span>
            </template>
            <div class="chart-container" v-loading="pieLoading">
              <div ref="statusChart" style="width: 100%; height: 300px;"></div>
            </div>
          </el-card>
        </el-col>
        
        <el-col :span="12">
          <el-card class="chart-card">
            <template #header>
              <span>学分分布情况</span>
            </template>
            <div class="chart-container" v-loading="creditsLoading">
              <div ref="creditsChart" style="width: 100%; height: 300px;"></div>
            </div>
          </el-card>
        </el-col>
      </el-row>

      <!-- 热门活动排行 -->
      <el-card class="ranking-card">
        <template #header>
          <div class="card-header">
            <span>热门活动排行榜</span>
            <el-tag type="info">按报名人数排序</el-tag>
          </div>
        </template>
        
        <el-table :data="topActivities" style="width: 100%">
          <el-table-column label="排名" width="80" align="center">
            <template #default="{ $index }">
              <div class="rank-badge" :class="getRankClass($index)">
                {{ $index + 1 }}
              </div>
            </template>
          </el-table-column>
          
          <el-table-column prop="title" label="活动名称" min-width="200" />
          
          <el-table-column prop="instructor" label="主讲人" width="120" />
          
          <el-table-column prop="registration_count" label="报名人数" width="100" align="center">
            <template #default="{ row }">
              <el-tag type="success">{{ row.registration_count }}</el-tag>
            </template>
          </el-table-column>
          
          <el-table-column prop="attendance_rate" label="出席率" width="100" align="center">
            <template #default="{ row }">
              <el-progress
                :percentage="row.attendance_rate"
                :color="getProgressColor(row.attendance_rate)"
                :show-text="false"
                style="width: 60px;"
              />
              <span style="margin-left: 8px;">{{ row.attendance_rate }}%</span>
            </template>
          </el-table-column>
          
          <el-table-column prop="credits" label="学分" width="80" align="center" />
          
          <el-table-column prop="start_time" label="开始时间" width="160">
            <template #default="{ row }">
              {{ formatDateTime(row.start_time) }}
            </template>
          </el-table-column>
          
          <el-table-column label="操作" width="120" fixed="right">
            <template #default="{ row }">
              <el-button
                type="primary"
                size="small"
                text
                @click="viewActivityDetail(row)"
              >
                查看详情
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-card>

      <!-- 活动完成情况 -->
      <el-card class="completion-card">
        <template #header>
          <span>活动完成情况统计</span>
        </template>
        
        <el-row :gutter="20">
          <el-col :span="8">
            <div class="completion-item">
              <div class="completion-number">{{ completion.completed }}</div>
              <div class="completion-label">已完成活动</div>
              <div class="completion-desc">活动已结束且有参与记录</div>
            </div>
          </el-col>
          
          <el-col :span="8">
            <div class="completion-item">
              <div class="completion-number">{{ completion.ongoing }}</div>
              <div class="completion-label">进行中活动</div>
              <div class="completion-desc">已发布但尚未结束</div>
            </div>
          </el-col>
          
          <el-col :span="8">
            <div class="completion-item">
              <div class="completion-number">{{ completion.planned }}</div>
              <div class="completion-label">计划中活动</div>
              <div class="completion-desc">草稿状态或未来活动</div>
            </div>
          </el-col>
        </el-row>
      </el-card>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, nextTick, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import {
  Download,
  Calendar,
  User,
  TrendCharts,
  Medal
} from '@element-plus/icons-vue'
import * as echarts from 'echarts'
import api from '@/utils/api'

const router = useRouter()

// 数据状态
const dateRange = ref([])
const statusFilter = ref('')
const trendType = ref('monthly')
const chartLoading = ref(false)
const pieLoading = ref(false)
const creditsLoading = ref(false)

// 图表实例
const trendChart = ref()
const statusChart = ref()
const creditsChart = ref()
let trendChartInstance = null
let statusChartInstance = null
let creditsChartInstance = null

// 统计数据
const overview = reactive({
  totalActivities: 0,
  totalRegistrations: 0,
  averageParticipation: 0,
  totalCredits: 0
})

const topActivities = ref([])
const completion = reactive({
  completed: 0,
  ongoing: 0,
  planned: 0
})

// 加载概览数据
const loadOverviewData = async () => {
  try {
    const params = {}
    
    // 添加日期过滤参数
    if (dateRange.value && dateRange.value.length === 2) {
      params.start_date = dateRange.value[0]
      params.end_date = dateRange.value[1]
    }
    
    // 添加状态过滤参数
    if (statusFilter.value) {
      params.status = statusFilter.value
    }
    
    const response = await api.get('/activities/statistics/overview', { params })
    const data = response.data
    
    Object.assign(overview, data.overview)
  } catch (error) {
    console.error('加载概览数据失败:', error)
    ElMessage.error('加载概览数据失败')
  }
}

// 加载热门活动数据
const loadTopActivities = async () => {
  try {
    const params = {}
    
    // 添加日期过滤参数
    if (dateRange.value && dateRange.value.length === 2) {
      params.start_date = dateRange.value[0]
      params.end_date = dateRange.value[1]
    }
    
    const response = await api.get('/activities/statistics/overview', { params })
    const data = response.data
    
    topActivities.value = data.topActivities || []
  } catch (error) {
    console.error('加载热门活动失败:', error)
    ElMessage.error('加载热门活动失败')
  }
}

// 加载完成情况数据
const loadCompletionData = async () => {
  try {
    const params = {}
    
    // 添加日期过滤参数
    if (dateRange.value && dateRange.value.length === 2) {
      params.start_date = dateRange.value[0]
      params.end_date = dateRange.value[1]
    }
    
    const response = await api.get('/activities/statistics/overview', { params })
    const data = response.data
    
    Object.assign(completion, data.completion)
  } catch (error) {
    console.error('加载完成情况失败:', error)
    ElMessage.error('加载完成情况失败')
  }
}

// 加载趋势图表数据
const loadTrendData = async () => {
  try {
    chartLoading.value = true
    
    const params = {}
    
    // 添加日期过滤参数
    if (dateRange.value && dateRange.value.length === 2) {
      params.start_date = dateRange.value[0]
      params.end_date = dateRange.value[1]
    }
    
    const response = await api.get('/activities/statistics/overview', { params })
    const data = response.data
    
    // 根据选择的趋势类型获取数据
    const trendData = trendType.value === 'monthly' 
      ? data.trendData.monthly 
      : data.trendData.weekly
    
    renderTrendChart(trendData)
  } catch (error) {
    console.error('加载趋势数据失败:', error)
    ElMessage.error('加载趋势数据失败')
  } finally {
    chartLoading.value = false
  }
}

// 渲染趋势图表
const renderTrendChart = (data) => {
  if (!trendChartInstance) {
    trendChartInstance = echarts.init(trendChart.value)
  }
  
  const option = {
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'cross'
      }
    },
    legend: {
      data: ['活动数量', '报名人数']
    },
    xAxis: {
      type: 'category',
      data: data.map(item => item.period)
    },
    yAxis: [
      {
        type: 'value',
        name: '活动数量',
        position: 'left'
      },
      {
        type: 'value',
        name: '报名人数',
        position: 'right'
      }
    ],
    series: [
      {
        name: '活动数量',
        type: 'bar',
        data: data.map(item => item.activities),
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#83bff6' },
            { offset: 0.5, color: '#188df0' },
            { offset: 1, color: '#188df0' }
          ])
        }
      },
      {
        name: '报名人数',
        type: 'line',
        yAxisIndex: 1,
        data: data.map(item => item.registrations),
        itemStyle: {
          color: '#ff6b6b'
        },
        lineStyle: {
          width: 3
        }
      }
    ]
  }
  
  trendChartInstance.setOption(option)
}

// 加载状态分布图表
const loadStatusChart = async () => {
  try {
    pieLoading.value = true
    
    const params = {}
    
    // 添加日期过滤参数
    if (dateRange.value && dateRange.value.length === 2) {
      params.start_date = dateRange.value[0]
      params.end_date = dateRange.value[1]
    }
    
    const response = await api.get('/activities/statistics/overview', { params })
    const data = response.data
    
    renderStatusChart(data.statusDistribution)
  } catch (error) {
    console.error('加载状态分布失败:', error)
    ElMessage.error('加载状态分布失败')
  } finally {
    pieLoading.value = false
  }
}

// 渲染状态分布图表
const renderStatusChart = (data) => {
  if (!statusChartInstance) {
    statusChartInstance = echarts.init(statusChart.value)
  }
  
  const option = {
    tooltip: {
      trigger: 'item',
      formatter: '{a} <br/>{b}: {c} ({d}%)'
    },
    series: [
      {
        name: '活动状态',
        type: 'pie',
        radius: ['40%', '70%'],
        data: data.map(item => ({
          ...item,
          itemStyle: { color: item.color }
        })),
        emphasis: {
          itemStyle: {
            shadowBlur: 10,
            shadowOffsetX: 0,
            shadowColor: 'rgba(0, 0, 0, 0.5)'
          }
        }
      }
    ]
  }
  
  statusChartInstance.setOption(option)
}

// 加载学分分布图表
const loadCreditsChart = async () => {
  try {
    creditsLoading.value = true
    
    const params = {}
    
    // 添加日期过滤参数
    if (dateRange.value && dateRange.value.length === 2) {
      params.start_date = dateRange.value[0]
      params.end_date = dateRange.value[1]
    }
    
    const response = await api.get('/activities/statistics/overview', { params })
    const data = response.data
    
    renderCreditsChart(data.creditsDistribution)
  } catch (error) {
    console.error('加载学分分布失败:', error)
    ElMessage.error('加载学分分布失败')
  } finally {
    creditsLoading.value = false
  }
}

// 渲染学分分布图表
const renderCreditsChart = (data) => {
  if (!creditsChartInstance) {
    creditsChartInstance = echarts.init(creditsChart.value)
  }
  
  const option = {
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'shadow'
      }
    },
    xAxis: {
      type: 'category',
      data: data.map(item => item.credits)
    },
    yAxis: {
      type: 'value',
      name: '活动数量'
    },
    series: [
      {
        name: '活动数量',
        type: 'bar',
        data: data.map(item => item.count),
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#ffecd2' },
            { offset: 0.5, color: '#fcb69f' },
            { offset: 1, color: '#ff8a80' }
          ])
        },
        barWidth: '50%'
      }
    ]
  }
  
  creditsChartInstance.setOption(option)
}

// 加载所有数据
const loadData = async () => {
  try {
    const params = {}
    
    // 添加日期过滤参数
    if (dateRange.value && dateRange.value.length === 2) {
      params.start_date = dateRange.value[0]
      params.end_date = dateRange.value[1]
    }
    
    // 添加状态过滤参数
    if (statusFilter.value) {
      params.status = statusFilter.value
    }
    
    // 调用一次API获取所有数据
    const response = await api.get('/activities/statistics/overview', { params })
    const data = response.data
    
    // 更新所有数据
    Object.assign(overview, data.overview)
    topActivities.value = data.topActivities || []
    Object.assign(completion, data.completion)
    
    // 更新图表数据
    if (data.trendData) {
      const trendData = trendType.value === 'monthly' 
        ? data.trendData.monthly 
        : data.trendData.weekly
      renderTrendChart(trendData)
    }
    
    if (data.statusDistribution) {
      renderStatusChart(data.statusDistribution)
    }
    
    if (data.creditsDistribution) {
      renderCreditsChart(data.creditsDistribution)
    }
  } catch (error) {
    console.error('加载统计数据失败:', error)
    ElMessage.error('加载统计数据失败')
  }
}

// 导出报告
const exportReport = async () => {
  try {
    // 构建导出数据
    const exportData = []
    
    // 添加标题行
    exportData.push(['活动统计分析报告'])
    exportData.push(['导出时间：' + new Date().toLocaleString('zh-CN')])
    if (dateRange.value && dateRange.value.length === 2) {
      exportData.push(['统计周期：' + dateRange.value[0] + ' 至 ' + dateRange.value[1]])
    }
    exportData.push([])
    
    // 添加概览统计
    exportData.push(['概览统计'])
    exportData.push(['总活动数', overview.totalActivities])
    exportData.push(['总报名数', overview.totalRegistrations])
    exportData.push(['平均参与率', overview.averageParticipation + '%'])
    exportData.push(['总学分数', overview.totalCredits])
    exportData.push([])
    
    // 添加热门活动排行
    exportData.push(['热门活动排行榜'])
    exportData.push(['排名', '活动名称', '主讲人', '报名人数', '出席率', '学分', '开始时间'])
    
    topActivities.value.forEach((activity, index) => {
      exportData.push([
        index + 1,
        activity.title,
        activity.instructor,
        activity.registration_count,
        activity.attendance_rate + '%',
        activity.credits,
        formatDateTime(activity.start_time)
      ])
    })
    
    exportData.push([])
    
    // 添加活动完成情况
    exportData.push(['活动完成情况'])
    exportData.push(['已完成活动', completion.completed])
    exportData.push(['进行中活动', completion.ongoing])
    exportData.push(['计划中活动', completion.planned])
    
    // 转换为CSV格式
    const csvContent = exportData.map(row => 
      row.map(cell => `"${cell}"`).join(',')
    ).join('\n')
    
    // 创建下载链接
    const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', `活动统计分析_${new Date().toISOString().slice(0, 10)}.csv`)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    
    ElMessage.success('活动统计报告导出成功')
  } catch (error) {
    console.error('导出失败:', error)
    ElMessage.error('导出失败')
  }
}

// 查看活动详情
const viewActivityDetail = (activity) => {
  router.push(`/admin/activities/${activity.id}`)
}

// 工具函数
const getRankClass = (index) => {
  if (index === 0) return 'rank-1'
  if (index === 1) return 'rank-2'
  if (index === 2) return 'rank-3'
  return 'rank-other'
}

const getProgressColor = (percentage) => {
  if (percentage >= 90) return '#67C23A'
  if (percentage >= 70) return '#E6A23C'
  return '#F56C6C'
}

const formatDateTime = (dateTime) => {
  if (!dateTime) return '-'
  const date = new Date(dateTime)
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

// 窗口大小改变时重新调整图表
const handleResize = () => {
  if (trendChartInstance) trendChartInstance.resize()
  if (statusChartInstance) statusChartInstance.resize()
  if (creditsChartInstance) creditsChartInstance.resize()
}

// 初始化
onMounted(async () => {
  // 初始化日期范围为最近30天
  const endDate = new Date()
  const startDate = new Date()
  startDate.setDate(startDate.getDate() - 30)
  
  dateRange.value = [
    startDate.toISOString().split('T')[0],
    endDate.toISOString().split('T')[0]
  ]
  
  await nextTick()
  await loadData()
  
  // 监听窗口大小变化
  window.addEventListener('resize', handleResize)
})

// 清理资源
onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize)
  if (trendChartInstance) trendChartInstance.dispose()
  if (statusChartInstance) statusChartInstance.dispose()
  if (creditsChartInstance) creditsChartInstance.dispose()
})
</script>

<style scoped>
.statistics-activities-container {
  padding: 20px;
}

.page-header {
  margin-bottom: 20px;
}

.page-header h1 {
  font-size: 24px;
  font-weight: 600;
  color: #303133;
  margin: 0 0 10px 0;
}

.page-header p {
  color: #909399;
  margin: 0;
}

.filter-card {
  margin-bottom: 20px;
}

.filter-form {
  padding: 10px 0;
}

.overview-stats {
  margin-bottom: 20px;
}

.stat-card {
  height: 100%;
  border-radius: 12px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
}

.stat-item {
  display: flex;
  align-items: center;
  padding: 25px 20px;
}

.stat-icon {
  width: 70px;
  height: 70px;
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 20px;
  color: white;
  font-size: 28px;
}

.stat-content {
  flex: 1;
}

.stat-value {
  font-size: 32px;
  font-weight: 700;
  color: #303133;
  margin-bottom: 5px;
}

.stat-label {
  font-size: 14px;
  color: #909399;
}

.chart-card {
  margin-bottom: 20px;
  border-radius: 12px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.08);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 16px;
  font-weight: 600;
}

.chart-container {
  padding: 10px 0;
}

.ranking-card {
  margin-bottom: 20px;
  border-radius: 12px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.08);
}

.rank-badge {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  font-size: 14px;
  color: white;
}

.rank-1 {
  background: linear-gradient(135deg, #ffd700, #ffb347);
}

.rank-2 {
  background: linear-gradient(135deg, #c0c0c0, #a8a8a8);
}

.rank-3 {
  background: linear-gradient(135deg, #cd7f32, #b8860b);
}

.rank-other {
  background: linear-gradient(135deg, #909399, #7d7d7d);
}

.completion-card {
  border-radius: 12px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.08);
}

.completion-item {
  text-align: center;
  padding: 30px 20px;
  border-radius: 12px;
  background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
}

.completion-number {
  font-size: 48px;
  font-weight: 700;
  color: #409EFF;
  margin-bottom: 10px;
}

.completion-label {
  font-size: 18px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 8px;
}

.completion-desc {
  font-size: 14px;
  color: #909399;
}

:deep(.el-table) {
  border-radius: 8px;
}

:deep(.el-card__header) {
  padding: 20px;
  border-bottom: 1px solid #f0f2f5;
}

:deep(.el-card__body) {
  padding: 20px;
}
</style>