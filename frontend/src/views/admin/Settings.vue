<template>
  <div class="settings-container">
    <div class="page-header">
      <h1>系统设置</h1>
      <p>管理系统的各项配置和参数</p>
    </div>

    <div class="settings-content">
      <!-- 基础设置 -->
      <el-card class="settings-card">
        <template #header>
          <div class="card-header">
            <span>基础设置</span>
            <el-button
              v-if="!isEditing.basic"
              type="primary"
              text
              @click="startEdit('basic')"
            >
              <el-icon><Edit /></el-icon>
              编辑
            </el-button>
          </div>
        </template>

        <el-form
          ref="basicFormRef"
          :model="basicSettings"
          :disabled="!isEditing.basic"
          label-width="120px"
        >
          <el-form-item label="系统名称">
            <el-input v-model="basicSettings.systemName" placeholder="输入系统名称" />
          </el-form-item>
          
          <el-form-item label="系统描述">
            <el-input
              v-model="basicSettings.systemDescription"
              type="textarea"
              :rows="3"
              placeholder="输入系统描述"
            />
          </el-form-item>
          
          <el-form-item label="管理员邮箱">
            <el-input v-model="basicSettings.adminEmail" placeholder="输入管理员邮箱" />
          </el-form-item>
          
          <el-form-item label="系统公告">
            <el-input
              v-model="basicSettings.announcement"
              type="textarea"
              :rows="4"
              placeholder="输入系统公告，支持HTML格式"
            />
          </el-form-item>

          <div v-if="isEditing.basic" class="form-actions">
            <el-button type="primary" @click="saveSettings('basic')">
              保存设置
            </el-button>
            <el-button @click="cancelEdit('basic')">取消</el-button>
          </div>
        </el-form>
      </el-card>

      <!-- 活动设置 -->
      <el-card class="settings-card">
        <template #header>
          <div class="card-header">
            <span>活动设置</span>
            <el-button
              v-if="!isEditing.activity"
              type="primary"
              text
              @click="startEdit('activity')"
            >
              <el-icon><Edit /></el-icon>
              编辑
            </el-button>
          </div>
        </template>

        <el-form
          ref="activityFormRef"
          :model="activitySettings"
          :disabled="!isEditing.activity"
          label-width="150px"
        >
          <el-form-item label="默认活动学分">
            <el-input-number
              v-model="activitySettings.defaultCredits"
              :min="0"
              :max="10"
              :step="0.5"
            />
          </el-form-item>
          
          <el-form-item label="最大参与人数">
            <el-input-number
              v-model="activitySettings.maxParticipants"
              :min="1"
              :max="1000"
            />
          </el-form-item>
          
          <el-form-item label="提前报名天数">
            <el-input-number
              v-model="activitySettings.advanceRegistrationDays"
              :min="1"
              :max="30"
            />
            <span class="input-tip">活动开始前多少天开放报名</span>
          </el-form-item>
          
          <el-form-item label="报名截止时间">
            <el-input-number
              v-model="activitySettings.registrationDeadlineHours"
              :min="1"
              :max="72"
            />
            <span class="input-tip">活动开始前多少小时停止报名</span>
          </el-form-item>
          
          <el-form-item label="自动批准报名">
            <el-switch
              v-model="activitySettings.autoApproval"
              active-text="是"
              inactive-text="否"
            />
            <span class="input-tip">是否自动批准用户报名申请</span>
          </el-form-item>
          
          <el-form-item label="允许取消报名">
            <el-switch
              v-model="activitySettings.allowCancellation"
              active-text="是"
              inactive-text="否"
            />
            <span class="input-tip">是否允许用户取消已报名的活动</span>
          </el-form-item>

          <div v-if="isEditing.activity" class="form-actions">
            <el-button type="primary" @click="saveSettings('activity')">
              保存设置
            </el-button>
            <el-button @click="cancelEdit('activity')">取消</el-button>
          </div>
        </el-form>
      </el-card>

      <!-- 用户设置 -->
      <el-card class="settings-card">
        <template #header>
          <div class="card-header">
            <span>用户设置</span>
            <el-button
              v-if="!isEditing.user"
              type="primary"
              text
              @click="startEdit('user')"
            >
              <el-icon><Edit /></el-icon>
              编辑
            </el-button>
          </div>
        </template>

        <el-form
          ref="userFormRef"
          :model="userSettings"
          :disabled="!isEditing.user"
          label-width="150px"
        >
          <el-form-item label="默认密码长度">
            <el-input-number
              v-model="userSettings.defaultPasswordLength"
              :min="6"
              :max="20"
            />
            <span class="input-tip">新用户默认密码长度</span>
          </el-form-item>
          
          <el-form-item label="强制密码复杂度">
            <el-switch
              v-model="userSettings.enforcePasswordComplexity"
              active-text="是"
              inactive-text="否"
            />
            <span class="input-tip">是否要求密码包含数字、字母和特殊字符</span>
          </el-form-item>
          
          <el-form-item label="密码过期天数">
            <el-input-number
              v-model="userSettings.passwordExpireDays"
              :min="0"
              :max="365"
            />
            <span class="input-tip">0表示永不过期</span>
          </el-form-item>
          
          <el-form-item label="允许用户注册">
            <el-switch
              v-model="userSettings.allowSelfRegistration"
              active-text="是"
              inactive-text="否"
            />
            <span class="input-tip">是否允许用户自主注册账号</span>
          </el-form-item>
          
          <el-form-item label="新用户默认角色">
            <el-select v-model="userSettings.defaultRole">
              <el-option label="教师" value="teacher" />
              <el-option label="管理员" value="admin" />
            </el-select>
          </el-form-item>

          <div v-if="isEditing.user" class="form-actions">
            <el-button type="primary" @click="saveSettings('user')">
              保存设置
            </el-button>
            <el-button @click="cancelEdit('user')">取消</el-button>
          </div>
        </el-form>
      </el-card>

      <!-- 文件设置 -->
      <el-card class="settings-card">
        <template #header>
          <div class="card-header">
            <span>文件设置</span>
            <el-button
              v-if="!isEditing.file"
              type="primary"
              text
              @click="startEdit('file')"
            >
              <el-icon><Edit /></el-icon>
              编辑
            </el-button>
          </div>
        </template>

        <el-form
          ref="fileFormRef"
          :model="fileSettings"
          :disabled="!isEditing.file"
          label-width="150px"
        >
          <el-form-item label="最大文件大小">
            <el-input-number
              v-model="fileSettings.maxFileSize"
              :min="1"
              :max="100"
            />
            <span class="input-tip">单位：MB</span>
          </el-form-item>
          
          <el-form-item label="允许的文件类型">
            <el-select
              v-model="fileSettings.allowedFileTypes"
              multiple
              placeholder="选择允许的文件类型"
            >
              <el-option label="图片 (jpg, png, gif)" value="image" />
              <el-option label="文档 (pdf, doc, docx)" value="document" />
              <el-option label="演示文稿 (ppt, pptx)" value="presentation" />
              <el-option label="表格 (xls, xlsx)" value="spreadsheet" />
              <el-option label="压缩包 (zip, rar)" value="archive" />
              <el-option label="视频 (mp4, avi)" value="video" />
              <el-option label="音频 (mp3, wav)" value="audio" />
            </el-select>
          </el-form-item>
          
          <el-form-item label="自动清理文件">
            <el-switch
              v-model="fileSettings.autoCleanup"
              active-text="是"
              inactive-text="否"
            />
            <span class="input-tip">是否自动清理未使用的文件</span>
          </el-form-item>
          
          <el-form-item label="文件保留天数">
            <el-input-number
              v-model="fileSettings.fileRetentionDays"
              :min="1"
              :max="365"
              :disabled="!fileSettings.autoCleanup"
            />
            <span class="input-tip">未使用文件的保留天数</span>
          </el-form-item>

          <div v-if="isEditing.file" class="form-actions">
            <el-button type="primary" @click="saveSettings('file')">
              保存设置
            </el-button>
            <el-button @click="cancelEdit('file')">取消</el-button>
          </div>
        </el-form>
      </el-card>

      <!-- 系统维护 -->
      <el-card class="settings-card">
        <template #header>
          <div class="card-header">
            <span>系统维护</span>
          </div>
        </template>

        <div class="maintenance-section">
          <el-alert
            title="系统维护工具"
            description="以下操作可能影响系统正常运行，请谨慎使用"
            type="warning"
            :closable="false"
            show-icon
          />

          <div class="maintenance-actions">
            <el-row :gutter="20">
              <el-col :span="8">
                <el-card class="action-card">
                  <div class="action-item">
                    <h4>数据库清理</h4>
                    <p>清理系统中的垃圾数据和临时文件</p>
                    <el-button type="primary" @click="cleanupDatabase">
                      执行清理
                    </el-button>
                  </div>
                </el-card>
              </el-col>
              
              <el-col :span="8">
                <el-card class="action-card">
                  <div class="action-item">
                    <h4>缓存清除</h4>
                    <p>清除系统缓存，提高运行效率</p>
                    <el-button type="warning" @click="clearCache">
                      清除缓存
                    </el-button>
                  </div>
                </el-card>
              </el-col>
              
              <el-col :span="8">
                <el-card class="action-card">
                  <div class="action-item">
                    <h4>数据备份</h4>
                    <p>创建系统数据的完整备份</p>
                    <el-button type="success" @click="backupData">
                      创建备份
                    </el-button>
                  </div>
                </el-card>
              </el-col>
            </el-row>
          </div>
        </div>
      </el-card>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Edit } from '@element-plus/icons-vue'
import api from '@/utils/api'

// 编辑状态
const isEditing = reactive({
  basic: false,
  activity: false,
  user: false,
  file: false
})

// 基础设置
const basicSettings = reactive({
  systemName: '智慧教师发展平台',
  systemDescription: '专为教师发展管理人员和教师设计的综合性管理系统',
  adminEmail: 'admin@university.edu',
  announcement: '欢迎使用智慧教师发展平台！请及时关注系统通知和活动信息。'
})

// 活动设置
const activitySettings = reactive({
  defaultCredits: 2,
  maxParticipants: 50,
  advanceRegistrationDays: 7,
  registrationDeadlineHours: 24,
  autoApproval: true,
  allowCancellation: true
})

// 用户设置
const userSettings = reactive({
  defaultPasswordLength: 8,
  enforcePasswordComplexity: false,
  passwordExpireDays: 0,
  allowSelfRegistration: false,
  defaultRole: 'teacher'
})

// 文件设置
const fileSettings = reactive({
  maxFileSize: 10,
  allowedFileTypes: ['image', 'document', 'presentation'],
  autoCleanup: false,
  fileRetentionDays: 30
})

// 原始数据备份
const originalSettings = reactive({
  basic: {},
  activity: {},
  user: {},
  file: {}
})

// 表单引用
const basicFormRef = ref()
const activityFormRef = ref()
const userFormRef = ref()
const fileFormRef = ref()

// 加载设置
const loadSettings = async () => {
  try {
    // 模拟加载设置数据
    // 在实际项目中，这里应该从API获取设置
    
    // 保存原始数据
    originalSettings.basic = { ...basicSettings }
    originalSettings.activity = { ...activitySettings }
    originalSettings.user = { ...userSettings }
    originalSettings.file = { ...fileSettings }
    
    ElMessage.success('设置加载完成')
  } catch (error) {
    console.error('加载设置失败:', error)
    ElMessage.error('加载设置失败')
  }
}

// 开始编辑
const startEdit = (section) => {
  isEditing[section] = true
}

// 取消编辑
const cancelEdit = (section) => {
  // 恢复原始数据
  switch (section) {
    case 'basic':
      Object.assign(basicSettings, originalSettings.basic)
      break
    case 'activity':
      Object.assign(activitySettings, originalSettings.activity)
      break
    case 'user':
      Object.assign(userSettings, originalSettings.user)
      break
    case 'file':
      Object.assign(fileSettings, originalSettings.file)
      break
  }
  
  isEditing[section] = false
}

// 保存设置
const saveSettings = async (section) => {
  try {
    // 在实际项目中，这里应该调用API保存设置
    
    // 模拟保存过程
    await new Promise(resolve => setTimeout(resolve, 1000))
    
    // 更新原始数据
    switch (section) {
      case 'basic':
        originalSettings.basic = { ...basicSettings }
        break
      case 'activity':
        originalSettings.activity = { ...activitySettings }
        break
      case 'user':
        originalSettings.user = { ...userSettings }
        break
      case 'file':
        originalSettings.file = { ...fileSettings }
        break
    }
    
    isEditing[section] = false
    ElMessage.success('设置保存成功')
  } catch (error) {
    console.error('保存设置失败:', error)
    ElMessage.error('保存设置失败')
  }
}

// 数据库清理
const cleanupDatabase = async () => {
  try {
    await ElMessageBox.confirm(
      '数据库清理将删除系统中的垃圾数据，确定要继续吗？',
      '确认清理',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )

    // 模拟数据库清理过程
    const loadingMsg = ElMessage({
      message: '正在清理数据库...',
      type: 'info',
      duration: 0
    })
    
    // 模拟清理过程
    await new Promise(resolve => setTimeout(resolve, 2000))
    
    loadingMsg.close()
    ElMessage.success('数据库清理完成！清理了临时文件和无效数据。')
  } catch (error) {
    if (error !== 'cancel') {
      console.error('数据库清理失败:', error)
      ElMessage.error('数据库清理失败')
    }
  }
}

// 清除缓存
const clearCache = async () => {
  try {
    await ElMessageBox.confirm(
      '清除缓存可能影响系统性能，确定要继续吗？',
      '确认清除',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )

    // 模拟缓存清除过程
    const loadingMsg = ElMessage({
      message: '正在清除缓存...',
      type: 'info',
      duration: 0
    })
    
    // 模拟清除过程
    await new Promise(resolve => setTimeout(resolve, 1500))
    
    loadingMsg.close()
    ElMessage.success('系统缓存已清除！')
  } catch (error) {
    if (error !== 'cancel') {
      console.error('清除缓存失败:', error)
      ElMessage.error('清除缓存失败')
    }
  }
}

// 数据备份
const backupData = async () => {
  try {
    await ElMessageBox.confirm(
      '创建数据备份可能需要一些时间，确定要继续吗？',
      '确认备份',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'info'
      }
    )

    // 模拟数据备份过程
    const loadingMsg = ElMessage({
      message: '正在创建数据备份...',
      type: 'info',
      duration: 0
    })
    
    // 模拟备份过程
    await new Promise(resolve => setTimeout(resolve, 3000))
    
    loadingMsg.close()
    
    // 创建备份文件下载
    const backupData = {
      timestamp: new Date().toISOString(),
      version: 'v2.1',
      tables: ['users', 'activities', 'registrations', 'achievements', 'files'],
      status: 'completed'
    }
    
    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', `系统备份_${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.json`)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    
    ElMessage.success('数据备份创建成功！备份文件已下载。')
  } catch (error) {
    if (error !== 'cancel') {
      console.error('数据备份失败:', error)
      ElMessage.error('数据备份失败')
    }
  }
}

// 初始化
onMounted(() => {
  loadSettings()
})
</script>

<style scoped>
.settings-container {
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

.settings-content {
  max-width: 1200px;
  margin: 0 auto;
}

.settings-card {
  margin-bottom: 30px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 18px;
  font-weight: 500;
}

.form-actions {
  margin-top: 30px;
  padding-top: 20px;
  border-top: 1px solid #EBEEF5;
  text-align: right;
}

.input-tip {
  margin-left: 10px;
  color: #909399;
  font-size: 12px;
}

.maintenance-section {
  padding: 20px 0;
}

.maintenance-actions {
  margin-top: 20px;
}

.action-card {
  height: 100%;
}

.action-item {
  text-align: center;
  padding: 20px;
}

.action-item h4 {
  margin: 0 0 10px 0;
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}

.action-item p {
  margin: 0 0 20px 0;
  color: #606266;
  font-size: 14px;
  line-height: 1.5;
}

:deep(.el-input.is-disabled .el-input__inner) {
  background-color: #F5F7FA;
  color: #606266;
}

:deep(.el-textarea.is-disabled .el-textarea__inner) {
  background-color: #F5F7FA;
  color: #606266;
}

:deep(.el-input-number.is-disabled .el-input__inner) {
  background-color: #F5F7FA;
  color: #606266;
}

:deep(.el-switch.is-disabled) {
  opacity: 0.6;
}

:deep(.el-select.is-disabled .el-input.is-disabled .el-input__inner) {
  background-color: #F5F7FA;
  color: #606266;
}
</style>