<template>
  <div class="registrations-container">
    <div class="page-header">
      <h1>报名管理</h1>
      <p>管理所有活动的报名信息</p>
    </div>

    <div class="registrations-content">
      <!-- 搜索和筛选 -->
      <el-card class="filter-card">
        <el-form :inline="true" :model="filterForm" class="filter-form">
          <el-form-item label="活动名称">
            <el-input
              v-model="filterForm.activityTitle"
              placeholder="搜索活动名称"
              clearable
              @clear="handleSearch"
              @keyup.enter="handleSearch"
            />
          </el-form-item>
          
          <el-form-item label="用户姓名">
            <el-input
              v-model="filterForm.userName"
              placeholder="搜索用户姓名"
              clearable
              @clear="handleSearch"
              @keyup.enter="handleSearch"
            />
          </el-form-item>
          
          <el-form-item label="状态">
            <el-select
              v-model="filterForm.status"
              placeholder="全部状态"
              clearable
              @change="handleSearch"
            >
              <el-option label="已报名" value="registered" />
              <el-option label="已参加" value="attended" />
              <el-option label="未参加" value="absent" />
            </el-select>
          </el-form-item>
          
          <el-form-item label="时间范围">
            <el-date-picker
              v-model="filterForm.dateRange"
              type="daterange"
              range-separator="至"
              start-placeholder="开始日期"
              end-placeholder="结束日期"
              format="YYYY-MM-DD"
              value-format="YYYY-MM-DD"
              @change="handleSearch"
            />
          </el-form-item>
          
          <el-form-item>
            <el-button type="primary" @click="handleSearch">
              <el-icon><Search /></el-icon>
              搜索
            </el-button>
            <el-button @click="resetFilter">
              <el-icon><Refresh /></el-icon>
              重置
            </el-button>
          </el-form-item>
        </el-form>
      </el-card>

      <!-- 统计信息 -->
      <el-row :gutter="20" class="stats-row">
        <el-col :span="6">
          <el-card class="stat-card">
            <div class="stat-item">
              <div class="stat-icon" style="background-color: #409EFF;">
                <el-icon><User /></el-icon>
              </div>
              <div class="stat-content">
                <div class="stat-value">{{ stats.total }}</div>
                <div class="stat-label">总报名数</div>
              </div>
            </div>
          </el-card>
        </el-col>
        <el-col :span="6">
          <el-card class="stat-card">
            <div class="stat-item">
              <div class="stat-icon" style="background-color: #67C23A;">
                <el-icon><CircleCheck /></el-icon>
              </div>
              <div class="stat-content">
                <div class="stat-value">{{ stats.attended }}</div>
                <div class="stat-label">已参加</div>
              </div>
            </div>
          </el-card>
        </el-col>
        <el-col :span="6">
          <el-card class="stat-card">
            <div class="stat-item">
              <div class="stat-icon" style="background-color: #F56C6C;">
                <el-icon><CircleClose /></el-icon>
              </div>
              <div class="stat-content">
                <div class="stat-value">{{ stats.absent }}</div>
                <div class="stat-label">未参加</div>
              </div>
            </div>
          </el-card>
        </el-col>
        <el-col :span="6">
          <el-card class="stat-card">
            <div class="stat-item">
              <div class="stat-icon" style="background-color: #E6A23C;">
                <el-icon><TrendCharts /></el-icon>
              </div>
              <div class="stat-content">
                <div class="stat-value">{{ stats.rate }}%</div>
                <div class="stat-label">出席率</div>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>

      <!-- 报名列表 -->
      <el-card class="list-card">
        <template #header>
          <div class="card-header">
            <span>报名列表</span>
            <div class="header-actions">
              <el-button
                type="success"
                @click="batchUpdateStatus"
                :disabled="!selectedRows.length"
              >
                <el-icon><Edit /></el-icon>
                批量更新状态
              </el-button>
              <el-button
                type="primary"
                @click="exportRegistrations"
              >
                <el-icon><Download /></el-icon>
                导出数据
              </el-button>
            </div>
          </div>
        </template>

        <el-table
          v-loading="loading"
          :data="registrations"
          style="width: 100%"
          stripe
          @selection-change="handleSelectionChange"
        >
          <el-table-column
            type="selection"
            width="55"
          />
          <el-table-column
            prop="activity_title"
            label="活动名称"
            min-width="200"
            show-overflow-tooltip
          />
          <el-table-column
            prop="user_name"
            label="用户姓名"
            width="100"
          />
          <el-table-column
            prop="username"
            label="用户名"
            width="100"
          />
          <el-table-column
            prop="department"
            label="部门"
            width="120"
          />
          <el-table-column
            prop="registration_time"
            label="报名时间"
            width="160"
          >
            <template #default="{ row }">
              {{ formatDateTime(row.registration_time) }}
            </template>
          </el-table-column>
          <el-table-column
            prop="activity_time"
            label="活动时间"
            width="160"
          >
            <template #default="{ row }">
              {{ formatDateTime(row.activity_start_time) }}
            </template>
          </el-table-column>
          <el-table-column
            prop="status"
            label="状态"
            width="100"
            align="center"
          >
            <template #default="{ row }">
              <el-tag
                :type="getStatusType(row.status)"
                size="small"
              >
                {{ getStatusText(row.status) }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column
            prop="feedback"
            label="反馈"
            min-width="150"
            show-overflow-tooltip
          />
          <el-table-column
            label="操作"
            width="180"
            fixed="right"
          >
            <template #default="{ row }">
              <el-button
                type="primary"
                size="small"
                text
                @click="viewDetail(row)"
              >
                查看详情
              </el-button>
              <el-button
                type="primary"
                size="small"
                text
                @click="updateStatus(row)"
              >
                更新状态
              </el-button>
              <el-button
                type="danger"
                size="small"
                text
                @click="deleteRegistration(row)"
              >
                删除
              </el-button>
            </template>
          </el-table-column>
        </el-table>

        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </el-card>
    </div>

    <!-- 详情对话框 -->
    <el-dialog
      v-model="detailDialogVisible"
      title="报名详情"
      width="600px"
    >
      <el-descriptions
        :column="2"
        border
      >
        <el-descriptions-item label="活动名称" :span="2">
          {{ currentRegistration.activity_title }}
        </el-descriptions-item>
        <el-descriptions-item label="用户姓名">
          {{ currentRegistration.user_name }}
        </el-descriptions-item>
        <el-descriptions-item label="用户名">
          {{ currentRegistration.username }}
        </el-descriptions-item>
        <el-descriptions-item label="部门">
          {{ currentRegistration.department }}
        </el-descriptions-item>
        <el-descriptions-item label="职称">
          {{ currentRegistration.title }}
        </el-descriptions-item>
        <el-descriptions-item label="邮箱" :span="2">
          {{ currentRegistration.email || '-' }}
        </el-descriptions-item>
        <el-descriptions-item label="报名时间">
          {{ formatDateTime(currentRegistration.registration_time) }}
        </el-descriptions-item>
        <el-descriptions-item label="活动时间">
          {{ formatDateTime(currentRegistration.activity_start_time) }}
        </el-descriptions-item>
        <el-descriptions-item label="活动地点" :span="2">
          {{ currentRegistration.activity_location }}
        </el-descriptions-item>
        <el-descriptions-item label="状态">
          <el-tag :type="getStatusType(currentRegistration.status)">
            {{ getStatusText(currentRegistration.status) }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="学分">
          {{ currentRegistration.activity_credits }} 学分
        </el-descriptions-item>
        <el-descriptions-item label="反馈" :span="2">
          {{ currentRegistration.feedback || '暂无反馈' }}
        </el-descriptions-item>
      </el-descriptions>
      <template #footer>
        <el-button @click="detailDialogVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Search,
  Refresh,
  Download,
  Edit,
  User,
  CircleCheck,
  CircleClose,
  TrendCharts
} from '@element-plus/icons-vue'
import api from '@/utils/api'

// 数据状态
const loading = ref(false)
const registrations = ref([])
const selectedRows = ref([])
const currentPage = ref(1)
const pageSize = ref(20)
const total = ref(0)
const detailDialogVisible = ref(false)
const currentRegistration = ref({})

// 筛选表单
const filterForm = reactive({
  activityTitle: '',
  userName: '',
  status: '',
  dateRange: []
})

// 统计数据
const stats = reactive({
  total: 0,
  attended: 0,
  absent: 0,
  rate: 0
})

// 加载统计数据
const loadStats = async () => {
  try {
    const response = await api.get('/registrations/statistics/overview')
    const data = response.data
    
    stats.total = data.total || 0
    stats.attended = data.attended || 0
    stats.absent = data.absent || 0
    stats.rate = stats.total > 0 
      ? Math.round((stats.attended / stats.total) * 100) 
      : 0
  } catch (error) {
    console.error('加载统计数据失败:', error)
  }
}

// 加载报名列表
const loadRegistrations = async () => {
  try {
    loading.value = true
    
    const params = {
      page: currentPage.value,
      limit: pageSize.value
    }
    
    // 添加筛选参数
    if (filterForm.activityTitle) {
      params.activity_title = filterForm.activityTitle
    }
    if (filterForm.userName) {
      params.user_name = filterForm.userName
    }
    if (filterForm.status) {
      params.status = filterForm.status
    }
    if (filterForm.dateRange && filterForm.dateRange.length === 2) {
      params.start_date = filterForm.dateRange[0]
      params.end_date = filterForm.dateRange[1]
    }
    
    const response = await api.get('/registrations', { params })
    registrations.value = response.data.registrations || []
    total.value = response.data.total || 0
  } catch (error) {
    console.error('加载报名列表失败:', error)
    ElMessage.error('加载报名列表失败')
  } finally {
    loading.value = false
  }
}

// 搜索
const handleSearch = () => {
  currentPage.value = 1
  loadRegistrations()
}

// 重置筛选
const resetFilter = () => {
  filterForm.activityTitle = ''
  filterForm.userName = ''
  filterForm.status = ''
  filterForm.dateRange = []
  handleSearch()
}

// 选择行变化
const handleSelectionChange = (rows) => {
  selectedRows.value = rows
}

// 查看详情
const viewDetail = (row) => {
  currentRegistration.value = row
  detailDialogVisible.value = true
}

// 更新状态
const updateStatus = async (row) => {
  try {
    const { value: status } = await ElMessageBox.prompt(
      '请选择新的状态',
      '更新状态',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        inputPattern: /^(registered|attended|absent)$/,
        inputErrorMessage: '请输入: registered, attended 或 absent',
        inputValue: row.status,
        inputPlaceholder: 'registered/attended/absent'
      }
    )

    await api.put(`/registrations/${row.id}/status`, { status })
    ElMessage.success('状态更新成功')
    loadRegistrations()
    loadStats()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('更新状态失败:', error)
      ElMessage.error('更新状态失败')
    }
  }
}

// 批量更新状态
const batchUpdateStatus = async () => {
  try {
    const { value: status } = await ElMessageBox.prompt(
      `确定要批量更新 ${selectedRows.value.length} 条记录的状态吗？`,
      '批量更新状态',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        inputPattern: /^(registered|attended|absent)$/,
        inputErrorMessage: '请输入: registered, attended 或 absent',
        inputPlaceholder: 'registered/attended/absent'
      }
    )

    const ids = selectedRows.value.map(row => row.id)
    
    // 逐个更新
    let successCount = 0
    for (const id of ids) {
      try {
        await api.put(`/registrations/${id}/status`, { status })
        successCount++
      } catch (error) {
        console.error(`更新记录 ${id} 失败:`, error)
      }
    }
    
    ElMessage.success(`成功更新 ${successCount} 条记录`)
    loadRegistrations()
    loadStats()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('批量更新失败:', error)
      ElMessage.error('批量更新失败')
    }
  }
}

// 删除报名
const deleteRegistration = async (row) => {
  try {
    await ElMessageBox.confirm(
      '确定要删除这条报名记录吗？',
      '确认删除',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )

    await api.delete(`/registrations/${row.id}`)
    ElMessage.success('删除成功')
    loadRegistrations()
    loadStats()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除失败:', error)
      ElMessage.error('删除失败')
    }
  }
}

// 导出数据
const exportRegistrations = async () => {
  try {
    // 获取当前筛选条件下的所有报名数据
    const params = {
      page: 1,
      limit: 10000 // 获取足够多的数据
    }
    
    // 添加筛选参数
    if (filterForm.activityTitle) {
      params.activity_title = filterForm.activityTitle
    }
    if (filterForm.userName) {
      params.user_name = filterForm.userName
    }
    if (filterForm.status) {
      params.status = filterForm.status
    }
    if (filterForm.dateRange && filterForm.dateRange.length === 2) {
      params.start_date = filterForm.dateRange[0]
      params.end_date = filterForm.dateRange[1]
    }
    
    const response = await api.get('/registrations', { params })
    const allRegistrations = response.data.registrations || []
    
    // 构建导出数据
    const exportData = []
    
    // 添加标题行
    exportData.push(['报名数据导出报告'])
    exportData.push(['导出时间：' + new Date().toLocaleString('zh-CN')])
    exportData.push(['总报名数：' + allRegistrations.length])
    if (filterForm.activityTitle || filterForm.userName || filterForm.status || filterForm.dateRange?.length) {
      exportData.push(['筛选条件：已应用'])
    }
    exportData.push([])
    
    // 添加表头
    exportData.push([
      '活动名称',
      '用户姓名',
      '用户名',
      '部门',
      '职称',
      '邮箱',
      '报名时间',
      '活动时间',
      '活动地点',
      '状态',
      '学分',
      '反馈'
    ])
    
    // 添加报名数据
    allRegistrations.forEach(registration => {
      const statusMap = {
        registered: '已报名',
        attended: '已参加',
        absent: '未参加'
      }
      
      exportData.push([
        registration.activity_title,
        registration.user_name,
        registration.username,
        registration.department || '',
        registration.title || '',
        registration.email || '',
        new Date(registration.registration_time).toLocaleString('zh-CN'),
        new Date(registration.activity_start_time).toLocaleString('zh-CN'),
        registration.activity_location || '',
        statusMap[registration.status] || registration.status,
        registration.activity_credits || 0,
        registration.feedback || ''
      ])
    })
    
    // 添加统计信息
    exportData.push([])
    exportData.push(['统计信息'])
    const registeredCount = allRegistrations.filter(r => r.status === 'registered').length
    const attendedCount = allRegistrations.filter(r => r.status === 'attended').length
    const absentCount = allRegistrations.filter(r => r.status === 'absent').length
    
    exportData.push(['已报名数量', registeredCount])
    exportData.push(['已参加数量', attendedCount])
    exportData.push(['未参加数量', absentCount])
    exportData.push(['出席率', attendedCount > 0 ? `${Math.round((attendedCount / (attendedCount + absentCount)) * 100)}%` : '0%'])
    
    // 转换为CSV格式
    const csvContent = exportData.map(row => 
      row.map(cell => `"${cell}"`).join(',')
    ).join('\n')
    
    // 创建下载链接
    const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', `报名数据_${new Date().toISOString().slice(0, 10)}.csv`)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    
    ElMessage.success('报名数据导出成功')
  } catch (error) {
    console.error('导出失败:', error)
    ElMessage.error('报名数据导出失败')
  }
}

// 分页处理
const handleSizeChange = (val) => {
  pageSize.value = val
  loadRegistrations()
}

const handleCurrentChange = (val) => {
  currentPage.value = val
  loadRegistrations()
}

// 工具函数
const getStatusType = (status) => {
  const statusMap = {
    registered: '',
    attended: 'success',
    absent: 'danger'
  }
  return statusMap[status] || ''
}

const getStatusText = (status) => {
  const statusMap = {
    registered: '已报名',
    attended: '已参加',
    absent: '未参加'
  }
  return statusMap[status] || status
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

// 初始化
onMounted(() => {
  loadStats()
  loadRegistrations()
})
</script>

<style scoped>
.registrations-container {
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

.stats-row {
  margin-bottom: 20px;
}

.stat-card {
  height: 100%;
}

.stat-item {
  display: flex;
  align-items: center;
  padding: 20px;
}

.stat-icon {
  width: 60px;
  height: 60px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 20px;
  color: white;
  font-size: 24px;
}

.stat-content {
  flex: 1;
}

.stat-value {
  font-size: 28px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 5px;
}

.stat-label {
  font-size: 14px;
  color: #909399;
}

.list-card {
  min-height: 400px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.header-actions {
  display: flex;
  gap: 10px;
}

:deep(.el-table) {
  margin-bottom: 20px;
}

:deep(.el-pagination) {
  justify-content: center;
}

:deep(.el-descriptions__label) {
  font-weight: 600;
  width: 100px;
}
</style>