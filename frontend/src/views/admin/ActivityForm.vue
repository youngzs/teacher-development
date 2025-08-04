<template>
  <div class="activity-form">
    <!-- 页面头部 -->
    <div class="page-header">
      <div class="header-left">
        <el-button 
          @click="goBack" 
          :icon="ArrowLeft" 
          type="text" 
          class="back-button"
        >
          返回活动列表
        </el-button>
        <div class="header-content">
          <h1>{{ isEditMode ? '编辑活动' : '创建活动' }}</h1>
          <p>{{ isEditMode ? '修改活动信息和设置' : '创建新的培训活动，填写详细信息' }}</p>
        </div>
      </div>
      <div class="header-actions">
        <el-button @click="previewActivity" :icon="View">
          预览
        </el-button>
        <el-button 
          type="primary" 
          @click="saveActivity" 
          :loading="submitLoading"
          :icon="Check"
        >
          {{ isEditMode ? '更新活动' : '创建活动' }}
        </el-button>
      </div>
    </div>

    <!-- 表单内容 -->
    <div class="form-container">
      <el-form
        ref="activityFormRef"
        :model="activityForm"
        :rules="formRules"
        label-width="100px"
        size="large"
      >
        <!-- 基本信息 -->
        <div class="form-section">
          <div class="section-header">
            <h3>基本信息</h3>
            <p>活动的基础信息设置</p>
          </div>
          
          <div class="form-grid">
            <el-form-item label="活动标题" prop="title" class="full-width">
              <el-input
                v-model="activityForm.title"
                placeholder="请输入活动标题"
                maxlength="100"
                show-word-limit
              />
            </el-form-item>

            <el-form-item label="活动类型" prop="category">
              <el-select v-model="activityForm.category" placeholder="请选择活动类型">
                <el-option label="讲座" value="讲座" />
                <el-option label="培训" value="培训" />
                <el-option label="研讨会" value="研讨会" />
                <el-option label="工作坊" value="工作坊" />
                <el-option label="会议" value="会议" />
                <el-option label="实践活动" value="实践活动" />
              </el-select>
            </el-form-item>

            <el-form-item label="学分" prop="credits">
              <el-input-number
                v-model="activityForm.credits"
                :min="0"
                :max="10"
                :step="0.5"
                placeholder="学分"
              />
            </el-form-item>

            <el-form-item label="活动状态" prop="status">
              <el-radio-group v-model="activityForm.status">
                <el-radio label="draft">草稿</el-radio>
                <el-radio label="published">已发布</el-radio>
              </el-radio-group>
            </el-form-item>
          </div>

          <el-form-item label="活动描述" prop="description" class="full-width">
            <el-input
              v-model="activityForm.description"
              type="textarea"
              :rows="4"
              placeholder="请详细描述活动内容、目标和意义..."
              maxlength="1000"
              show-word-limit
            />
          </el-form-item>
        </div>

        <!-- 时间和地点 -->
        <div class="form-section">
          <div class="section-header">
            <h3>时间和地点</h3>
            <p>设置活动的时间安排和举办地点</p>
          </div>

          <div class="form-grid">
            <el-form-item label="开始时间" prop="start_time">
              <el-date-picker
                v-model="activityForm.start_time"
                type="datetime"
                placeholder="选择开始时间"
                format="YYYY-MM-DD HH:mm"
                value-format="YYYY-MM-DD HH:mm:ss"
                style="width: 100%"
              />
            </el-form-item>

            <el-form-item label="结束时间" prop="end_time">
              <el-date-picker
                v-model="activityForm.end_time"
                type="datetime"
                placeholder="选择结束时间"
                format="YYYY-MM-DD HH:mm"
                value-format="YYYY-MM-DD HH:mm:ss"
                style="width: 100%"
              />
            </el-form-item>

            <el-form-item label="活动地点" prop="location" class="full-width">
              <el-input
                v-model="activityForm.location"
                placeholder="请输入活动举办地点"
                maxlength="200"
              />
            </el-form-item>
          </div>
        </div>

        <!-- 讲师和参与者 -->
        <div class="form-section">
          <div class="section-header">
            <h3>讲师和参与者</h3>
            <p>设置活动讲师信息和参与者限制</p>
          </div>

          <div class="form-grid">
            <el-form-item label="主讲人" prop="instructor">
              <el-input
                v-model="activityForm.instructor"
                placeholder="请输入主讲人姓名"
                maxlength="100"
              />
            </el-form-item>

            <el-form-item label="最大人数">
              <el-input-number
                v-model="activityForm.max_participants"
                :min="0"
                :max="500"
                placeholder="0表示不限制"
              />
              <div class="form-tip">设置为0或留空表示不限制参与人数</div>
            </el-form-item>

            <el-form-item label="报名截止" prop="registration_deadline">
              <el-date-picker
                v-model="activityForm.registration_deadline"
                type="datetime"
                placeholder="选择报名截止时间"
                format="YYYY-MM-DD HH:mm"
                value-format="YYYY-MM-DD HH:mm:ss"
                style="width: 100%"
              />
              <div class="form-tip">留空表示活动开始前都可以报名</div>
            </el-form-item>
          </div>
        </div>

        <!-- 报名要求 -->
        <div class="form-section">
          <div class="section-header">
            <h3>报名要求</h3>
            <p>设置参与者的报名条件和要求</p>
          </div>

          <el-form-item label="参与要求" class="full-width">
            <el-input
              v-model="activityForm.requirements"
              type="textarea"
              :rows="3"
              placeholder="请描述参与此活动的要求或条件，如专业背景、经验要求等..."
              maxlength="500"
              show-word-limit
            />
          </el-form-item>
        </div>

        <!-- 附件上传 -->
        <div class="form-section">
          <div class="section-header">
            <h3>相关附件</h3>
            <p>上传活动相关的文档、图片等资料</p>
          </div>

          <el-form-item label="活动附件" class="full-width">
            <el-upload
              ref="uploadRef"
              class="upload-demo"
              drag
              :action="uploadUrl"
              :headers="uploadHeaders"
              :on-success="handleUploadSuccess"
              :on-error="handleUploadError"
              :on-remove="handleRemoveFile"
              :file-list="fileList"
              multiple
              accept=".pdf,.doc,.docx,.ppt,.pptx,.jpg,.png,.jpeg"
              :limit="5"
              :on-exceed="handleExceed"
            >
              <el-icon class="el-icon--upload"><upload-filled /></el-icon>
              <div class="el-upload__text">
                将文件拖到此处，或<em>点击上传</em>
              </div>
              <template #tip>
                <div class="el-upload__tip">
                  支持 PDF、Word、PPT、图片格式，最多上传5个文件，单个文件不超过10MB
                </div>
              </template>
            </el-upload>
          </el-form-item>
        </div>
      </el-form>
    </div>

    <!-- 活动预览对话框 -->
    <el-dialog
      v-model="previewDialogVisible"
      title="活动预览"
      width="800px"
      class="preview-dialog"
    >
      <div class="activity-preview">
        <div class="preview-header">
          <h2>{{ activityForm.title || '活动标题' }}</h2>
          <div class="preview-meta">
            <el-tag :type="getStatusType(activityForm.status)" size="large">
              {{ getStatusText(activityForm.status) }}
            </el-tag>
            <el-tag type="info" size="large">
              {{ activityForm.category || '未设置类型' }}
            </el-tag>
            <el-tag type="warning" size="large">
              {{ activityForm.credits || 0 }}学分
            </el-tag>
          </div>
        </div>

        <div class="preview-content">
          <div class="preview-section">
            <h4>活动描述</h4>
            <p>{{ activityForm.description || '暂无描述' }}</p>
          </div>

          <div class="preview-section">
            <h4>活动信息</h4>
            <div class="info-grid">
              <div class="info-item">
                <label>开始时间：</label>
                <span>{{ formatDateTime(activityForm.start_time) || '未设置' }}</span>
              </div>
              <div class="info-item">
                <label>结束时间：</label>
                <span>{{ formatDateTime(activityForm.end_time) || '未设置' }}</span>
              </div>
              <div class="info-item">
                <label>活动地点：</label>
                <span>{{ activityForm.location || '未设置' }}</span>
              </div>
              <div class="info-item">
                <label>主讲人：</label>
                <span>{{ activityForm.instructor || '未设置' }}</span>
              </div>
              <div class="info-item">
                <label>最大人数：</label>
                <span>{{ activityForm.max_participants || '不限制' }}</span>
              </div>
              <div class="info-item">
                <label>报名截止：</label>
                <span>{{ formatDateTime(activityForm.registration_deadline) || '活动开始前' }}</span>
              </div>
            </div>
          </div>

          <div class="preview-section" v-if="activityForm.requirements">
            <h4>参与要求</h4>
            <p>{{ activityForm.requirements }}</p>
          </div>

          <div class="preview-section" v-if="fileList.length > 0">
            <h4>活动附件</h4>
            <div class="attachment-list">
              <div v-for="file in fileList" :key="file.uid" class="attachment-item">
                <el-icon><Document /></el-icon>
                <span>{{ file.name }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <template #footer>
        <el-button @click="previewDialogVisible = false">关闭预览</el-button>
        <el-button type="primary" @click="saveActivity" :loading="submitLoading">
          {{ isEditMode ? '更新活动' : '创建活动' }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useUserStore } from '@/stores/user'
import api from '@/utils/api'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

// 数据状态
const activityFormRef = ref()
const uploadRef = ref()
const submitLoading = ref(false)
const previewDialogVisible = ref(false)
const fileList = ref([])

const isEditMode = computed(() => route.name === 'AdminActivityEdit')
const activityId = computed(() => route.params.id)

// 上传配置
const uploadUrl = computed(() => `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000'}/api/files/upload`)
const uploadHeaders = computed(() => ({
  'Authorization': `Bearer ${userStore.token}`
}))

// 表单数据
const activityForm = reactive({
  title: '',
  description: '',
  category: '',
  start_time: '',
  end_time: '',
  location: '',
  instructor: '',
  max_participants: null,
  credits: 1,
  status: 'draft',
  registration_deadline: '',
  requirements: ''
})

// 表单验证规则
const formRules = {
  title: [
    { required: true, message: '请输入活动标题', trigger: 'blur' },
    { min: 2, max: 100, message: '标题长度在2到100个字符', trigger: 'blur' }
  ],
  category: [
    { required: true, message: '请选择活动类型', trigger: 'change' }
  ],
  description: [
    { required: true, message: '请输入活动描述', trigger: 'blur' },
    { min: 10, max: 1000, message: '描述长度在10到1000个字符', trigger: 'blur' }
  ],
  start_time: [
    { required: true, message: '请选择开始时间', trigger: 'change' }
  ],
  end_time: [
    { required: true, message: '请选择结束时间', trigger: 'change' },
    {
      validator: (rule, value, callback) => {
        if (value && activityForm.start_time && new Date(value) <= new Date(activityForm.start_time)) {
          callback(new Error('结束时间必须晚于开始时间'))
        } else {
          callback()
        }
      },
      trigger: 'change'
    }
  ],
  location: [
    { required: true, message: '请输入活动地点', trigger: 'blur' }
  ],
  credits: [
    { required: true, message: '请设置学分', trigger: 'blur' },
    { type: 'number', min: 0, max: 10, message: '学分必须在0-10之间', trigger: 'blur' }
  ],
  registration_deadline: [
    {
      validator: (rule, value, callback) => {
        if (value && activityForm.start_time && new Date(value) >= new Date(activityForm.start_time)) {
          callback(new Error('报名截止时间必须早于活动开始时间'))
        } else {
          callback()
        }
      },
      trigger: 'change'
    }
  ]
}

// 格式化日期时间
const formatDateTime = (dateStr) => {
  if (!dateStr) return ''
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
    'draft': 'info',
    'published': 'success'
  }
  return map[status] || 'info'
}

// 获取状态文本
const getStatusText = (status) => {
  const map = {
    'draft': '草稿',
    'published': '已发布'
  }
  return map[status] || '未知'
}

// 返回列表
const goBack = () => {
  router.push('/admin/activities')
}

// 加载活动数据（编辑模式）
const loadActivity = async () => {
  if (!isEditMode.value || !activityId.value) return

  try {
    const response = await api.get(`/activities/${activityId.value}`)
    const activity = response.data
    
    Object.assign(activityForm, {
      title: activity.title,
      description: activity.description,
      category: activity.category,
      start_time: activity.start_time,
      end_time: activity.end_time,
      location: activity.location,
      instructor: activity.instructor,
      max_participants: activity.max_participants,
      credits: activity.credits,
      status: activity.status,
      registration_deadline: activity.registration_deadline,
      requirements: activity.requirements
    })

    // 加载附件列表
    if (activity.id) {
      const filesRes = await api.get('/files', {
        params: {
          related_type: 'activity',
          related_id: activity.id
        }
      })
      
      if (filesRes.data.files && filesRes.data.files.length > 0) {
        fileList.value = filesRes.data.files.map(file => ({
          id: file.id,
          name: file.originalName,
          url: file.url,
          response: { file: file }
        }))
      }
    }
  } catch (error) {
    console.error('加载活动数据失败:', error)
    ElMessage.error('加载活动数据失败')
    goBack()
  }
}

// 保存活动
const saveActivity = async () => {
  if (!activityFormRef.value) return

  await activityFormRef.value.validate(async (valid) => {
    if (!valid) return

    submitLoading.value = true

    try {
      const activityData = {
        ...activityForm,
        max_participants: activityForm.max_participants || null,
        registration_deadline: activityForm.registration_deadline || null,
        requirements: activityForm.requirements || null
      }

      let response
      if (isEditMode.value) {
        response = await api.put(`/activities/${activityId.value}`, activityData)
      } else {
        response = await api.post('/activities', activityData)
      }

      ElMessage.success(isEditMode.value ? '活动更新成功' : '活动创建成功')
      
      // 如果是创建模式，跳转到编辑模式
      if (!isEditMode.value && response.data.activityId) {
        router.replace(`/admin/activities/${response.data.activityId}/edit`)
      } else {
        goBack()
      }
      
    } catch (error) {
      console.error('保存活动失败:', error)
      ElMessage.error(isEditMode.value ? '更新活动失败' : '创建活动失败')
    } finally {
      submitLoading.value = false
      previewDialogVisible.value = false
    }
  })
}

// 预览活动
const previewActivity = () => {
  previewDialogVisible.value = true
}

// 文件上传成功
const handleUploadSuccess = (response, file) => {
  if (response.success) {
    ElMessage.success('文件上传成功')
    file.url = response.data.url
    file.id = response.data.id
  } else {
    ElMessage.error('文件上传失败')
    fileList.value = fileList.value.filter(item => item.uid !== file.uid)
  }
}

// 文件上传失败
const handleUploadError = (error, file) => {
  console.error('文件上传失败:', error)
  ElMessage.error('文件上传失败，请重试')
  fileList.value = fileList.value.filter(item => item.uid !== file.uid)
}

// 移除文件
const handleRemoveFile = async (file) => {
  if (file.id) {
    // 调用API删除服务器上的文件
    try {
      await api.delete(`/files/${file.id}`)
      ElMessage.success('文件删除成功')
    } catch (error) {
      console.error('删除文件失败:', error)
      ElMessage.error('删除文件失败')
      return false
    }
  }
  return true
}

// 文件数量超限
const handleExceed = () => {
  ElMessage.warning('最多只能上传5个文件')
}

onMounted(() => {
  loadActivity()
})
</script>

<style scoped>
.activity-form {
  max-width: 1000px;
  margin: 0 auto;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 32px;
}

.header-left {
  display: flex;
  align-items: flex-start;
  gap: 16px;
}

.back-button {
  padding: 8px 16px;
  margin-top: 8px;
}

.header-content h1 {
  font-size: 32px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 8px;
}

.header-content p {
  font-size: 16px;
  color: #606266;
  margin: 0;
}

.header-actions {
  display: flex;
  gap: 12px;
}

.form-container {
  background: white;
  border-radius: 16px;
  padding: 32px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
}

.form-section {
  margin-bottom: 40px;
}

.form-section:last-child {
  margin-bottom: 0;
}

.section-header {
  margin-bottom: 24px;
  padding-bottom: 16px;
  border-bottom: 2px solid #f0f2f5;
}

.section-header h3 {
  font-size: 20px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 8px;
}

.section-header p {
  font-size: 14px;
  color: #606266;
  margin: 0;
}

.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px;
  align-items: start;
}

.full-width {
  grid-column: 1 / -1;
}

.form-tip {
  font-size: 12px;
  color: #909399;
  margin-top: 4px;
}

:deep(.el-form-item__label) {
  font-weight: 500;
  color: #303133;
}

:deep(.el-input__wrapper) {
  border-radius: 8px;
}

:deep(.el-textarea__inner) {
  border-radius: 8px;
}

:deep(.el-select .el-input__wrapper) {
  border-radius: 8px;
}

:deep(.el-date-editor) {
  border-radius: 8px;
}

.upload-demo {
  width: 100%;
}

:deep(.el-upload-dragger) {
  border-radius: 12px;
  border: 2px dashed #d9d9d9;
  background: #fafafa;
  transition: all 0.3s;
}

:deep(.el-upload-dragger:hover) {
  border-color: #409EFF;
  background: #f0f9ff;
}

.preview-dialog :deep(.el-dialog__body) {
  padding: 0 24px 24px;
}

.activity-preview {
  max-height: 70vh;
  overflow-y: auto;
}

.preview-header {
  margin-bottom: 24px;
}

.preview-header h2 {
  font-size: 24px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 12px;
}

.preview-meta {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.preview-content {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.preview-section h4 {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 12px;
  padding-bottom: 8px;
  border-bottom: 1px solid #f0f2f5;
}

.preview-section p {
  font-size: 14px;
  line-height: 1.6;
  color: #606266;
  margin: 0;
}

.info-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.info-item {
  display: flex;
  align-items: center;
}

.info-item label {
  font-weight: 500;
  color: #606266;
  min-width: 80px;
}

.info-item span {
  color: #303133;
}

.attachment-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.attachment-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  background: #f8f9fa;
  border-radius: 6px;
  font-size: 14px;
  color: #606266;
}

@media (max-width: 768px) {
  .page-header {
    flex-direction: column;
    gap: 16px;
    align-items: flex-start;
  }

  .header-left {
    flex-direction: column;
    gap: 8px;
  }

  .form-container {
    padding: 20px;
  }

  .form-grid {
    grid-template-columns: 1fr;
    gap: 16px;
  }

  .info-grid {
    grid-template-columns: 1fr;
  }
}
</style>