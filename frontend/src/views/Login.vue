<template>
  <div class="login-container">
    <div class="login-card">
      <div class="login-header">
        <h1>智慧教师发展平台</h1>
        <p>Teacher Development Platform</p>
      </div>
      
      <el-form 
        ref="loginFormRef" 
        :model="loginForm" 
        :rules="loginRules" 
        class="login-form"
        @submit.prevent="handleLogin"
      >
        <el-form-item prop="username">
          <el-input
            v-model="loginForm.username"
            placeholder="请输入用户名"
            prefix-icon="User"
            size="large"
          />
        </el-form-item>
        
        <el-form-item prop="password">
          <el-input
            v-model="loginForm.password"
            type="password"
            placeholder="请输入密码"
            prefix-icon="Lock"
            size="large"
            show-password
            @keyup.enter="handleLogin"
          />
        </el-form-item>
        
        <el-form-item prop="role">
          <el-radio-group v-model="loginForm.role" size="large">
            <el-radio value="teacher">教师</el-radio>
            <el-radio value="admin">管理员</el-radio>
          </el-radio-group>
        </el-form-item>
        
        <el-form-item>
          <el-button 
            type="primary" 
            size="large" 
            :loading="loading" 
            @click="handleLogin"
            class="login-button"
          >
            {{ loading ? '登录中...' : '登录' }}
          </el-button>
        </el-form-item>
      </el-form>
      
      <div class="demo-accounts">
        <p>演示账号：</p>
        <div class="account-list">
          <span @click="fillDemoAccount('teacher')">教师: teacher / 123456</span>
          <span @click="fillDemoAccount('admin')">管理员: admin / 123456</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores/user'

const router = useRouter()
const userStore = useUserStore()

const loginFormRef = ref()
const loading = ref(false)

const loginForm = reactive({
  username: '',
  password: '',
  role: 'teacher'
})

const loginRules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码长度不能少于6位', trigger: 'blur' }
  ],
  role: [
    { required: true, message: '请选择角色', trigger: 'change' }
  ]
}

const handleLogin = async () => {
  if (!loginFormRef.value) return
  
  await loginFormRef.value.validate(async (valid) => {
    if (!valid) return
    
    loading.value = true
    
    try {
      const result = await userStore.login(loginForm)
      
      if (result.success) {
        ElMessage.success('登录成功')
        
        // 根据角色跳转到对应页面
        if (userStore.user.role === 'teacher') {
          router.push('/teacher')
        } else if (userStore.user.role === 'admin') {
          router.push('/admin')
        }
      } else {
        ElMessage.error(result.message)
      }
    } catch (error) {
      ElMessage.error('登录失败，请稍后重试')
    } finally {
      loading.value = false
    }
  })
}

const fillDemoAccount = (role) => {
  if (role === 'teacher') {
    loginForm.username = 'teacher'
    loginForm.password = '123456'
    loginForm.role = 'teacher'
  } else if (role === 'admin') {
    loginForm.username = 'admin'
    loginForm.password = '123456'
    loginForm.role = 'admin'
  }
}
</script>

<style scoped>
.login-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 20px;
}

.login-card {
  background: white;
  border-radius: 12px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
  padding: 40px;
  width: 100%;
  max-width: 400px;
}

.login-header {
  text-align: center;
  margin-bottom: 32px;
}

.login-header h1 {
  font-size: 28px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 8px;
}

.login-header p {
  font-size: 14px;
  color: #909399;
}

.login-form {
  margin-bottom: 24px;
}

.login-button {
  width: 100%;
  height: 48px;
  font-size: 16px;
  font-weight: 500;
}

.demo-accounts {
  text-align: center;
  color: #909399;
  font-size: 12px;
}

.demo-accounts p {
  margin-bottom: 8px;
}

.account-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.account-list span {
  cursor: pointer;
  color: #409eff;
  transition: color 0.3s;
}

.account-list span:hover {
  color: #66b1ff;
}

:deep(.el-form-item__label) {
  color: #606266;
  font-weight: 500;
}

:deep(.el-radio-group) {
  display: flex;
  justify-content: center;
  gap: 32px;
}

:deep(.el-radio) {
  margin-right: 0;
}
</style>