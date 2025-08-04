<template>
  <div class="profile-container">
    <div class="page-header">
      <h1>个人信息管理</h1>
      <p>查看和修改您的个人信息</p>
    </div>

    <div class="profile-content">
      <!-- 基本信息卡片 -->
      <el-card class="info-card">
        <template #header>
          <div class="card-header">
            <span>基本信息</span>
            <el-button
              v-if="!isEditing"
              type="primary"
              text
              @click="startEdit"
            >
              <el-icon><Edit /></el-icon>
              编辑
            </el-button>
          </div>
        </template>

        <el-form
          ref="formRef"
          :model="userInfo"
          :rules="formRules"
          :disabled="!isEditing"
          label-width="100px"
        >
          <el-row :gutter="20">
            <el-col :span="12">
              <el-form-item label="用户名" prop="username">
                <el-input v-model="userInfo.username" disabled />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="姓名" prop="name">
                <el-input v-model="userInfo.name" placeholder="请输入姓名" />
              </el-form-item>
            </el-col>
          </el-row>

          <el-row :gutter="20">
            <el-col :span="12">
              <el-form-item label="邮箱" prop="email">
                <el-input v-model="userInfo.email" placeholder="请输入邮箱" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="部门" prop="department">
                <el-input v-model="userInfo.department" placeholder="请输入部门" />
              </el-form-item>
            </el-col>
          </el-row>

          <el-row :gutter="20">
            <el-col :span="12">
              <el-form-item label="职称" prop="title">
                <el-select v-model="userInfo.title" placeholder="请选择职称">
                  <el-option label="助教" value="助教" />
                  <el-option label="讲师" value="讲师" />
                  <el-option label="副教授" value="副教授" />
                  <el-option label="教授" value="教授" />
                  <el-option label="其他" value="其他" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="注册时间">
                <el-input 
                  :value="formatDateTime(userInfo.created_at)" 
                  disabled 
                />
              </el-form-item>
            </el-col>
          </el-row>

          <div v-if="isEditing" class="form-actions">
            <el-button type="primary" @click="saveProfile">
              保存修改
            </el-button>
            <el-button @click="cancelEdit">取消</el-button>
          </div>
        </el-form>
      </el-card>

      <!-- 修改密码卡片 -->
      <el-card class="password-card">
        <template #header>
          <div class="card-header">
            <span>修改密码</span>
          </div>
        </template>

        <el-form
          ref="passwordFormRef"
          :model="passwordForm"
          :rules="passwordRules"
          label-width="100px"
          style="max-width: 500px"
        >
          <el-form-item label="当前密码" prop="oldPassword">
            <el-input
              v-model="passwordForm.oldPassword"
              type="password"
              placeholder="请输入当前密码"
              show-password
            />
          </el-form-item>

          <el-form-item label="新密码" prop="newPassword">
            <el-input
              v-model="passwordForm.newPassword"
              type="password"
              placeholder="请输入新密码"
              show-password
            />
          </el-form-item>

          <el-form-item label="确认密码" prop="confirmPassword">
            <el-input
              v-model="passwordForm.confirmPassword"
              type="password"
              placeholder="请再次输入新密码"
              show-password
            />
          </el-form-item>

          <el-form-item>
            <el-button type="primary" @click="changePassword">
              修改密码
            </el-button>
            <el-button @click="resetPasswordForm">重置</el-button>
          </el-form-item>
        </el-form>
      </el-card>

      <!-- 账号安全卡片 -->
      <el-card class="security-card">
        <template #header>
          <div class="card-header">
            <span>账号安全</span>
          </div>
        </template>

        <div class="security-items">
          <div class="security-item">
            <div class="item-info">
              <h4>登录密码</h4>
              <p>定期修改密码可以提高账号安全性</p>
            </div>
            <el-tag type="success">已设置</el-tag>
          </div>

          <div class="security-item">
            <div class="item-info">
              <h4>邮箱验证</h4>
              <p>验证邮箱可用于找回密码等功能</p>
            </div>
            <el-tag :type="userInfo.email ? 'success' : 'warning'">
              {{ userInfo.email ? '已绑定' : '未绑定' }}
            </el-tag>
          </div>

          <div class="security-item">
            <div class="item-info">
              <h4>最近登录</h4>
              <p>查看您的账号登录记录</p>
            </div>
            <el-button type="primary" text @click="viewLoginHistory">
              查看记录
            </el-button>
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
import { useUserStore } from '@/stores/user'
import api from '@/utils/api'

const userStore = useUserStore()
const formRef = ref()
const passwordFormRef = ref()
const isEditing = ref(false)

// 用户信息
const userInfo = reactive({
  username: '',
  name: '',
  email: '',
  department: '',
  title: '',
  created_at: ''
})

// 原始数据备份
let originalUserInfo = null

// 密码表单
const passwordForm = reactive({
  oldPassword: '',
  newPassword: '',
  confirmPassword: ''
})

// 表单验证规则
const formRules = {
  name: [
    { required: true, message: '请输入姓名', trigger: 'blur' },
    { min: 2, max: 20, message: '姓名长度应在2-20个字符之间', trigger: 'blur' }
  ],
  email: [
    { required: true, message: '请输入邮箱', trigger: 'blur' },
    { type: 'email', message: '请输入正确的邮箱格式', trigger: 'blur' }
  ],
  department: [
    { required: true, message: '请输入部门', trigger: 'blur' }
  ],
  title: [
    { required: true, message: '请选择职称', trigger: 'change' }
  ]
}

// 密码验证规则
const validatePassword = (rule, value, callback) => {
  if (value === '') {
    callback(new Error('请输入新密码'))
  } else if (value.length < 6) {
    callback(new Error('密码长度不能少于6位'))
  } else if (value === passwordForm.oldPassword) {
    callback(new Error('新密码不能与原密码相同'))
  } else {
    callback()
  }
}

const validateConfirmPassword = (rule, value, callback) => {
  if (value === '') {
    callback(new Error('请再次输入新密码'))
  } else if (value !== passwordForm.newPassword) {
    callback(new Error('两次输入密码不一致'))
  } else {
    callback()
  }
}

const passwordRules = {
  oldPassword: [
    { required: true, message: '请输入当前密码', trigger: 'blur' }
  ],
  newPassword: [
    { required: true, validator: validatePassword, trigger: 'blur' }
  ],
  confirmPassword: [
    { required: true, validator: validateConfirmPassword, trigger: 'blur' }
  ]
}

// 加载用户信息
const loadUserInfo = async () => {
  try {
    const response = await api.get('/users/profile')
    Object.assign(userInfo, response.data)
    // 保存原始数据
    originalUserInfo = { ...response.data }
  } catch (error) {
    console.error('加载用户信息失败:', error)
    ElMessage.error('加载用户信息失败')
  }
}

// 开始编辑
const startEdit = () => {
  isEditing.value = true
}

// 取消编辑
const cancelEdit = () => {
  // 恢复原始数据
  if (originalUserInfo) {
    Object.assign(userInfo, originalUserInfo)
  }
  isEditing.value = false
  formRef.value?.clearValidate()
}

// 保存个人信息
const saveProfile = async () => {
  try {
    await formRef.value?.validate()
    
    const response = await api.put('/users/profile', {
      name: userInfo.name,
      email: userInfo.email,
      department: userInfo.department,
      title: userInfo.title
    })

    ElMessage.success('个人信息更新成功')
    // 更新原始数据
    originalUserInfo = { ...userInfo }
    isEditing.value = false
    
    // 更新store中的用户信息
    userStore.updateUserInfo({
      name: userInfo.name,
      email: userInfo.email
    })
  } catch (error) {
    console.error('更新个人信息失败:', error)
    ElMessage.error(error.response?.data?.error || '更新个人信息失败')
  }
}

// 修改密码
const changePassword = async () => {
  try {
    await passwordFormRef.value?.validate()
    
    await api.put('/auth/change-password', {
      oldPassword: passwordForm.oldPassword,
      newPassword: passwordForm.newPassword
    })

    ElMessage.success('密码修改成功，请重新登录')
    resetPasswordForm()
    
    // 延迟后退出登录
    setTimeout(() => {
      userStore.logout()
    }, 1500)
  } catch (error) {
    console.error('修改密码失败:', error)
    ElMessage.error(error.response?.data?.error || '修改密码失败')
  }
}

// 重置密码表单
const resetPasswordForm = () => {
  passwordForm.oldPassword = ''
  passwordForm.newPassword = ''
  passwordForm.confirmPassword = ''
  passwordFormRef.value?.clearValidate()
}

// 查看登录历史
const viewLoginHistory = () => {
  // 模拟登录历史数据
  const mockHistory = [
    { time: '2025-06-01 09:15:23', ip: '192.168.1.100', device: 'Chrome 浏览器', location: '办公室' },
    { time: '2025-05-30 14:22:10', ip: '192.168.1.105', device: 'Firefox 浏览器', location: '会议室' },
    { time: '2025-05-29 08:45:33', ip: '10.0.2.15', device: 'Edge 浏览器', location: '家中' },
    { time: '2025-05-28 16:30:45', ip: '192.168.1.100', device: 'Chrome 浏览器', location: '办公室' }
  ]
  
  const historyText = mockHistory.map(item => 
    `${item.time} - ${item.ip} - ${item.device} - ${item.location}`
  ).join('\n')
  
  ElMessageBox.alert(
    historyText,
    '最近登录记录',
    {
      confirmButtonText: '确定',
      customStyle: {
        width: '500px'
      }
    }
  )
}

// 格式化日期时间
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
  loadUserInfo()
})
</script>

<style scoped>
.profile-container {
  padding: 20px;
}

.page-header {
  margin-bottom: 30px;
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

.profile-content {
  max-width: 1200px;
  margin: 0 auto;
}

.info-card,
.password-card,
.security-card {
  margin-bottom: 20px;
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

.security-items {
  padding: 10px 0;
}

.security-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 0;
  border-bottom: 1px solid #EBEEF5;
}

.security-item:last-child {
  border-bottom: none;
}

.item-info h4 {
  margin: 0 0 8px 0;
  font-size: 16px;
  font-weight: 500;
  color: #303133;
}

.item-info p {
  margin: 0;
  font-size: 14px;
  color: #909399;
}

:deep(.el-input.is-disabled .el-input__inner) {
  background-color: #F5F7FA;
  color: #606266;
}
</style>