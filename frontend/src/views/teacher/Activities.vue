<template>
  <div class="activities-page">
    <!-- 页面标题和搜索 -->
    <div class="page-header">
      <div class="header-left">
        <h1>活动报名</h1>
        <p>浏览并报名参加感兴趣的教师发展活动</p>
      </div>
      <div class="header-right">
        <el-input
          v-model="searchQuery"
          placeholder="搜索活动名称或描述"
          style="width: 300px"
          clearable
          @input="handleSearch"
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>
      </div>
    </div>

    <!-- 筛选器 -->
    <div class="content-card filter-section">
      <div class="filter-group">
        <el-select v-model="filters.status" placeholder="活动状态" clearable @change="loadActivities">
          <el-option label="全部状态" value="" />
          <el-option label="报名中" value="published" />
        </el-select>
        
        <el-date-picker
          v-model="filters.dateRange"
          type="daterange"
          range-separator="至"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          format="YYYY-MM-DD"
          value-format="YYYY-MM-DD"
          @change="loadActivities"
        />
        
        <el-button @click="resetFilters">重置筛选</el-button>
      </div>
    </div>

    <!-- 活动列表 -->
    <div class="content-card">
      <div v-if="loading" class="loading-container">
        <el-skeleton :rows="3" animated />
      </div>
      
      <div v-else-if="activities.length === 0" class="empty-state">
        <el-empty description="暂无活动" />
      </div>
      
      <div v-else class="activities-grid">
        <div
          v-for="activity in activities"
          :key="activity.id"
          class="activity-card"
          @click="showActivityDetail(activity)"
        >
          <!-- 活动状态标签 -->
          <div class="activity-status">
            <el-tag v-if="activity.isRegistered" type="success" size="small">
              已报名
            </el-tag>
            <el-tag v-else-if="isActivityFull(activity)" type="danger" size="small">
              名额已满
            </el-tag>
            <el-tag v-else-if="isRegistrationClosed(activity)" type="warning" size="small">
              报名截止
            </el-tag>
            <el-tag v-else type="primary" size="small">
              可报名
            </el-tag>
          </div>

          <!-- 活动信息 -->
          <div class="activity-header">
            <h3>{{ activity.title }}</h3>
            <div class="activity-meta">
              <span class="meta-item">
                <el-icon><User /></el-icon>
                {{ activity.instructor }}
              </span>
              <span class="meta-item">
                <el-icon><Medal /></el-icon>
                {{ activity.credits }}学分
              </span>
            </div>
          </div>

          <div class="activity-content">
            <p class="activity-description">{{ activity.description }}</p>
            
            <div class="activity-details">
              <div class="detail-item">
                <el-icon><Calendar /></el-icon>
                <span>{{ formatDateTime(activity.start_time) }}</span>
              </div>
              <div class="detail-item">
                <el-icon><Location /></el-icon>
                <span>{{ activity.location }}</span>
              </div>
              <div class="detail-item">
                <el-icon><Users /></el-icon>
                <span>{{ activity.current_participants }}/{{ activity.max_participants || '不限' }}</span>
              </div>
            </div>
          </div>

          <div class="activity-footer">
            <div class="registration-info">
              <span v-if="activity.registration_deadline" class="deadline">
                报名截止：{{ formatDate(activity.registration_deadline) }}
              </span>
            </div>
            <el-button
              v-if="!activity.isRegistered"
              type="primary"
              size="small"
              :disabled="!canRegister(activity)"
              @click.stop="handleRegister(activity)"
            >
              立即报名
            </el-button>
            <el-button v-else type="success" size="small" disabled>
              已报名
            </el-button>
          </div>
        </div>
      </div>

      <!-- 分页 -->
      <div v-if="pagination.total > 0" class="pagination-container">
        <el-pagination
          v-model:current-page="pagination.current"
          v-model:page-size="pagination.pageSize"
          :total="pagination.total"
          :page-sizes="[6, 12, 24]"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="loadActivities"
          @current-change="loadActivities"
        />
      </div>
    </div>

    <!-- 活动详情对话框 -->
    <el-dialog
      v-model="detailDialogVisible"
      :title="selectedActivity?.title"
      width="800px"
      destroy-on-close
    >
      <div v-if="selectedActivity" class="activity-detail">
        <div class="detail-header">
          <div class="detail-meta">
            <el-tag :type="selectedActivity.isRegistered ? 'success' : 'primary'">
              {{ selectedActivity.isRegistered ? '已报名' : '未报名' }}
            </el-tag>
            <span class="credits">{{ selectedActivity.credits }}学分</span>
          </div>
        </div>

        <div class="detail-content">
          <div class="detail-section">
            <h4>活动描述</h4>
            <p>{{ selectedActivity.description }}</p>
          </div>

          <div class="detail-section">
            <h4>活动信息</h4>
            <div class="info-grid">
              <div class="info-item">
                <label>主讲人：</label>
                <span>{{ selectedActivity.instructor }}</span>
              </div>
              <div class="info-item">
                <label>开始时间：</label>
                <span>{{ formatDateTime(selectedActivity.start_time) }}</span>
              </div>
              <div class="info-item">
                <label>结束时间：</label>
                <span>{{ formatDateTime(selectedActivity.end_time) }}</span>
              </div>
              <div class="info-item">
                <label>活动地点：</label>
                <span>{{ selectedActivity.location }}</span>
              </div>
              <div class="info-item">
                <label>报名人数：</label>
                <span>{{ selectedActivity.current_participants }}/{{ selectedActivity.max_participants || '不限' }}</span>
              </div>
              <div v-if="selectedActivity.registration_deadline" class="info-item">
                <label>报名截止：</label>
                <span>{{ formatDateTime(selectedActivity.registration_deadline) }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <template #footer>
        <div class="dialog-footer">
          <el-button @click="detailDialogVisible = false">关闭</el-button>
          <el-button
            v-if="selectedActivity && !selectedActivity.isRegistered"
            type="primary"
            :disabled="!canRegister(selectedActivity)"
            :loading="registerLoading"
            @click="handleRegister(selectedActivity)"
          >
            立即报名
          </el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import api from '@/utils/api'

const loading = ref(false)
const registerLoading = ref(false)
const searchQuery = ref('')
const detailDialogVisible = ref(false)
const selectedActivity = ref(null)

const activities = ref([])
const pagination = reactive({
  current: 1,
  pageSize: 6,
  total: 0
})

const filters = reactive({
  status: '',
  dateRange: null
})

// 加载活动列表
const loadActivities = async () => {
  loading.value = true
  try {
    const params = {
      page: pagination.current,
      limit: pagination.pageSize,
      search: searchQuery.value
    }

    if (filters.status) {
      params.status = filters.status
    }

    const response = await api.get('/activities', { params })
    activities.value = response.data.activities
    Object.assign(pagination, response.data.pagination)
  } catch (error) {
    ElMessage.error('加载活动列表失败')
    console.error(error)
  } finally {
    loading.value = false
  }
}

// 搜索处理
const handleSearch = () => {
  pagination.current = 1
  loadActivities()
}

// 重置筛选
const resetFilters = () => {
  filters.status = ''
  filters.dateRange = null
  searchQuery.value = ''
  pagination.current = 1
  loadActivities()
}

// 格式化日期时间
const formatDateTime = (dateStr) => {
  return new Date(dateStr).toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

// 格式化日期
const formatDate = (dateStr) => {
  return new Date(dateStr).toLocaleDateString('zh-CN')
}

// 检查是否可以报名
const canRegister = (activity) => {
  // 已报名
  if (activity.isRegistered) return false
  
  // 名额已满
  if (isActivityFull(activity)) return false
  
  // 报名已截止
  if (isRegistrationClosed(activity)) return false
  
  // 活动已开始
  if (new Date() > new Date(activity.start_time)) return false
  
  return true
}

// 检查活动是否已满
const isActivityFull = (activity) => {
  return activity.max_participants && 
         activity.current_participants >= activity.max_participants
}

// 检查报名是否已截止
const isRegistrationClosed = (activity) => {
  return activity.registration_deadline && 
         new Date() > new Date(activity.registration_deadline)
}

// 显示活动详情
const showActivityDetail = (activity) => {
  selectedActivity.value = activity
  detailDialogVisible.value = true
}

// 处理报名
const handleRegister = async (activity) => {
  try {
    await ElMessageBox.confirm(
      `确定要报名参加"${activity.title}"吗？`,
      '确认报名',
      {
        confirmButtonText: '确定报名',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    registerLoading.value = true
    
    await api.post('/registrations', {
      activity_id: activity.id
    })
    
    ElMessage.success('报名成功！')
    
    // 更新活动状态
    activity.isRegistered = true
    activity.current_participants += 1
    
    // 关闭对话框
    detailDialogVisible.value = false
    
  } catch (error) {
    if (error === 'cancel') return
    
    const message = error.response?.data?.error || '报名失败'
    ElMessage.error(message)
  } finally {
    registerLoading.value = false
  }
}

onMounted(() => {
  loadActivities()
})
</script>

<style scoped>
.activities-page {
  max-width: 1200px;
  margin: 0 auto;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  margin-bottom: 24px;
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

.filter-section {
  margin-bottom: 24px;
}

.filter-group {
  display: flex;
  gap: 16px;
  align-items: center;
  flex-wrap: wrap;
}

.activities-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(380px, 1fr));
  gap: 20px;
  margin-bottom: 24px;
}

.activity-card {
  border: 1px solid #e4e7ed;
  border-radius: 12px;
  padding: 20px;
  cursor: pointer;
  transition: all 0.3s;
  position: relative;
  background: white;
}

.activity-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
  border-color: #409eff;
}

.activity-status {
  position: absolute;
  top: 16px;
  right: 16px;
}

.activity-header {
  margin-bottom: 16px;
  padding-right: 80px;
}

.activity-header h3 {
  font-size: 18px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 8px;
  line-height: 1.4;
}

.activity-meta {
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
}

.meta-item {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 14px;
  color: #606266;
}

.activity-description {
  color: #606266;
  font-size: 14px;
  line-height: 1.6;
  margin-bottom: 16px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.activity-details {
  margin-bottom: 16px;
}

.detail-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: #909399;
  margin-bottom: 4px;
}

.detail-item:last-child {
  margin-bottom: 0;
}

.activity-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 16px;
  border-top: 1px solid #f0f2f5;
}

.deadline {
  font-size: 12px;
  color: #e6a23c;
}

.loading-container,
.empty-state {
  padding: 40px;
  text-align: center;
}

.pagination-container {
  display: flex;
  justify-content: center;
  margin-top: 32px;
}

/* 活动详情对话框样式 */
.activity-detail {
  max-height: 600px;
  overflow-y: auto;
}

.detail-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
  padding-bottom: 16px;
  border-bottom: 1px solid #f0f2f5;
}

.detail-meta {
  display: flex;
  gap: 12px;
  align-items: center;
}

.credits {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 14px;
  font-weight: 500;
}

.detail-section {
  margin-bottom: 24px;
}

.detail-section h4 {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 12px;
}

.detail-section p {
  color: #606266;
  line-height: 1.6;
}

.info-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
}

.info-item {
  display: flex;
  align-items: center;
}

.info-item label {
  font-weight: 500;
  color: #909399;
  min-width: 80px;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

@media (max-width: 768px) {
  .page-header {
    flex-direction: column;
    gap: 16px;
    align-items: stretch;
  }

  .header-right {
    width: 100%;
  }

  .header-right .el-input {
    width: 100% !important;
  }

  .activities-grid {
    grid-template-columns: 1fr;
  }

  .filter-group {
    flex-direction: column;
    align-items: stretch;
  }

  .info-grid {
    grid-template-columns: 1fr;
  }
}
</style>