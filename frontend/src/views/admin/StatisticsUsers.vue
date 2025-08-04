<template>
  <div class="statistics-users-container">
    <div class="page-header">
      <h1>用户统计分析</h1>
      <p>详细的用户数据分析和活跃度报告</p>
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
          
          <el-form-item label="用户角色">
            <el-select v-model="roleFilter" placeholder="全部角色" @change="loadData">
              <el-option label="全部角色" value="" />
              <el-option label="教师" value="teacher" />
              <el-option label="管理员" value="admin" />
            </el-select>
          </el-form-item>
          
          <el-form-item label="部门">
            <el-select v-model="departmentFilter" placeholder="全部部门" @change="loadData" clearable>
              <el-option v-for="dept in departments" :key="dept" :label="dept" :value="dept" />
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
                <el-icon><User /></el-icon>
              </div>
              <div class="stat-content">
                <div class="stat-value">{{ overview.totalUsers }}</div>
                <div class="stat-label">总用户数</div>
              </div>
            </div>
          </el-card>
        </el-col>
        
        <el-col :span="6">
          <el-card class="stat-card">
            <div class="stat-item">
              <div class="stat-icon" style="background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);">
                <el-icon><UserFilled /></el-icon>
              </div>
              <div class="stat-content">
                <div class="stat-value">{{ overview.activeUsers }}</div>
                <div class="stat-label">活跃用户</div>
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
                <div class="stat-value">{{ overview.averageCredits }}</div>
                <div class="stat-label">平均学分</div>
              </div>
            </div>
          </el-card>
        </el-col>
        
        <el-col :span="6">
          <el-card class="stat-card">
            <div class="stat-item">
              <div class="stat-icon" style="background: linear-gradient(135deg, #fa709a 0%, #fee140 100%);">
                <el-icon><Calendar /></el-icon>
              </div>
              <div class="stat-content">
                <div class="stat-value">{{ overview.newUsers }}</div>
                <div class="stat-label">本月新增</div>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>

      <!-- 用户趋势图表 -->
      <el-card class="chart-card">
        <template #header>
          <div class="card-header">
            <span>用户增长趋势</span>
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

      <!-- 用户活跃度分析 -->
      <el-row :gutter="20">
        <el-col :span="12">
          <el-card class="chart-card">
            <template #header>
              <span>用户角色分布</span>
            </template>
            <div class="chart-container" v-loading="roleLoading">
              <div ref="roleChart" style="width: 100%; height: 300px;"></div>
            </div>
          </el-card>
        </el-col>
        
        <el-col :span="12">
          <el-card class="chart-card">
            <template #header>
              <span>部门用户分布</span>
            </template>
            <div class="chart-container" v-loading="deptLoading">
              <div ref="deptChart" style="width: 100%; height: 300px;"></div>
            </div>
          </el-card>
        </el-col>
      </el-row>

      <!-- 学分获得分布 -->
      <el-card class="chart-card">
        <template #header>
          <span>用户学分获得分布</span>
        </template>
        <div class="chart-container" v-loading="creditsDistLoading">
          <div ref="creditsDistChart" style="width: 100%; height: 350px;"></div>
        </div>
      </el-card>

      <!-- 活跃用户排行 -->
      <el-card class="ranking-card">
        <template #header>
          <div class="card-header">
            <span>活跃用户排行榜</span>
            <el-tag type="info">按参与活动数排序</el-tag>
          </div>
        </template>
        
        <el-table :data="topUsers" style="width: 100%">
          <el-table-column label="排名" width="80" align="center">
            <template #default="{ $index }">
              <div class="rank-badge" :class="getRankClass($index)">
                {{ $index + 1 }}
              </div>
            </template>
          </el-table-column>
          
          <el-table-column prop="name" label="用户姓名" min-width="120" />
          
          <el-table-column prop="username" label="用户名" width="120" />
          
          <el-table-column prop="department" label="部门" width="150" />
          
          <el-table-column prop="title" label="职称" width="100" />
          
          <el-table-column prop="activity_count" label="参与活动" width="100" align="center">
            <template #default="{ row }">
              <el-tag type="primary">{{ row.activity_count }}</el-tag>
            </template>
          </el-table-column>
          
          <el-table-column prop="total_credits" label="获得学分" width="100" align="center">
            <template #default="{ row }">
              <el-tag type="success">{{ row.total_credits }}</el-tag>
            </template>
          </el-table-column>
          
          <el-table-column prop="completion_rate" label="完成率" width="120" align="center">
            <template #default="{ row }">
              <el-progress
                :percentage="row.completion_rate"
                :color="getProgressColor(row.completion_rate)"
                :show-text="false"
                style="width: 60px;"
              />
              <span style="margin-left: 8px;">{{ row.completion_rate }}%</span>
            </template>
          </el-table-column>
          
          <el-table-column prop="last_activity" label="最近活动" width="160">
            <template #default="{ row }">
              {{ formatDateTime(row.last_activity) }}
            </template>
          </el-table-column>
          
          <el-table-column label="操作" width="120" fixed="right">
            <template #default="{ row }">
              <el-button
                type="primary"
                size="small"
                text
                @click="viewUserDetail(row)"
              >
                查看详情
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-card>

      <!-- 用户活跃度分析 -->
      <el-card class="activity-card">
        <template #header>
          <span>用户活跃度分析</span>
        </template>
        
        <el-row :gutter="20">
          <el-col :span="8">
            <div class="activity-item">
              <div class="activity-number">{{ activityStats.highActive }}</div>
              <div class="activity-label">高活跃用户</div>
              <div class="activity-desc">月参与活动 ≥ 5次</div>
            </div>
          </el-col>
          
          <el-col :span="8">
            <div class="activity-item">
              <div class="activity-number">{{ activityStats.mediumActive }}</div>
              <div class="activity-label">中等活跃用户</div>
              <div class="activity-desc">月参与活动 2-4次</div>
            </div>
          </el-col>
          
          <el-col :span="8">
            <div class="activity-item">
              <div class="activity-number">{{ activityStats.lowActive }}</div>
              <div class="activity-label">低活跃用户</div>
              <div class="activity-desc">月参与活动 < 2次</div>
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
  User,
  UserFilled,
  TrendCharts,
  Calendar
} from '@element-plus/icons-vue'
import * as echarts from 'echarts'
import api from '@/utils/api'

const router = useRouter()

// 数据状态
const dateRange = ref([])
const roleFilter = ref('')
const departmentFilter = ref('')
const trendType = ref('monthly')
const chartLoading = ref(false)
const roleLoading = ref(false)
const deptLoading = ref(false)
const creditsDistLoading = ref(false)

// 部门列表
const departments = ref([
  '计算机学院',
  '数学系',
  '物理系',
  '化学系',
  '生物系',
  '文学院',
  '外语学院',
  '经济管理学院',
  '艺术学院',
  '体育学院'
])

// 图表实例
const trendChart = ref()
const roleChart = ref()
const deptChart = ref()
const creditsDistChart = ref()
let trendChartInstance = null
let roleChartInstance = null
let deptChartInstance = null
let creditsDistChartInstance = null

// 统计数据
const overview = reactive({
  totalUsers: 0,
  activeUsers: 0,
  averageCredits: 0,
  newUsers: 0
})

const topUsers = ref([])
const activityStats = reactive({
  highActive: 0,
  mediumActive: 0,
  lowActive: 0
})

// 这些函数已合并到 loadData 中，保留用于单独的趋势数据加载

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
    
    // 添加角色过滤参数
    if (roleFilter.value) {
      params.role = roleFilter.value
    }
    
    // 添加部门过滤参数
    if (departmentFilter.value) {
      params.department = departmentFilter.value
    }
    
    const response = await api.get('/users/statistics/overview', { params })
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
      data: ['新增用户', '活跃用户']
    },
    xAxis: {
      type: 'category',
      data: data.map(item => item.period)
    },
    yAxis: [
      {
        type: 'value',
        name: '新增用户',
        position: 'left'
      },
      {
        type: 'value',
        name: '活跃用户',
        position: 'right'
      }
    ],
    series: [
      {
        name: '新增用户',
        type: 'bar',
        data: data.map(item => item.newUsers),
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#84fab0' },
            { offset: 0.5, color: '#8fd3f4' },
            { offset: 1, color: '#84fab0' }
          ])
        }
      },
      {
        name: '活跃用户',
        type: 'line',
        yAxisIndex: 1,
        data: data.map(item => item.activeUsers),
        itemStyle: {
          color: '#fd746c'
        },
        lineStyle: {
          width: 3
        }
      }
    ]
  }
  
  trendChartInstance.setOption(option)
}

// 渲染角色分布图表
const renderRoleChart = (data) => {
  if (!roleChartInstance) {
    roleChartInstance = echarts.init(roleChart.value)
  }
  
  const option = {
    tooltip: {
      trigger: 'item',
      formatter: '{a} <br/>{b}: {c} ({d}%)'
    },
    series: [
      {
        name: '用户角色',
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
  
  roleChartInstance.setOption(option)
}

// 渲染部门分布图表
const renderDeptChart = (data) => {
  if (!deptChartInstance) {
    deptChartInstance = echarts.init(deptChart.value)
  }
  
  const option = {
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'shadow'
      }
    },
    xAxis: {
      type: 'value'
    },
    yAxis: {
      type: 'category',
      data: data.map(item => item.department),
      axisLabel: {
        fontSize: 11
      }
    },
    series: [
      {
        name: '用户数量',
        type: 'bar',
        data: data.map(item => item.count),
        itemStyle: {
          color: new echarts.graphic.LinearGradient(1, 0, 0, 0, [
            { offset: 0, color: '#ffeaa7' },
            { offset: 0.5, color: '#fab1a0' },
            { offset: 1, color: '#e17055' }
          ])
        },
        barWidth: '60%'
      }
    ]
  }
  
  deptChartInstance.setOption(option)
}

// 渲染学分分布图表
const renderCreditsDistChart = (data) => {
  if (!creditsDistChartInstance) {
    creditsDistChartInstance = echarts.init(creditsDistChart.value)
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
      data: data.map(item => item.range)
    },
    yAxis: {
      type: 'value',
      name: '用户数量'
    },
    series: [
      {
        name: '用户数量',
        type: 'bar',
        data: data.map(item => item.count),
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#a8edea' },
            { offset: 0.5, color: '#fed6e3' },
            { offset: 1, color: '#d299c2' }
          ])
        },
        barWidth: '50%'
      }
    ]
  }
  
  creditsDistChartInstance.setOption(option)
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
    
    // 添加角色过滤参数
    if (roleFilter.value) {
      params.role = roleFilter.value
    }
    
    // 添加部门过滤参数
    if (departmentFilter.value) {
      params.department = departmentFilter.value
    }
    
    // 调用一次API获取所有数据
    const response = await api.get('/users/statistics/overview', { params })
    const data = response.data
    
    // 更新所有数据
    Object.assign(overview, data.overview)
    topUsers.value = data.topUsers || []
    Object.assign(activityStats, data.activityStats)
    
    // 更新图表数据
    if (data.trendData) {
      const trendData = trendType.value === 'monthly' 
        ? data.trendData.monthly 
        : data.trendData.weekly
      renderTrendChart(trendData)
    }
    
    if (data.roleDistribution) {
      renderRoleChart(data.roleDistribution)
    }
    
    if (data.departmentDistribution) {
      renderDeptChart(data.departmentDistribution)
    }
    
    if (data.creditsDistribution) {
      renderCreditsDistChart(data.creditsDistribution)
    }
  } catch (error) {
    console.error('加载用户统计数据失败:', error)
    ElMessage.error('加载用户统计数据失败')
  }
}

// 导出报告
const exportReport = async () => {
  try {
    // 构建导出数据
    const exportData = []
    
    // 添加标题行
    exportData.push(['用户统计分析报告'])
    exportData.push(['导出时间：' + new Date().toLocaleString('zh-CN')])
    if (dateRange.value && dateRange.value.length === 2) {
      exportData.push(['统计周期：' + dateRange.value[0] + ' 至 ' + dateRange.value[1]])
    }
    exportData.push([])
    
    // 添加概览统计
    exportData.push(['概览统计'])
    exportData.push(['总用户数', overview.totalUsers])
    exportData.push(['活跃用户数', overview.activeUsers])
    exportData.push(['平均学分', overview.averageCredits])
    exportData.push(['本月新增用户', overview.newUsers])
    exportData.push([])
    
    // 添加活跃用户排行
    exportData.push(['活跃用户排行榜'])
    exportData.push(['排名', '用户姓名', '用户名', '部门', '职称', '参与活动', '获得学分', '完成率', '最近活动'])
    
    topUsers.value.forEach((user, index) => {
      exportData.push([
        index + 1,
        user.name,
        user.username,
        user.department,
        user.title,
        user.activity_count,
        user.total_credits,
        user.completion_rate + '%',
        formatDateTime(user.last_activity)
      ])
    })
    
    exportData.push([])
    
    // 添加活跃度分析
    exportData.push(['用户活跃度分析'])
    exportData.push(['高活跃用户（月参与≥5次）', activityStats.highActive])
    exportData.push(['中等活跃用户（月参与2-4次）', activityStats.mediumActive])
    exportData.push(['低活跃用户（月参与<2次）', activityStats.lowActive])
    
    // 转换为CSV格式
    const csvContent = exportData.map(row => 
      row.map(cell => `"${cell}"`).join(',')
    ).join('\n')
    
    // 创建下载链接
    const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', `用户统计分析_${new Date().toISOString().slice(0, 10)}.csv`)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    
    ElMessage.success('用户统计报告导出成功')
  } catch (error) {
    console.error('导出失败:', error)
    ElMessage.error('导出失败')
  }
}

// 查看用户详情
const viewUserDetail = (user) => {
  // 可以导航到用户详情页面或显示详情对话框
  ElMessage.info(`查看用户 ${user.name} 的详细信息`)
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
  if (roleChartInstance) roleChartInstance.resize()
  if (deptChartInstance) deptChartInstance.resize()
  if (creditsDistChartInstance) creditsDistChartInstance.resize()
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
  if (roleChartInstance) roleChartInstance.dispose()
  if (deptChartInstance) deptChartInstance.dispose()
  if (creditsDistChartInstance) creditsDistChartInstance.dispose()
})
</script>

<style scoped>
.statistics-users-container {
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

.activity-card {
  border-radius: 12px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.08);
}

.activity-item {
  text-align: center;
  padding: 30px 20px;
  border-radius: 12px;
  background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
}

.activity-number {
  font-size: 48px;
  font-weight: 700;
  color: #409EFF;
  margin-bottom: 10px;
}

.activity-label {
  font-size: 18px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 8px;
}

.activity-desc {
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