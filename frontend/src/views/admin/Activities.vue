<template>
  <div class="admin-activities">
    <!-- 页面头部 -->
    <div class="page-header">
      <div class="header-left">
        <h1>活动管理</h1>
        <p>管理平台上的所有培训活动，包括创建、编辑、发布和统计</p>
      </div>
      <div class="header-actions">
        <el-button type="primary" @click="createActivity" :icon="Plus">
          创建活动
        </el-button>
        <el-button @click="exportActivities" :icon="Download">
          导出数据
        </el-button>
      </div>
    </div>

    <!-- 统计卡片 -->
    <div class="stats-row">
      <div class="stat-card">
        <div class="stat-icon total">
          <el-icon size="24"><Calendar /></el-icon>
        </div>
        <div class="stat-content">
          <div class="stat-value">{{ activityStats.total || 0 }}</div>
          <div class="stat-label">活动总数</div>
        </div>
      </div>
      
      <div class="stat-card">
        <div class="stat-icon published">
          <el-icon size="24"><CircleCheck /></el-icon>
        </div>
        <div class="stat-content">
          <div class="stat-value">{{ activityStats.published || 0 }}</div>
          <div class="stat-label">已发布</div>
        </div>
      </div>
      
      <div class="stat-card">
        <div class="stat-icon draft">
          <el-icon size="24"><EditPen /></el-icon>
        </div>
        <div class="stat-content">
          <div class="stat-value">{{ activityStats.draft || 0 }}</div>
          <div class="stat-label">草稿</div>
        </div>
      </div>
      
      <div class="stat-card">
        <div class="stat-icon ended">
          <el-icon size="24"><Clock /></el-icon>
        </div>
        <div class="stat-content">
          <div class="stat-value">{{ activityStats.ended || 0 }}</div>
          <div class="stat-label">已结束</div>
        </div>
      </div>
    </div>

    <!-- 搜索和筛选 -->
    <div class="filter-section">
      <div class="filter-left">
        <el-input
          v-model="searchQuery"
          placeholder="搜索活动标题或描述..."
          :prefix-icon="Search"
          style="width: 300px"
          @input="handleSearch"
          clearable
        />
        <el-select
          v-model="statusFilter"
          placeholder="活动状态"
          style="width: 120px"
          @change="loadActivities"
        >
          <el-option label="全部" value="" />
          <el-option label="草稿" value="draft" />
          <el-option label="已发布" value="published" />
          <el-option label="已结束" value="ended" />
        </el-select>
        <el-select
          v-model="typeFilter"
          placeholder="活动类型"
          style="width: 120px"
          @change="loadActivities"
        >
          <el-option label="全部" value="" />
          <el-option label="讲座" value="讲座" />
          <el-option label="培训" value="培训" />
          <el-option label="研讨会" value="研讨会" />
          <el-option label="工作坊" value="工作坊" />
        </el-select>
      </div>
      <div class="filter-right">
        <el-button @click="resetFilters" :icon="Refresh">重置</el-button>
      </div>
    </div>

    <!-- 活动列表 -->
    <div class="content-card">
      <el-table
        v-loading="loading"
        :data="activities"
        style="width: 100%"
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="50" />
        
        <el-table-column prop="title" label="活动标题" min-width="200">
          <template #default="{ row }">
            <div class="activity-title">
              <h4>{{ row.title }}</h4>
              <div class="activity-meta">
                {{ row.category }} · {{ row.credits }}学分
              </div>
            </div>
          </template>
        </el-table-column>
        
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="getStatusType(row.status)" size="small">
              {{ getStatusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        
        <el-table-column prop="start_time" label="开始时间" width="180">
          <template #default="{ row }">
            {{ formatDateTime(row.start_time) }}
          </template>
        </el-table-column>
        
        <el-table-column label="报名情况" width="120">
          <template #default="{ row }">
            <div class="registration-info">
              <div class="numbers">
                {{ row.current_participants || 0 }}/{{ row.max_participants || '∞' }}
              </div>
              <el-progress
                v-if="row.max_participants"
                :percentage="Math.round(((row.current_participants || 0) / row.max_participants) * 100)"
                :stroke-width="4"
                :show-text="false"
              />
            </div>
          </template>
        </el-table-column>
        
        <el-table-column prop="created_at" label="创建时间" width="180">
          <template #default="{ row }">
            {{ formatDateTime(row.created_at) }}
          </template>
        </el-table-column>
        
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <div class="action-buttons">
              <el-button
                type="text"
                size="small"
                @click="viewActivity(row)"
                :icon="View"
              >
                查看
              </el-button>
              <el-button
                type="text"
                size="small"
                @click="editActivity(row)"
                :icon="Edit"
              >
                编辑
              </el-button>
              <el-dropdown @command="(command) => handleAction(command, row)">
                <el-button type="text" size="small" :icon="More" />
                <template #dropdown>
                  <el-dropdown-menu>
                    <el-dropdown-item
                      v-if="row.status === 'draft'"
                      command="publish"
                      :icon="Upload"
                    >
                      发布
                    </el-dropdown-item>
                    <el-dropdown-item
                      v-if="row.status === 'published'"
                      command="unpublish"
                      :icon="Download"
                    >
                      下线
                    </el-dropdown-item>
                    <el-dropdown-item command="duplicate" :icon="CopyDocument">
                      复制
                    </el-dropdown-item>
                    <el-dropdown-item
                      command="delete"
                      :icon="Delete"
                      divided
                    >
                      删除
                    </el-dropdown-item>
                  </el-dropdown-menu>
                </template>
              </el-dropdown>
            </div>
          </template>
        </el-table-column>
      </el-table>
      
      <!-- 分页 -->
      <div class="pagination-wrapper">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="loadActivities"
          @current-change="loadActivities"
        />
      </div>
    </div>

    <!-- 批量操作栏 -->
    <transition name="batch-bar">
      <div v-if="selectedActivities.length > 0" class="batch-actions">
        <div class="batch-info">
          已选择 {{ selectedActivities.length }} 个活动
        </div>
        <div class="batch-buttons">
          <el-button @click="batchPublish">批量发布</el-button>
          <el-button @click="batchUnpublish">批量下线</el-button>
          <el-button type="danger" @click="batchDelete">批量删除</el-button>
        </div>
      </div>
    </transition>

    <!-- 活动详情对话框 -->
    <el-dialog
      v-model="detailDialogVisible"
      :title="currentActivity?.title"
      width="800px"
      class="activity-detail-dialog"
    >
      <div v-if="currentActivity" class="activity-detail">
        <div class="detail-section">
          <h4>基本信息</h4>
          <div class="detail-grid">
            <div class="detail-item">
              <label>活动类型：</label>
              <span>{{ currentActivity.category }}</span>
            </div>
            <div class="detail-item">
              <label>学分：</label>
              <span>{{ currentActivity.credits }}学分</span>
            </div>
            <div class="detail-item">
              <label>开始时间：</label>
              <span>{{ formatDateTime(currentActivity.start_time) }}</span>
            </div>
            <div class="detail-item">
              <label>结束时间：</label>
              <span>{{ formatDateTime(currentActivity.end_time) }}</span>
            </div>
            <div class="detail-item">
              <label>地点：</label>
              <span>{{ currentActivity.location }}</span>
            </div>
            <div class="detail-item">
              <label>最大人数：</label>
              <span>{{ currentActivity.max_participants || '不限' }}</span>
            </div>
          </div>
        </div>
        
        <div class="detail-section">
          <h4>活动描述</h4>
          <div class="description-content">
            {{ currentActivity.description }}
          </div>
        </div>
        
        <div class="detail-section" v-if="currentActivity.requirements">
          <h4>报名要求</h4>
          <div class="requirements-content">
            {{ currentActivity.requirements }}
          </div>
        </div>
        
        <div class="detail-section">
          <h4>报名统计</h4>
          <div class="registration-stats">
            <div class="stat-item">
              <div class="stat-number">{{ currentActivity.current_participants || 0 }}</div>
              <div class="stat-text">已报名</div>
            </div>
            <div class="stat-item">
              <div class="stat-number">{{ currentActivity.max_participants || '∞' }}</div>
              <div class="stat-text">最大人数</div>
            </div>
            <div class="stat-item">
              <div class="stat-number">
                {{ currentActivity.max_participants ? 
                    Math.round(((currentActivity.current_participants || 0) / currentActivity.max_participants) * 100) + '%' : 
                    'N/A' 
                }}
              </div>
              <div class="stat-text">报名率</div>
            </div>
          </div>
        </div>
      </div>
      
      <template #footer>
        <el-button @click="detailDialogVisible = false">关闭</el-button>
        <el-button type="primary" @click="editActivity(currentActivity)">
          编辑活动
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useRouter } from 'vue-router'
import api from '@/utils/api'

const router = useRouter()

// 数据状态
const loading = ref(false)
const activities = ref([])
const selectedActivities = ref([])
const currentActivity = ref(null)
const detailDialogVisible = ref(false)

// 搜索和筛选
const searchQuery = ref('')
const statusFilter = ref('')
const typeFilter = ref('')

// 分页
const currentPage = ref(1)
const pageSize = ref(20)
const total = ref(0)

// 统计数据
const activityStats = ref({
  total: 0,
  published: 0,
  draft: 0,
  ended: 0
})

// 格式化日期时间
const formatDateTime = (dateStr) => {
  if (!dateStr) return '-'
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
    'published': 'success',
    'ended': 'warning'
  }
  return map[status] || 'info'
}

// 获取状态文本
const getStatusText = (status) => {
  const map = {
    'draft': '草稿',
    'published': '已发布',
    'ended': '已结束'
  }
  return map[status] || '未知'
}

// 加载活动列表
const loadActivities = async () => {
  loading.value = true
  try {
    const params = {
      page: currentPage.value,
      limit: pageSize.value,
      search: searchQuery.value,
      status: statusFilter.value,
      category: typeFilter.value
    }
    
    // 移除空值参数
    Object.keys(params).forEach(key => {
      if (params[key] === '' || params[key] === null || params[key] === undefined) {
        delete params[key]
      }
    })
    
    const response = await api.get('/activities', { params })
    activities.value = response.data.activities || []
    total.value = response.data.total || 0
    
    // 更新统计数据
    updateStats()
    
  } catch (error) {
    console.error('加载活动列表失败:', error)
    ElMessage.error('加载活动列表失败')
  } finally {
    loading.value = false
  }
}

// 更新统计数据
const updateStats = () => {
  const stats = {
    total: activities.value.length,
    published: 0,
    draft: 0,
    ended: 0
  }
  
  activities.value.forEach(activity => {
    if (activity.status === 'published') stats.published++
    else if (activity.status === 'draft') stats.draft++
    else if (activity.status === 'ended') stats.ended++
  })
  
  activityStats.value = stats
}

// 搜索处理
const handleSearch = () => {
  currentPage.value = 1
  loadActivities()
}

// 重置筛选
const resetFilters = () => {
  searchQuery.value = ''
  statusFilter.value = ''
  typeFilter.value = ''
  currentPage.value = 1
  loadActivities()
}

// 选择变化处理
const handleSelectionChange = (selection) => {
  selectedActivities.value = selection
}

// 查看活动详情
const viewActivity = (activity) => {
  currentActivity.value = activity
  detailDialogVisible.value = true
}

// 编辑活动
const editActivity = (activity) => {
  router.push(`/admin/activities/${activity.id}/edit`)
}

// 创建活动
const createActivity = () => {
  router.push('/admin/activities/create')
}

// 处理单个操作
const handleAction = async (command, activity) => {
  switch (command) {
    case 'publish':
      await publishActivity(activity)
      break
    case 'unpublish':
      await unpublishActivity(activity)
      break
    case 'duplicate':
      await duplicateActivity(activity)
      break
    case 'delete':
      await deleteActivity(activity)
      break
  }
}

// 发布活动
const publishActivity = async (activity) => {
  try {
    await api.put(`/activities/${activity.id}/status`, { status: 'published' })
    ElMessage.success('活动发布成功')
    loadActivities()
  } catch (error) {
    ElMessage.error('发布活动失败')
  }
}

// 下线活动
const unpublishActivity = async (activity) => {
  try {
    await api.put(`/activities/${activity.id}/status`, { status: 'draft' })
    ElMessage.success('活动已下线')
    loadActivities()
  } catch (error) {
    ElMessage.error('下线活动失败')
  }
}

// 复制活动
const duplicateActivity = async (activity) => {
  try {
    const newActivity = {
      ...activity,
      title: activity.title + ' (副本)',
      status: 'draft'
    }
    delete newActivity.id
    delete newActivity.created_at
    delete newActivity.updated_at
    
    await api.post('/activities', newActivity)
    ElMessage.success('活动复制成功')
    loadActivities()
  } catch (error) {
    ElMessage.error('复制活动失败')
  }
}

// 删除活动
const deleteActivity = async (activity) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除活动"${activity.title}"吗？此操作不可恢复。`,
      '删除确认',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    await api.delete(`/activities/${activity.id}`)
    ElMessage.success('活动删除成功')
    loadActivities()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('删除活动失败')
    }
  }
}

// 批量发布
const batchPublish = async () => {
  try {
    const ids = selectedActivities.value.map(item => item.id)
    await api.put('/activities/batch/status', { ids, status: 'published' })
    ElMessage.success(`成功发布 ${ids.length} 个活动`)
    selectedActivities.value = []
    loadActivities()
  } catch (error) {
    ElMessage.error('批量发布失败')
  }
}

// 批量下线
const batchUnpublish = async () => {
  try {
    const ids = selectedActivities.value.map(item => item.id)
    await api.put('/activities/batch/status', { ids, status: 'draft' })
    ElMessage.success(`成功下线 ${ids.length} 个活动`)
    selectedActivities.value = []
    loadActivities()
  } catch (error) {
    ElMessage.error('批量下线失败')
  }
}

// 批量删除
const batchDelete = async () => {
  try {
    await ElMessageBox.confirm(
      `确定要删除选中的 ${selectedActivities.value.length} 个活动吗？此操作不可恢复。`,
      '批量删除确认',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    const ids = selectedActivities.value.map(item => item.id)
    await api.delete('/activities/batch', { data: { ids } })
    
    ElMessage.success(`成功删除 ${ids.length} 个活动`)
    selectedActivities.value = []
    loadActivities()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('批量删除失败')
    }
  }
}

// 导出数据
const exportActivities = async () => {
  try {
    // 获取所有活动数据进行导出
    const response = await api.get('/activities', {
      params: {
        page: 1,
        limit: 1000, // 获取足够多的数据
        ...filterForm
      }
    })
    
    const allActivities = response.data.activities || []
    
    // 构建导出数据
    const exportData = []
    
    // 添加标题行
    exportData.push(['活动数据导出报告'])
    exportData.push(['导出时间：' + new Date().toLocaleString('zh-CN')])
    exportData.push(['总活动数：' + allActivities.length])
    exportData.push([])
    
    // 添加表头
    exportData.push([
      '活动标题',
      '开始时间',
      '结束时间', 
      '地点',
      '主讲人',
      '最大参与人数',
      '学分',
      '状态',
      '报名截止时间',
      '创建时间',
      '活动描述'
    ])
    
    // 添加活动数据
    allActivities.forEach(activity => {
      const statusMap = {
        draft: '草稿',
        published: '已发布',
        ended: '已结束'
      }
      
      exportData.push([
        activity.title,
        new Date(activity.start_time).toLocaleString('zh-CN'),
        new Date(activity.end_time).toLocaleString('zh-CN'),
        activity.location || '',
        activity.instructor || '',
        activity.max_participants || '不限',
        activity.credits || 0,
        statusMap[activity.status] || activity.status,
        activity.registration_deadline ? new Date(activity.registration_deadline).toLocaleString('zh-CN') : '',
        new Date(activity.created_at).toLocaleString('zh-CN'),
        activity.description || ''
      ])
    })
    
    // 添加统计信息
    exportData.push([])
    exportData.push(['统计信息'])
    const draftCount = allActivities.filter(a => a.status === 'draft').length
    const publishedCount = allActivities.filter(a => a.status === 'published').length
    const endedCount = allActivities.filter(a => a.status === 'ended').length
    const totalCredits = allActivities.reduce((sum, a) => sum + (a.credits || 0), 0)
    
    exportData.push(['草稿活动数', draftCount])
    exportData.push(['已发布活动数', publishedCount])
    exportData.push(['已结束活动数', endedCount])
    exportData.push(['总学分数', totalCredits])
    
    // 转换为CSV格式
    const csvContent = exportData.map(row => 
      row.map(cell => `"${cell}"`).join(',')
    ).join('\n')
    
    // 创建下载链接
    const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', `活动数据_${new Date().toISOString().slice(0, 10)}.csv`)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    
    ElMessage.success('活动数据导出成功')
  } catch (error) {
    console.error('导出失败:', error)
    ElMessage.error('活动数据导出失败')
  }
}

onMounted(() => {
  loadActivities()
})
</script>

<style scoped>
.admin-activities {
  max-width: 1400px;
  margin: 0 auto;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 32px;
}

.header-left h1 {
  font-size: 32px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 8px;
}

.header-left p {
  font-size: 16px;
  color: #606266;
  margin: 0;
}

.header-actions {
  display: flex;
  gap: 12px;
}

.stats-row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 20px;
  margin-bottom: 32px;
}

.stat-card {
  background: white;
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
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

.stat-icon.total {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.stat-icon.published {
  background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%);
}

.stat-icon.draft {
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
}

.stat-icon.ended {
  background: linear-gradient(135deg, #ffeaa7 0%, #fab1a0 100%);
}

.stat-value {
  font-size: 28px;
  font-weight: 700;
  color: #303133;
  line-height: 1;
  margin-bottom: 4px;
}

.stat-label {
  font-size: 14px;
  color: #909399;
}

.filter-section {
  background: white;
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 20px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.filter-left {
  display: flex;
  gap: 12px;
  align-items: center;
}

.content-card {
  background: white;
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
}

.activity-title h4 {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 4px;
}

.activity-meta {
  font-size: 12px;
  color: #909399;
}

.registration-info {
  text-align: center;
}

.registration-info .numbers {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 4px;
}

.action-buttons {
  display: flex;
  gap: 8px;
  align-items: center;
}

.pagination-wrapper {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
  padding-top: 20px;
  border-top: 1px solid #f0f2f5;
}

.batch-actions {
  position: fixed;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  background: white;
  border-radius: 12px;
  padding: 16px 24px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
  display: flex;
  align-items: center;
  gap: 16px;
  z-index: 1000;
}

.batch-info {
  font-size: 14px;
  color: #606266;
}

.batch-buttons {
  display: flex;
  gap: 8px;
}

.batch-bar-enter-active,
.batch-bar-leave-active {
  transition: all 0.3s ease;
}

.batch-bar-enter-from,
.batch-bar-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(100%);
}

.activity-detail {
  max-height: 60vh;
  overflow-y: auto;
}

.detail-section {
  margin-bottom: 24px;
}

.detail-section h4 {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 12px;
  padding-bottom: 8px;
  border-bottom: 1px solid #f0f2f5;
}

.detail-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
}

.detail-item {
  display: flex;
  align-items: center;
}

.detail-item label {
  font-weight: 500;
  color: #606266;
  min-width: 80px;
}

.detail-item span {
  color: #303133;
}

.description-content,
.requirements-content {
  background: #f8f9fa;
  border-radius: 8px;
  padding: 16px;
  color: #303133;
  line-height: 1.6;
}

.registration-stats {
  display: flex;
  gap: 40px;
  padding: 16px;
  background: #f8f9fa;
  border-radius: 8px;
}

.stat-item {
  text-align: center;
}

.stat-item .stat-number {
  font-size: 24px;
  font-weight: 700;
  color: #409EFF;
  line-height: 1;
  margin-bottom: 4px;
}

.stat-item .stat-text {
  font-size: 14px;
  color: #909399;
}

@media (max-width: 768px) {
  .page-header {
    flex-direction: column;
    gap: 16px;
    align-items: flex-start;
  }

  .stats-row {
    grid-template-columns: repeat(2, 1fr);
  }

  .filter-section {
    flex-direction: column;
    gap: 16px;
    align-items: stretch;
  }

  .filter-left {
    flex-wrap: wrap;
  }

  .detail-grid {
    grid-template-columns: 1fr;
  }

  .registration-stats {
    flex-direction: column;
    gap: 16px;
  }

  .batch-actions {
    left: 20px;
    right: 20px;
    transform: none;
    flex-direction: column;
    gap: 12px;
  }
}
</style>