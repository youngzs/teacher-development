<template>
  <div class="files-container">
    <div class="page-header">
      <h1>文件管理</h1>
      <p>管理系统中所有上传的文件</p>
    </div>

    <div class="files-content">
      <!-- 搜索和筛选 -->
      <el-card class="filter-card">
        <el-form :inline="true" :model="filterForm" class="filter-form">
          <el-form-item label="文件名">
            <el-input
              v-model="filterForm.filename"
              placeholder="搜索文件名"
              clearable
              @clear="handleSearch"
              @keyup.enter="handleSearch"
            />
          </el-form-item>
          
          <el-form-item label="上传者">
            <el-input
              v-model="filterForm.uploader"
              placeholder="搜索上传者姓名"
              clearable
              @clear="handleSearch"
              @keyup.enter="handleSearch"
            />
          </el-form-item>
          
          <el-form-item label="文件类型">
            <el-select
              v-model="filterForm.fileType"
              placeholder="全部类型"
              clearable
              @change="handleSearch"
            >
              <el-option label="图片" value="image" />
              <el-option label="文档" value="document" />
              <el-option label="视频" value="video" />
              <el-option label="音频" value="audio" />
              <el-option label="压缩包" value="archive" />
              <el-option label="其他" value="other" />
            </el-select>
          </el-form-item>
          
          <el-form-item label="关联类型">
            <el-select
              v-model="filterForm.relatedType"
              placeholder="全部关联"
              clearable
              @change="handleSearch"
            >
              <el-option label="活动" value="activity" />
              <el-option label="报名" value="registration" />
              <el-option label="成果" value="achievement" />
            </el-select>
          </el-form-item>
          
          <el-form-item label="上传时间">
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
                <el-icon><Files /></el-icon>
              </div>
              <div class="stat-content">
                <div class="stat-value">{{ stats.total }}</div>
                <div class="stat-label">总文件数</div>
              </div>
            </div>
          </el-card>
        </el-col>
        <el-col :span="6">
          <el-card class="stat-card">
            <div class="stat-item">
              <div class="stat-icon" style="background-color: #67C23A;">
                <el-icon><FolderOpened /></el-icon>
              </div>
              <div class="stat-content">
                <div class="stat-value">{{ formatFileSize(stats.totalSize) }}</div>
                <div class="stat-label">总存储大小</div>
              </div>
            </div>
          </el-card>
        </el-col>
        <el-col :span="6">
          <el-card class="stat-card">
            <div class="stat-item">
              <div class="stat-icon" style="background-color: #E6A23C;">
                <el-icon><Picture /></el-icon>
              </div>
              <div class="stat-content">
                <div class="stat-value">{{ stats.imageCount }}</div>
                <div class="stat-label">图片文件</div>
              </div>
            </div>
          </el-card>
        </el-col>
        <el-col :span="6">
          <el-card class="stat-card">
            <div class="stat-item">
              <div class="stat-icon" style="background-color: #F56C6C;">
                <el-icon><Document /></el-icon>
              </div>
              <div class="stat-content">
                <div class="stat-value">{{ stats.documentCount }}</div>
                <div class="stat-label">文档文件</div>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>

      <!-- 文件列表 -->
      <el-card class="list-card">
        <template #header>
          <div class="card-header">
            <span>文件列表</span>
            <div class="header-actions">
              <el-button
                type="danger"
                @click="batchDelete"
                :disabled="!selectedRows.length"
              >
                <el-icon><Delete /></el-icon>
                批量删除
              </el-button>
              <el-button
                type="primary"
                @click="uploadFile"
              >
                <el-icon><Upload /></el-icon>
                上传文件
              </el-button>
            </div>
          </div>
        </template>

        <el-table
          v-loading="loading"
          :data="files"
          style="width: 100%"
          stripe
          @selection-change="handleSelectionChange"
        >
          <el-table-column
            type="selection"
            width="55"
          />
          <el-table-column
            prop="original_name"
            label="文件名"
            min-width="200"
            show-overflow-tooltip
          >
            <template #default="{ row }">
              <div class="file-name">
                <el-icon class="file-icon">
                  <component :is="getFileIcon(row.mime_type)" />
                </el-icon>
                {{ row.original_name }}
              </div>
            </template>
          </el-table-column>
          <el-table-column
            prop="file_size"
            label="文件大小"
            width="100"
            align="center"
          >
            <template #default="{ row }">
              {{ formatFileSize(row.file_size) }}
            </template>
          </el-table-column>
          <el-table-column
            prop="mime_type"
            label="文件类型"
            width="120"
            align="center"
          >
            <template #default="{ row }">
              <el-tag
                :type="getFileTypeColor(row.mime_type)"
                size="small"
              >
                {{ getFileTypeLabel(row.mime_type) }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column
            prop="uploader_name"
            label="上传者"
            width="100"
          />
          <el-table-column
            prop="related_type"
            label="关联类型"
            width="100"
            align="center"
          >
            <template #default="{ row }">
              <el-tag
                v-if="row.related_type"
                :type="getRelatedTypeColor(row.related_type)"
                size="small"
              >
                {{ getRelatedTypeLabel(row.related_type) }}
              </el-tag>
              <span v-else>-</span>
            </template>
          </el-table-column>
          <el-table-column
            prop="created_at"
            label="上传时间"
            width="160"
          >
            <template #default="{ row }">
              {{ formatDateTime(row.created_at) }}
            </template>
          </el-table-column>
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
                @click="viewFile(row)"
              >
                查看
              </el-button>
              <el-button
                type="success"
                size="small"
                text
                @click="downloadFile(row)"
              >
                下载
              </el-button>
              <el-button
                type="danger"
                size="small"
                text
                @click="deleteFile(row)"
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

    <!-- 上传对话框 -->
    <el-dialog
      v-model="uploadDialogVisible"
      title="上传文件"
      width="600px"
    >
      <el-upload
        ref="uploadRef"
        class="upload-demo"
        drag
        :action="uploadUrl"
        :headers="uploadHeaders"
        :on-success="handleUploadSuccess"
        :on-error="handleUploadError"
        :file-list="uploadFileList"
        multiple
        :limit="5"
        :on-exceed="handleExceed"
      >
        <el-icon class="el-icon--upload"><upload-filled /></el-icon>
        <div class="el-upload__text">
          将文件拖到此处，或<em>点击上传</em>
        </div>
        <template #tip>
          <div class="el-upload__tip">
            最多上传5个文件，单个文件不超过10MB
          </div>
        </template>
      </el-upload>
      <template #footer>
        <el-button @click="uploadDialogVisible = false">关闭</el-button>
      </template>
    </el-dialog>

    <!-- 文件预览对话框 -->
    <el-dialog
      v-model="previewDialogVisible"
      :title="currentFile.original_name"
      width="800px"
    >
      <div class="file-preview">
        <!-- 图片预览 -->
        <div v-if="isImage(currentFile.mime_type)" class="image-preview">
          <el-image
            :src="getFileUrl(currentFile)"
            fit="contain"
            style="width: 100%; max-height: 500px;"
          />
        </div>
        
        <!-- 文本预览 -->
        <div v-else-if="isText(currentFile.mime_type)" class="text-preview">
          <div class="text-content" v-loading="textLoading">
            <pre v-if="textContent">{{ textContent }}</pre>
            <el-empty v-else description="无法加载文件内容" />
          </div>
        </div>
        
        <!-- 其他文件类型 -->
        <div v-else class="other-preview">
          <el-result
            icon="warning"
            title="无法预览此文件类型"
            sub-title="您可以下载文件进行查看"
          >
            <template #extra>
              <el-button
                type="primary"
                @click="downloadFile(currentFile)"
              >
                下载文件
              </el-button>
            </template>
          </el-result>
        </div>
      </div>
      <template #footer>
        <el-button @click="previewDialogVisible = false">关闭</el-button>
        <el-button
          type="primary"
          @click="downloadFile(currentFile)"
        >
          下载
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Search,
  Refresh,
  Delete,
  Upload,
  Files,
  FolderOpened,
  Picture,
  Document,
  UploadFilled
} from '@element-plus/icons-vue'
import { useUserStore } from '@/stores/user'
import api from '@/utils/api'

const userStore = useUserStore()

// 数据状态
const loading = ref(false)
const files = ref([])
const selectedRows = ref([])
const currentPage = ref(1)
const pageSize = ref(20)
const total = ref(0)
const uploadDialogVisible = ref(false)
const previewDialogVisible = ref(false)
const currentFile = ref({})
const uploadFileList = ref([])
const textContent = ref('')
const textLoading = ref(false)

// 筛选表单
const filterForm = reactive({
  filename: '',
  uploader: '',
  fileType: '',
  relatedType: '',
  dateRange: []
})

// 统计数据
const stats = reactive({
  total: 0,
  totalSize: 0,
  imageCount: 0,
  documentCount: 0
})

// 上传配置
const uploadUrl = computed(() => `${api.defaults.baseURL}/files/upload`)
const uploadHeaders = computed(() => ({
  'Authorization': `Bearer ${userStore.token}`
}))

// 加载统计数据
const loadStats = async () => {
  try {
    const response = await api.get('/files/statistics/overview')
    const data = response.data
    
    stats.total = data.total || 0
    stats.totalSize = data.totalSize || 0
    stats.imageCount = data.imageCount || 0
    stats.documentCount = data.documentCount || 0
  } catch (error) {
    console.error('加载统计数据失败:', error)
  }
}

// 加载文件列表
const loadFiles = async () => {
  try {
    loading.value = true
    
    const params = {
      page: currentPage.value,
      limit: pageSize.value
    }
    
    // 添加筛选参数
    if (filterForm.filename) {
      params.filename = filterForm.filename
    }
    if (filterForm.uploader) {
      params.uploader = filterForm.uploader
    }
    if (filterForm.fileType) {
      params.file_type = filterForm.fileType
    }
    if (filterForm.relatedType) {
      params.related_type = filterForm.relatedType
    }
    if (filterForm.dateRange && filterForm.dateRange.length === 2) {
      params.start_date = filterForm.dateRange[0]
      params.end_date = filterForm.dateRange[1]
    }
    
    const response = await api.get('/files', { params })
    files.value = response.data.files || []
    total.value = response.data.total || 0
  } catch (error) {
    console.error('加载文件列表失败:', error)
    ElMessage.error('加载文件列表失败')
  } finally {
    loading.value = false
  }
}

// 搜索
const handleSearch = () => {
  currentPage.value = 1
  loadFiles()
}

// 重置筛选
const resetFilter = () => {
  filterForm.filename = ''
  filterForm.uploader = ''
  filterForm.fileType = ''
  filterForm.relatedType = ''
  filterForm.dateRange = []
  handleSearch()
}

// 选择行变化
const handleSelectionChange = (rows) => {
  selectedRows.value = rows
}

// 上传文件
const uploadFile = () => {
  uploadDialogVisible.value = true
  uploadFileList.value = []
}

// 上传成功
const handleUploadSuccess = (response, file) => {
  ElMessage.success('文件上传成功')
  loadFiles()
  loadStats()
}

// 上传错误
const handleUploadError = (error, file) => {
  console.error('文件上传失败:', error)
  ElMessage.error('文件上传失败')
}

// 文件数量超限
const handleExceed = (files, fileList) => {
  ElMessage.warning('最多只能上传5个文件')
}

// 查看文件
const viewFile = async (file) => {
  currentFile.value = file
  previewDialogVisible.value = true
  
  // 如果是文本文件，加载内容
  if (isText(file.mime_type)) {
    await loadTextContent(file)
  }
}

// 加载文本文件内容
const loadTextContent = async (file) => {
  try {
    textLoading.value = true
    textContent.value = ''
    
    const response = await api.get(`/files/${file.id}/download`, {
      responseType: 'text'
    })
    
    textContent.value = response.data
  } catch (error) {
    console.error('加载文本文件失败:', error)
    textContent.value = ''
  } finally {
    textLoading.value = false
  }
}

// 下载文件
const downloadFile = async (file) => {
  try {
    const response = await api.get(`/files/${file.id}/download`, {
      responseType: 'blob'
    })
    
    const blob = new Blob([response.data])
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = file.original_name
    link.click()
    window.URL.revokeObjectURL(url)
    
    ElMessage.success('文件下载成功')
  } catch (error) {
    console.error('文件下载失败:', error)
    ElMessage.error('文件下载失败')
  }
}

// 删除文件
const deleteFile = async (file) => {
  try {
    await ElMessageBox.confirm(
      '确定要删除这个文件吗？删除后无法恢复。',
      '确认删除',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )

    await api.delete(`/files/${file.id}`)
    ElMessage.success('文件删除成功')
    loadFiles()
    loadStats()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除文件失败:', error)
      ElMessage.error('删除文件失败')
    }
  }
}

// 批量删除
const batchDelete = async () => {
  try {
    await ElMessageBox.confirm(
      `确定要删除选中的 ${selectedRows.value.length} 个文件吗？删除后无法恢复。`,
      '批量删除',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )

    let successCount = 0
    for (const file of selectedRows.value) {
      try {
        await api.delete(`/files/${file.id}`)
        successCount++
      } catch (error) {
        console.error(`删除文件 ${file.original_name} 失败:`, error)
      }
    }
    
    ElMessage.success(`成功删除 ${successCount} 个文件`)
    loadFiles()
    loadStats()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('批量删除失败:', error)
      ElMessage.error('批量删除失败')
    }
  }
}

// 分页处理
const handleSizeChange = (val) => {
  pageSize.value = val
  loadFiles()
}

const handleCurrentChange = (val) => {
  currentPage.value = val
  loadFiles()
}

// 工具函数
const formatFileSize = (size) => {
  if (!size) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  let unitIndex = 0
  let fileSize = size
  
  while (fileSize >= 1024 && unitIndex < units.length - 1) {
    fileSize /= 1024
    unitIndex++
  }
  
  return `${fileSize.toFixed(2)} ${units[unitIndex]}`
}

const getFileIcon = (mimeType) => {
  if (mimeType?.startsWith('image/')) return 'Picture'
  if (mimeType?.includes('pdf')) return 'Document'
  if (mimeType?.includes('word') || mimeType?.includes('text')) return 'Document'
  if (mimeType?.includes('sheet') || mimeType?.includes('excel')) return 'Document'
  if (mimeType?.includes('presentation') || mimeType?.includes('powerpoint')) return 'Document'
  if (mimeType?.startsWith('video/')) return 'VideoPlay'
  if (mimeType?.startsWith('audio/')) return 'Headphone'
  if (mimeType?.includes('zip') || mimeType?.includes('rar')) return 'FolderOpened'
  return 'Document'
}

const getFileTypeLabel = (mimeType) => {
  if (mimeType?.startsWith('image/')) return '图片'
  if (mimeType?.includes('pdf')) return 'PDF'
  if (mimeType?.includes('word')) return 'Word'
  if (mimeType?.includes('sheet') || mimeType?.includes('excel')) return 'Excel'
  if (mimeType?.includes('presentation') || mimeType?.includes('powerpoint')) return 'PPT'
  if (mimeType?.startsWith('video/')) return '视频'
  if (mimeType?.startsWith('audio/')) return '音频'
  if (mimeType?.includes('zip') || mimeType?.includes('rar')) return '压缩包'
  return '其他'
}

const getFileTypeColor = (mimeType) => {
  if (mimeType?.startsWith('image/')) return 'success'
  if (mimeType?.includes('pdf')) return 'danger'
  if (mimeType?.includes('word')) return 'primary'
  if (mimeType?.includes('sheet') || mimeType?.includes('excel')) return 'success'
  if (mimeType?.includes('presentation') || mimeType?.includes('powerpoint')) return 'warning'
  if (mimeType?.startsWith('video/')) return 'info'
  if (mimeType?.startsWith('audio/')) return 'info'
  return ''
}

const getRelatedTypeLabel = (type) => {
  const typeMap = {
    activity: '活动',
    registration: '报名',
    achievement: '成果'
  }
  return typeMap[type] || type
}

const getRelatedTypeColor = (type) => {
  const colorMap = {
    activity: 'primary',
    registration: 'success',
    achievement: 'warning'
  }
  return colorMap[type] || ''
}

const isImage = (mimeType) => {
  return mimeType?.startsWith('image/')
}

const isText = (mimeType) => {
  return mimeType?.startsWith('text/') || mimeType?.includes('json')
}

const getFileUrl = (file) => {
  return `${api.defaults.baseURL}/files/${file.id}/download`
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
  loadFiles()
})
</script>

<style scoped>
.files-container {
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

.file-name {
  display: flex;
  align-items: center;
  gap: 8px;
}

.file-icon {
  color: #409EFF;
}

.file-preview {
  padding: 20px;
}

.image-preview {
  display: flex;
  justify-content: center;
  align-items: center;
}

.text-preview,
.other-preview {
  padding: 20px;
}

.text-content {
  max-height: 400px;
  overflow-y: auto;
  border: 1px solid #DCDFE6;
  border-radius: 4px;
  padding: 15px;
  background-color: #F5F7FA;
}

.text-content pre {
  margin: 0;
  font-family: 'Monaco', 'Consolas', 'Courier New', monospace;
  font-size: 12px;
  line-height: 1.5;
  white-space: pre-wrap;
  word-wrap: break-word;
}

:deep(.el-table) {
  margin-bottom: 20px;
}

:deep(.el-pagination) {
  justify-content: center;
}

:deep(.el-upload-dragger) {
  width: 100%;
}
</style>