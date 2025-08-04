<template>
  <div class="activity-detail-container">
    <div class="page-header">
      <div class="header-left">
        <el-button
          text
          @click="goBack"
        >
          <el-icon><ArrowLeft /></el-icon>
          返回活动列表
        </el-button>
      </div>
      <div class="header-actions">
        <el-button
          type="primary"
          @click="editActivity"
        >
          <el-icon><Edit /></el-icon>
          编辑活动
        </el-button>
        <el-button
          :type="activity.status === 'published' ? 'warning' : 'success'"
          @click="toggleStatus"
        >
          <el-icon><Switch /></el-icon>
          {{ activity.status === 'published' ? '下架活动' : '发布活动' }}
        </el-button>
        <el-button
          type="danger"
          @click="deleteActivity"
        >
          <el-icon><Delete /></el-icon>
          删除活动
        </el-button>
      </div>
    </div>

    <div v-loading="loading" class="detail-content">
      <!-- 活动基本信息 -->
      <el-card class="info-card">
        <template #header>
          <div class="card-header">
            <h2>{{ activity.title }}</h2>
            <el-tag
              :type="getStatusType(activity.status)"
              size="large"
            >
              {{ getStatusText(activity.status) }}
            </el-tag>
          </div>
        </template>

        <el-descriptions :column="2" border>
          <el-descriptions-item label="活动时间" :span="2">
            <el-icon><Clock /></el-icon>
            {{ formatDateTime(activity.start_time) }} 至 {{ formatDateTime(activity.end_time) }}
          </el-descriptions-item>
          <el-descriptions-item label="活动地点">
            <el-icon><Location /></el-icon>
            {{ activity.location }}
          </el-descriptions-item>
          <el-descriptions-item label="主讲人">
            <el-icon><User /></el-icon>
            {{ activity.instructor }}
          </el-descriptions-item>
          <el-descriptions-item label="最大参与人数">
            {{ activity.max_participants || '不限' }}
          </el-descriptions-item>
          <el-descriptions-item label="学分">
            {{ activity.credits }} 学分
          </el-descriptions-item>
          <el-descriptions-item label="报名截止时间" :span="2">
            {{ formatDateTime(activity.registration_deadline) }}
          </el-descriptions-item>
          <el-descriptions-item label="活动描述" :span="2">
            {{ activity.description || '暂无描述' }}
          </el-descriptions-item>
        </el-descriptions>
      </el-card>

      <!-- 报名统计 -->
      <el-card class="stats-card">
        <template #header>
          <div class="card-header">
            <span>报名统计</span>
            <el-button
              type="primary"
              text
              @click="refreshStats"
            >
              <el-icon><Refresh /></el-icon>
              刷新数据
            </el-button>
          </div>
        </template>

        <el-row :gutter="20">
          <el-col :span="6">
            <div class="stat-item">
              <div class="stat-value">{{ stats.total }}</div>
              <div class="stat-label">总报名人数</div>
            </div>
          </el-col>
          <el-col :span="6">
            <div class="stat-item">
              <div class="stat-value">{{ stats.attended }}</div>
              <div class="stat-label">已参加</div>
            </div>
          </el-col>
          <el-col :span="6">
            <div class="stat-item">
              <div class="stat-value">{{ stats.absent }}</div>
              <div class="stat-label">未参加</div>
            </div>
          </el-col>
          <el-col :span="6">
            <div class="stat-item">
              <div class="stat-value">{{ stats.completion_rate }}%</div>
              <div class="stat-label">完成率</div>
            </div>
          </el-col>
        </el-row>
      </el-card>

      <!-- 报名人员列表 -->
      <el-card class="registrations-card">
        <template #header>
          <div class="card-header">
            <span>报名人员列表</span>
            <div class="header-actions">
              <el-button
                type="primary"
                @click="exportRegistrations"
              >
                <el-icon><Download /></el-icon>
                导出名单
              </el-button>
            </div>
          </div>
        </template>

        <el-table
          :data="registrations"
          style="width: 100%"
          stripe
        >
          <el-table-column
            prop="user_name"
            label="姓名"
            width="120"
          />
          <el-table-column
            prop="username"
            label="用户名"
            width="120"
          />
          <el-table-column
            prop="department"
            label="部门"
            width="150"
          />
          <el-table-column
            prop="title"
            label="职称"
            width="100"
          />
          <el-table-column
            prop="registration_time"
            label="报名时间"
            width="180"
          >
            <template #default="{ row }">
              {{ formatDateTime(row.registration_time) }}
            </template>
          </el-table-column>
          <el-table-column
            prop="status"
            label="状态"
            width="100"
          >
            <template #default="{ row }">
              <el-tag
                :type="getRegistrationStatusType(row.status)"
                size="small"
              >
                {{ getRegistrationStatusText(row.status) }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column
            prop="feedback"
            label="反馈"
            min-width="200"
            show-overflow-tooltip
          />
          <el-table-column
            label="操作"
            width="150"
            fixed="right"
          >
            <template #default="{ row }">
              <el-button
                type="primary"
                size="small"
                text
                @click="updateRegistrationStatus(row)"
              >
                更新状态
              </el-button>
              <el-button
                type="danger"
                size="small"
                text
                @click="removeRegistration(row)"
              >
                移除
              </el-button>
            </template>
          </el-table-column>
        </el-table>

        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="totalRegistrations"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </el-card>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  ArrowLeft,
  Edit,
  Delete,
  Switch,
  Clock,
  Location,
  User,
  Refresh,
  Download
} from '@element-plus/icons-vue'
import api from '@/utils/api'

const route = useRoute()
const router = useRouter()

const loading = ref(false)
const activity = ref({})
const stats = reactive({
  total: 0,
  attended: 0,
  absent: 0,
  completion_rate: 0
})
const registrations = ref([])
const currentPage = ref(1)
const pageSize = ref(20)
const totalRegistrations = ref(0)

// 返回活动列表
const goBack = () => {
  router.push('/admin/activities')
}

// 编辑活动
const editActivity = () => {
  router.push(`/admin/activities/edit/${route.params.id}`)
}

// 切换活动状态
const toggleStatus = async () => {
  const newStatus = activity.value.status === 'published' ? 'draft' : 'published'
  const statusText = newStatus === 'published' ? '发布' : '下架'
  
  try {
    await ElMessageBox.confirm(
      `确定要${statusText}该活动吗？`,
      '确认操作',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )

    await api.put(`/activities/${route.params.id}/status`, {
      status: newStatus
    })

    ElMessage.success(`活动已${statusText}`)
    loadActivity()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('更新活动状态失败:', error)
      ElMessage.error('更新活动状态失败')
    }
  }
}

// 删除活动
const deleteActivity = async () => {
  try {
    await ElMessageBox.confirm(
      '删除活动将同时删除所有相关的报名记录，确定要删除吗？',
      '警告',
      {
        confirmButtonText: '确定删除',
        cancelButtonText: '取消',
        type: 'error'
      }
    )

    await api.delete(`/activities/${route.params.id}`)
    ElMessage.success('活动删除成功')
    router.push('/admin/activities')
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除活动失败:', error)
      ElMessage.error('删除活动失败')
    }
  }
}

// 加载活动详情
const loadActivity = async () => {
  try {
    loading.value = true
    const response = await api.get(`/activities/${route.params.id}`)
    activity.value = response.data
  } catch (error) {
    console.error('加载活动详情失败:', error)
    ElMessage.error('加载活动详情失败')
  } finally {
    loading.value = false
  }
}

// 加载报名统计
const loadStats = async () => {
  try {
    const response = await api.get(`/registrations/activity/${route.params.id}`)
    const data = response.data
    
    stats.total = data.total || 0
    stats.attended = data.attended || 0
    stats.absent = data.absent || 0
    stats.completion_rate = stats.total > 0 
      ? Math.round((stats.attended / stats.total) * 100) 
      : 0
  } catch (error) {
    console.error('加载报名统计失败:', error)
  }
}

// 加载报名人员列表
const loadRegistrations = async () => {
  try {
    const response = await api.get(`/registrations/activity/${route.params.id}`, {
      params: {
        page: currentPage.value,
        limit: pageSize.value
      }
    })
    
    registrations.value = response.data.registrations || []
    totalRegistrations.value = response.data.total || 0
  } catch (error) {
    console.error('加载报名列表失败:', error)
    ElMessage.error('加载报名列表失败')
  }
}

// 刷新统计数据
const refreshStats = () => {
  loadStats()
  loadRegistrations()
}

// 导出报名名单
const exportRegistrations = async () => {
  try {
    const response = await api.get(`/registrations/activity/${route.params.id}/export`, {
      responseType: 'blob'
    })
    
    const blob = new Blob([response.data], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${activity.value.title}_报名名单.csv`
    link.click()
    window.URL.revokeObjectURL(url)
    
    ElMessage.success('导出成功')
  } catch (error) {
    console.error('导出失败:', error)
    ElMessage.error('导出失败')
  }
}

// 更新报名状态
const updateRegistrationStatus = async (registration) => {
  try {
    const newStatus = await ElMessageBox.prompt('请选择新的状态', '更新状态', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      inputPattern: /^(registered|attended|absent)$/,
      inputErrorMessage: '请输入: registered, attended 或 absent',
      inputValue: registration.status,
      inputPlaceholder: 'registered/attended/absent'
    })

    await api.put(`/registrations/${registration.id}/status`, {
      status: newStatus.value
    })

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

// 移除报名
const removeRegistration = async (registration) => {
  try {
    await ElMessageBox.confirm(
      '确定要移除该报名记录吗？',
      '确认移除',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )

    await api.delete(`/registrations/${registration.id}`)
    ElMessage.success('移除成功')
    loadRegistrations()
    loadStats()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('移除失败:', error)
      ElMessage.error('移除失败')
    }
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
    draft: 'info',
    published: 'success',
    ended: 'danger'
  }
  return statusMap[status] || 'info'
}

const getStatusText = (status) => {
  const statusMap = {
    draft: '草稿',
    published: '已发布',
    ended: '已结束'
  }
  return statusMap[status] || status
}

const getRegistrationStatusType = (status) => {
  const statusMap = {
    registered: '',
    attended: 'success',
    absent: 'danger'
  }
  return statusMap[status] || ''
}

const getRegistrationStatusText = (status) => {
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

onMounted(() => {
  loadActivity()
  loadStats()
  loadRegistrations()
})
</script>

<style scoped>
.activity-detail-container {
  padding: 20px;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.header-actions {
  display: flex;
  gap: 10px;
}

.detail-content {
  max-width: 1400px;
  margin: 0 auto;
}

.info-card,
.stats-card,
.registrations-card {
  margin-bottom: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-header h2 {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
}

.stat-item {
  text-align: center;
  padding: 20px;
}

.stat-value {
  font-size: 32px;
  font-weight: 600;
  color: #409EFF;
  margin-bottom: 10px;
}

.stat-label {
  font-size: 14px;
  color: #909399;
}

:deep(.el-descriptions__label) {
  font-weight: 600;
  width: 140px;
}

:deep(.el-descriptions__content) {
  color: #606266;
}

:deep(.el-table) {
  margin-bottom: 20px;
}

:deep(.el-pagination) {
  justify-content: center;
}
</style>