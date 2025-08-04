<template>
  <div class="registrations-page">
    <!-- 页面标题 -->
    <div class="page-header">
      <div class="header-left">
        <h1>我的活动</h1>
        <p>管理您已报名和参加过的活动</p>
      </div>
      <div class="header-right">
        <el-select
          v-model="statusFilter"
          placeholder="筛选状态"
          style="width: 150px"
          @change="loadRegistrations"
        >
          <el-option label="全部" value="" />
          <el-option label="已报名" value="registered" />
          <el-option label="已参加" value="attended" />
          <el-option label="缺席" value="absent" />
        </el-select>
      </div>
    </div>

    <!-- 统计卡片 -->
    <div class="stats-section">
      <div class="stat-card">
        <div class="stat-icon registered">
          <el-icon size="24"><Calendar /></el-icon>
        </div>
        <div class="stat-content">
          <div class="stat-value">{{ stats.registered }}</div>
          <div class="stat-label">已报名</div>
        </div>
      </div>
      
      <div class="stat-card">
        <div class="stat-icon attended">
          <el-icon size="24"><Check /></el-icon>
        </div>
        <div class="stat-content">
          <div class="stat-value">{{ stats.attended }}</div>
          <div class="stat-label">已参加</div>
        </div>
      </div>
      
      <div class="stat-card">
        <div class="stat-icon credits">
          <el-icon size="24"><Medal /></el-icon>
        </div>
        <div class="stat-content">
          <div class="stat-value">{{ stats.totalCredits }}</div>
          <div class="stat-label">获得学分</div>
        </div>
      </div>
    </div>

    <!-- 活动列表 -->
    <div class="content-card">
      <div v-if="loading" class="loading-container">
        <el-skeleton :rows="3" animated />
      </div>
      
      <div v-else-if="registrations.length === 0" class="empty-state">
        <el-empty description="暂无活动记录">
          <el-button type="primary" @click="$router.push('/teacher/activities')">
            去报名活动
          </el-button>
        </el-empty>
      </div>
      
      <div v-else>
        <!-- 时间轴展示 -->
        <el-timeline class="activity-timeline">
          <el-timeline-item
            v-for="registration in registrations"
            :key="registration.id"
            :color="getTimelineColor(registration.status)"
            :icon="getTimelineIcon(registration.status)"
            size="large"
          >
            <div class="timeline-content">
              <div class="activity-card">
                <div class="card-header">
                  <div class="activity-info">
                    <h3>{{ registration.title }}</h3>
                    <div class="activity-meta">
                      <span class="meta-item">
                        <el-icon><User /></el-icon>
                        {{ registration.instructor }}
                      </span>
                      <span class="meta-item">
                        <el-icon><Medal /></el-icon>
                        {{ registration.credits }}学分
                      </span>
                      <el-tag :type="getStatusType(registration.status)" size="small">
                        {{ getStatusText(registration.status) }}
                      </el-tag>
                    </div>
                  </div>
                </div>

                <div class="card-content">
                  <p class="activity-description">{{ registration.description }}</p>
                  
                  <div class="activity-details">
                    <div class="detail-row">
                      <div class="detail-item">
                        <el-icon><Calendar /></el-icon>
                        <span>{{ formatDateTime(registration.start_time) }}</span>
                      </div>
                      <div class="detail-item">
                        <el-icon><Clock /></el-icon>
                        <span>{{ formatDateTime(registration.end_time) }}</span>
                      </div>
                    </div>
                    <div class="detail-row">
                      <div class="detail-item">
                        <el-icon><Location /></el-icon>
                        <span>{{ registration.location }}</span>
                      </div>
                      <div class="detail-item">
                        <el-icon><Timer /></el-icon>
                        <span>报名时间：{{ formatDateTime(registration.registration_time) }}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div class="card-footer">
                  <div class="footer-left">
                    <span v-if="registration.feedback" class="has-feedback">
                      <el-icon><Document /></el-icon>
                      已提交感想
                    </span>
                  </div>
                  <div class="footer-right">
                    <!-- 取消报名按钮 -->
                    <el-button
                      v-if="registration.status === 'registered' && canCancelRegistration(registration)"
                      size="small"
                      type="danger"
                      plain
                      @click="cancelRegistration(registration)"
                    >
                      取消报名
                    </el-button>
                    
                    <!-- 提交感想按钮 -->
                    <el-button
                      v-if="canSubmitFeedback(registration)"
                      size="small"
                      type="primary"
                      @click="showFeedbackDialog(registration)"
                    >
                      {{ registration.feedback ? '修改感想' : '提交感想' }}
                    </el-button>
                    
                    <!-- 查看感想按钮 -->
                    <el-button
                      v-if="registration.feedback"
                      size="small"
                      type="info"
                      plain
                      @click="viewFeedback(registration)"
                    >
                      查看感想
                    </el-button>
                  </div>
                </div>
              </div>
            </div>
          </el-timeline-item>
        </el-timeline>

        <!-- 分页 -->
        <div v-if="pagination.total > pagination.pageSize" class="pagination-container">
          <el-pagination
            v-model:current-page="pagination.current"
            v-model:page-size="pagination.pageSize"
            :total="pagination.total"
            :page-sizes="[5, 10, 20]"
            layout="total, sizes, prev, pager, next, jumper"
            @size-change="loadRegistrations"
            @current-change="loadRegistrations"
          />
        </div>
      </div>
    </div>

    <!-- 培训感想对话框 -->
    <el-dialog
      v-model="feedbackDialogVisible"
      :title="feedbackDialogTitle"
      width="600px"
      @close="resetFeedbackForm"
    >
      <el-form ref="feedbackFormRef" :model="feedbackForm" :rules="feedbackRules">
        <el-form-item label="活动名称">
          <el-input v-model="selectedRegistration?.title" disabled />
        </el-form-item>
        <el-form-item label="培训感想" prop="feedback">
          <el-input
            v-model="feedbackForm.feedback"
            type="textarea"
            :rows="8"
            placeholder="请分享您的学习心得和收获..."
            maxlength="1000"
            show-word-limit
          />
        </el-form-item>
      </el-form>
      
      <template #footer>
        <el-button @click="feedbackDialogVisible = false">取消</el-button>
        <el-button
          type="primary"
          :loading="feedbackLoading"
          @click="submitFeedback"
        >
          提交
        </el-button>
      </template>
    </el-dialog>

    <!-- 查看感想对话框 -->
    <el-dialog
      v-model="viewFeedbackDialogVisible"
      title="培训感想"
      width="600px"
    >
      <div v-if="selectedRegistration" class="feedback-content">
        <div class="feedback-header">
          <h4>{{ selectedRegistration.title }}</h4>
          <div class="feedback-meta">
            <span>{{ formatDateTime(selectedRegistration.start_time) }}</span>
            <el-tag type="success" size="small">{{ selectedRegistration.credits }}学分</el-tag>
          </div>
        </div>
        <div class="feedback-text">
          {{ selectedRegistration.feedback }}
        </div>
      </div>
      
      <template #footer>
        <el-button @click="viewFeedbackDialogVisible = false">关闭</el-button>
        <el-button type="primary" @click="editFeedback">修改感想</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import api from '@/utils/api'

const loading = ref(false)
const feedbackLoading = ref(false)
const statusFilter = ref('')
const feedbackDialogVisible = ref(false)
const viewFeedbackDialogVisible = ref(false)
const selectedRegistration = ref(null)
const feedbackFormRef = ref()

const registrations = ref([])
const stats = ref({
  registered: 0,
  attended: 0,
  totalCredits: 0
})

const pagination = reactive({
  current: 1,
  pageSize: 10,
  total: 0
})

const feedbackForm = reactive({
  feedback: ''
})

const feedbackRules = {
  feedback: [
    { required: true, message: '请输入培训感想', trigger: 'blur' },
    { min: 10, message: '感想内容不能少于10个字符', trigger: 'blur' }
  ]
}

const feedbackDialogTitle = computed(() => {
  return selectedRegistration.value?.feedback ? '修改培训感想' : '提交培训感想'
})

// 加载报名记录
const loadRegistrations = async () => {
  loading.value = true
  try {
    const params = {
      page: pagination.current,
      limit: pagination.pageSize
    }
    
    if (statusFilter.value) {
      params.status = statusFilter.value
    }

    const response = await api.get('/registrations/my', { params })
    registrations.value = response.data.registrations
    Object.assign(pagination, response.data.pagination)
    
    // 计算统计数据
    calculateStats()
  } catch (error) {
    ElMessage.error('加载活动记录失败')
    console.error(error)
  } finally {
    loading.value = false
  }
}

// 计算统计数据
const calculateStats = () => {
  stats.value.registered = registrations.value.filter(r => r.status === 'registered').length
  stats.value.attended = registrations.value.filter(r => r.status === 'attended').length
  stats.value.totalCredits = registrations.value
    .filter(r => r.status === 'attended')
    .reduce((sum, r) => sum + r.credits, 0)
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

// 获取状态类型
const getStatusType = (status) => {
  const map = {
    'registered': 'warning',
    'attended': 'success',
    'absent': 'danger'
  }
  return map[status] || 'info'
}

// 获取状态文本
const getStatusText = (status) => {
  const map = {
    'registered': '已报名',
    'attended': '已参加',
    'absent': '缺席'
  }
  return map[status] || '未知'
}

// 获取时间轴颜色
const getTimelineColor = (status) => {
  const map = {
    'registered': '#E6A23C',
    'attended': '#67C23A',
    'absent': '#F56C6C'
  }
  return map[status] || '#909399'
}

// 获取时间轴图标
const getTimelineIcon = (status) => {
  const map = {
    'registered': 'Clock',
    'attended': 'Check',
    'absent': 'Close'
  }
  return map[status] || 'InfoFilled'
}

// 检查是否可以取消报名
const canCancelRegistration = (registration) => {
  // 活动还未开始才能取消
  return new Date() < new Date(registration.start_time)
}

// 检查是否可以提交感想
const canSubmitFeedback = (registration) => {
  // 活动已结束且状态为已参加
  return registration.status === 'attended' && new Date() > new Date(registration.end_time)
}

// 取消报名
const cancelRegistration = async (registration) => {
  try {
    await ElMessageBox.confirm(
      `确定要取消报名"${registration.title}"吗？`,
      '确认取消',
      {
        confirmButtonText: '确定取消',
        cancelButtonText: '保留报名',
        type: 'warning'
      }
    )
    
    await api.delete(`/registrations/${registration.id}`)
    ElMessage.success('取消报名成功')
    
    // 重新加载数据
    loadRegistrations()
  } catch (error) {
    if (error === 'cancel') return
    
    const message = error.response?.data?.error || '取消报名失败'
    ElMessage.error(message)
  }
}

// 显示感想对话框
const showFeedbackDialog = (registration) => {
  selectedRegistration.value = registration
  feedbackForm.feedback = registration.feedback || ''
  feedbackDialogVisible.value = true
}

// 查看感想
const viewFeedback = (registration) => {
  selectedRegistration.value = registration
  viewFeedbackDialogVisible.value = true
}

// 编辑感想
const editFeedback = () => {
  viewFeedbackDialogVisible.value = false
  showFeedbackDialog(selectedRegistration.value)
}

// 提交感想
const submitFeedback = () => {
  if (!feedbackFormRef.value) return
  
  feedbackFormRef.value.validate(async (valid) => {
    if (!valid) return
    
    feedbackLoading.value = true
    
    try {
      await api.put(`/registrations/${selectedRegistration.value.id}/feedback`, {
        feedback: feedbackForm.feedback
      })
      
      ElMessage.success('感想提交成功')
      
      // 更新本地数据
      const registration = registrations.value.find(r => r.id === selectedRegistration.value.id)
      if (registration) {
        registration.feedback = feedbackForm.feedback
      }
      
      feedbackDialogVisible.value = false
    } catch (error) {
      const message = error.response?.data?.error || '提交失败'
      ElMessage.error(message)
    } finally {
      feedbackLoading.value = false
    }
  })
}

// 重置感想表单
const resetFeedbackForm = () => {
  feedbackForm.feedback = ''
  feedbackFormRef.value?.clearValidate()
  selectedRegistration.value = null
}

onMounted(() => {
  loadRegistrations()
})
</script>

<style scoped>
.registrations-page {
  max-width: 1000px;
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

.stats-section {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 20px;
  margin-bottom: 32px;
}

.stat-card {
  background: white;
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  display: flex;
  align-items: center;
  gap: 16px;
}

.stat-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
}

.stat-icon.registered {
  background: linear-gradient(135deg, #E6A23C 0%, #F4A13A 100%);
}

.stat-icon.attended {
  background: linear-gradient(135deg, #67C23A 0%, #85CE61 100%);
}

.stat-icon.credits {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.stat-value {
  font-size: 24px;
  font-weight: 700;
  color: #303133;
  line-height: 1;
}

.stat-label {
  font-size: 14px;
  color: #909399;
  margin-top: 4px;
}

.activity-timeline {
  padding: 0 20px;
}

:deep(.el-timeline-item__content) {
  padding-bottom: 32px;
}

.timeline-content {
  margin-left: 16px;
}

.activity-card {
  background: white;
  border: 1px solid #e4e7ed;
  border-radius: 12px;
  padding: 24px;
  transition: all 0.3s;
}

.activity-card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  border-color: #409EFF;
}

.card-header {
  margin-bottom: 16px;
}

.activity-info h3 {
  font-size: 18px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 8px;
}

.activity-meta {
  display: flex;
  gap: 16px;
  align-items: center;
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
  line-height: 1.6;
  margin-bottom: 16px;
}

.activity-details {
  margin-bottom: 20px;
}

.detail-row {
  display: flex;
  gap: 32px;
  margin-bottom: 8px;
}

.detail-row:last-child {
  margin-bottom: 0;
}

.detail-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  color: #909399;
  flex: 1;
}

.card-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 16px;
  border-top: 1px solid #f0f2f5;
}

.has-feedback {
  display: flex;
  align-items: center;
  gap: 4px;
  color: #67C23A;
  font-size: 14px;
}

.footer-right {
  display: flex;
  gap: 8px;
}

.loading-container,
.empty-state {
  padding: 60px 20px;
  text-align: center;
}

.pagination-container {
  display: flex;
  justify-content: center;
  margin-top: 32px;
}

/* 感想对话框样式 */
.feedback-content {
  max-height: 400px;
  overflow-y: auto;
}

.feedback-header {
  margin-bottom: 20px;
  padding-bottom: 16px;
  border-bottom: 1px solid #f0f2f5;
}

.feedback-header h4 {
  font-size: 18px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 8px;
}

.feedback-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  color: #909399;
  font-size: 14px;
}

.feedback-text {
  background: #f8f9fa;
  border-radius: 8px;
  padding: 16px;
  line-height: 1.6;
  color: #606266;
  white-space: pre-wrap;
}

@media (max-width: 768px) {
  .page-header {
    flex-direction: column;
    gap: 16px;
    align-items: stretch;
  }

  .stats-section {
    grid-template-columns: 1fr;
  }

  .detail-row {
    flex-direction: column;
    gap: 8px;
  }

  .card-footer {
    flex-direction: column;
    gap: 12px;
    align-items: stretch;
  }

  .footer-right {
    justify-content: center;
  }

  .activity-timeline {
    padding: 0 8px;
  }
}
</style>