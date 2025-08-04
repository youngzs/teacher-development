<template>
  <div class="achievements-page">
    <!-- 页面标题 -->
    <div class="page-header">
      <div class="header-left">
        <h1>成果管理</h1>
        <p>记录和管理您的学术成果</p>
      </div>
      <div class="header-right">
        <el-button type="primary" @click="showAddDialog">
          <el-icon><Plus /></el-icon>
          添加成果
        </el-button>
      </div>
    </div>

    <!-- 成果统计 -->
    <div class="stats-section">
      <div class="stat-card">
        <div class="stat-icon paper">
          <el-icon size="24"><Document /></el-icon>
        </div>
        <div class="stat-content">
          <div class="stat-value">{{ stats.papers || 0 }}</div>
          <div class="stat-label">学术论文</div>
        </div>
      </div>
      
      <div class="stat-card">
        <div class="stat-icon lecture">
          <el-icon size="24"><ChatDotRound /></el-icon>
        </div>
        <div class="stat-content">
          <div class="stat-value">{{ stats.lectures || 0 }}</div>
          <div class="stat-label">学术讲座</div>
        </div>
      </div>
      
      <div class="stat-card">
        <div class="stat-icon project">
          <el-icon size="24"><Suitcase /></el-icon>
        </div>
        <div class="stat-content">
          <div class="stat-value">{{ stats.projects || 0 }}</div>
          <div class="stat-label">科研项目</div>
        </div>
      </div>
      
      <div class="stat-card">
        <div class="stat-icon credits">
          <el-icon size="24"><Medal /></el-icon>
        </div>
        <div class="stat-content">
          <div class="stat-value">{{ stats.totalCredits || 0 }}</div>
          <div class="stat-label">成果学分</div>
        </div>
      </div>
    </div>

    <!-- 筛选和搜索 -->
    <div class="content-card filter-section">
      <div class="filter-group">
        <el-select v-model="filters.type" placeholder="成果类型" clearable @change="loadAchievements">
          <el-option label="全部类型" value="" />
          <el-option label="学术论文" value="paper" />
          <el-option label="学术讲座" value="lecture" />
          <el-option label="科研项目" value="project" />
        </el-select>
        
        <el-input
          v-model="searchQuery"
          placeholder="搜索成果标题"
          style="width: 250px"
          clearable
          @input="handleSearch"
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>
        
        <el-button @click="resetFilters">重置筛选</el-button>
      </div>
    </div>

    <!-- 成果列表 -->
    <div class="content-card">
      <div v-if="loading" class="loading-container">
        <el-skeleton :rows="3" animated />
      </div>
      
      <div v-else-if="achievements.length === 0" class="empty-state">
        <el-empty description="暂无成果记录">
          <el-button type="primary" @click="showAddDialog">
            添加第一个成果
          </el-button>
        </el-empty>
      </div>
      
      <div v-else class="achievements-list">
        <div
          v-for="achievement in achievements"
          :key="achievement.id"
          class="achievement-card"
        >
          <div class="card-header">
            <div class="achievement-type">
              <el-tag :type="getTypeTagType(achievement.type)" size="small">
                {{ getTypeText(achievement.type) }}
              </el-tag>
            </div>
            <div class="card-actions">
              <el-dropdown @command="(command) => handleCommand(command, achievement)">
                <el-button type="text" size="small">
                  <el-icon><More /></el-icon>
                </el-button>
                <template #dropdown>
                  <el-dropdown-menu>
                    <el-dropdown-item command="edit" icon="Edit">编辑</el-dropdown-item>
                    <el-dropdown-item command="delete" icon="Delete" divided>删除</el-dropdown-item>
                  </el-dropdown-menu>
                </template>
              </el-dropdown>
            </div>
          </div>

          <div class="card-content">
            <h3 class="achievement-title">{{ achievement.title }}</h3>
            <p v-if="achievement.description" class="achievement-description">
              {{ achievement.description }}
            </p>
            
            <div class="achievement-meta">
              <div class="meta-item">
                <el-icon><Calendar /></el-icon>
                <span>{{ formatDate(achievement.created_at) }}</span>
              </div>
              <div v-if="achievement.credits > 0" class="meta-item credits">
                <el-icon><Medal /></el-icon>
                <span>{{ achievement.credits }}学分</span>
              </div>
            </div>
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
          @size-change="loadAchievements"
          @current-change="loadAchievements"
        />
      </div>
    </div>

    <!-- 添加/编辑成果对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="dialogTitle"
      width="600px"
      @close="resetForm"
    >
      <el-form
        ref="formRef"
        :model="form"
        :rules="formRules"
        label-width="100px"
      >
        <el-form-item label="成果类型" prop="type">
          <el-select v-model="form.type" placeholder="请选择成果类型">
            <el-option label="学术论文" value="paper" />
            <el-option label="学术讲座" value="lecture" />
            <el-option label="科研项目" value="project" />
          </el-select>
        </el-form-item>
        
        <el-form-item label="成果标题" prop="title">
          <el-input
            v-model="form.title"
            placeholder="请输入成果标题"
            maxlength="200"
            show-word-limit
          />
        </el-form-item>
        
        <el-form-item label="成果描述" prop="description">
          <el-input
            v-model="form.description"
            type="textarea"
            :rows="4"
            placeholder="请输入成果描述（可选）"
            maxlength="500"
            show-word-limit
          />
        </el-form-item>
        
        <el-form-item label="获得学分" prop="credits">
          <el-input-number
            v-model="form.credits"
            :min="0"
            :max="20"
            :step="1"
            placeholder="0"
          />
          <span class="form-tip">根据成果级别和影响力填写相应学分</span>
        </el-form-item>
      </el-form>
      
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button
          type="primary"
          :loading="submitLoading"
          @click="submitForm"
        >
          {{ isEdit ? '更新' : '添加' }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import api from '@/utils/api'

const loading = ref(false)
const submitLoading = ref(false)
const dialogVisible = ref(false)
const searchQuery = ref('')
const isEdit = ref(false)
const editingId = ref(null)
const formRef = ref()

const achievements = ref([])
const stats = ref({
  papers: 0,
  lectures: 0,
  projects: 0,
  totalCredits: 0
})

const pagination = reactive({
  current: 1,
  pageSize: 6,
  total: 0
})

const filters = reactive({
  type: ''
})

const form = reactive({
  type: '',
  title: '',
  description: '',
  credits: 0
})

const formRules = {
  type: [
    { required: true, message: '请选择成果类型', trigger: 'change' }
  ],
  title: [
    { required: true, message: '请输入成果标题', trigger: 'blur' },
    { min: 2, message: '标题长度不能少于2个字符', trigger: 'blur' }
  ],
  credits: [
    { type: 'number', min: 0, message: '学分不能为负数', trigger: 'blur' }
  ]
}

const dialogTitle = computed(() => {
  return isEdit.value ? '编辑成果' : '添加成果'
})

// 加载成果列表
const loadAchievements = async () => {
  loading.value = true
  try {
    const params = {
      page: pagination.current,
      limit: pagination.pageSize
    }

    if (filters.type) {
      params.type = filters.type
    }

    if (searchQuery.value) {
      params.search = searchQuery.value
    }

    const response = await api.get('/achievements', { params })
    achievements.value = response.data.achievements
    Object.assign(pagination, response.data.pagination)
    
    // 计算统计数据
    calculateStats()
  } catch (error) {
    ElMessage.error('加载成果列表失败')
    console.error(error)
  } finally {
    loading.value = false
  }
}

// 计算统计数据
const calculateStats = () => {
  stats.value.papers = achievements.value.filter(a => a.type === 'paper').length
  stats.value.lectures = achievements.value.filter(a => a.type === 'lecture').length
  stats.value.projects = achievements.value.filter(a => a.type === 'project').length
  stats.value.totalCredits = achievements.value.reduce((sum, a) => sum + a.credits, 0)
}

// 搜索处理
const handleSearch = () => {
  pagination.current = 1
  loadAchievements()
}

// 重置筛选
const resetFilters = () => {
  filters.type = ''
  searchQuery.value = ''
  pagination.current = 1
  loadAchievements()
}

// 格式化日期
const formatDate = (dateStr) => {
  return new Date(dateStr).toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  })
}

// 获取类型标签样式
const getTypeTagType = (type) => {
  const map = {
    'paper': 'primary',
    'lecture': 'success',
    'project': 'warning'
  }
  return map[type] || 'info'
}

// 获取类型文本
const getTypeText = (type) => {
  const map = {
    'paper': '学术论文',
    'lecture': '学术讲座',
    'project': '科研项目'
  }
  return map[type] || '未知类型'
}

// 显示添加对话框
const showAddDialog = () => {
  isEdit.value = false
  editingId.value = null
  resetForm()
  dialogVisible.value = true
}

// 显示编辑对话框
const showEditDialog = (achievement) => {
  isEdit.value = true
  editingId.value = achievement.id
  
  form.type = achievement.type
  form.title = achievement.title
  form.description = achievement.description
  form.credits = achievement.credits
  
  dialogVisible.value = true
}

// 处理下拉菜单命令
const handleCommand = (command, achievement) => {
  switch (command) {
    case 'edit':
      showEditDialog(achievement)
      break
    case 'delete':
      deleteAchievement(achievement)
      break
  }
}

// 提交表单
const submitForm = () => {
  if (!formRef.value) return
  
  formRef.value.validate(async (valid) => {
    if (!valid) return
    
    submitLoading.value = true
    
    try {
      if (isEdit.value) {
        await api.put(`/achievements/${editingId.value}`, form)
        ElMessage.success('成果更新成功')
      } else {
        await api.post('/achievements', form)
        ElMessage.success('成果添加成功')
      }
      
      dialogVisible.value = false
      loadAchievements()
    } catch (error) {
      const message = error.response?.data?.error || '操作失败'
      ElMessage.error(message)
    } finally {
      submitLoading.value = false
    }
  })
}

// 删除成果
const deleteAchievement = async (achievement) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除成果"${achievement.title}"吗？`,
      '确认删除',
      {
        confirmButtonText: '确定删除',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    await api.delete(`/achievements/${achievement.id}`)
    ElMessage.success('成果删除成功')
    
    loadAchievements()
  } catch (error) {
    if (error === 'cancel') return
    
    const message = error.response?.data?.error || '删除失败'
    ElMessage.error(message)
  }
}

// 重置表单
const resetForm = () => {
  form.type = ''
  form.title = ''
  form.description = ''
  form.credits = 0
  formRef.value?.clearValidate()
}

onMounted(() => {
  loadAchievements()
})
</script>

<style scoped>
.achievements-page {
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
  transition: transform 0.3s;
}

.stat-card:hover {
  transform: translateY(-2px);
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

.stat-icon.paper {
  background: linear-gradient(135deg, #409EFF 0%, #66b1ff 100%);
}

.stat-icon.lecture {
  background: linear-gradient(135deg, #67C23A 0%, #85CE61 100%);
}

.stat-icon.project {
  background: linear-gradient(135deg, #E6A23C 0%, #F4A13A 100%);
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

.filter-section {
  margin-bottom: 24px;
}

.filter-group {
  display: flex;
  gap: 16px;
  align-items: center;
  flex-wrap: wrap;
}

.achievements-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
  gap: 20px;
  margin-bottom: 24px;
}

.achievement-card {
  border: 1px solid #e4e7ed;
  border-radius: 12px;
  padding: 20px;
  background: white;
  transition: all 0.3s;
  position: relative;
}

.achievement-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
  border-color: #409eff;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.card-content {
  min-height: 120px;
}

.achievement-title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 8px;
  line-height: 1.4;
}

.achievement-description {
  color: #606266;
  font-size: 14px;
  line-height: 1.6;
  margin-bottom: 16px;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.achievement-meta {
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
}

.meta-item {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
  color: #909399;
}

.meta-item.credits {
  color: #409EFF;
  font-weight: 500;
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

.form-tip {
  margin-left: 8px;
  font-size: 12px;
  color: #909399;
}

@media (max-width: 768px) {
  .page-header {
    flex-direction: column;
    gap: 16px;
    align-items: stretch;
  }

  .stats-section {
    grid-template-columns: repeat(2, 1fr);
  }

  .achievements-list {
    grid-template-columns: 1fr;
  }

  .filter-group {
    flex-direction: column;
    gap: 12px;
    align-items: stretch;
  }

  .achievement-meta {
    flex-direction: column;
    gap: 8px;
  }
}
</style>