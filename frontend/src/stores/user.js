import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import api from '@/utils/api'

export const useUserStore = defineStore('user', () => {
  // 状态
  const user = ref(null)
  const token = ref(localStorage.getItem('token'))

  // 计算属性
  const isLoggedIn = computed(() => !!token.value && !!user.value)
  const isTeacher = computed(() => user.value?.role === 'teacher')
  const isAdmin = computed(() => user.value?.role === 'admin')

  // 登录
  const login = async (credentials) => {
    try {
      const response = await api.post('/auth/login', credentials)
      const { token: newToken, user: userInfo } = response.data
      
      token.value = newToken
      user.value = userInfo
      
      // 保存到localStorage
      localStorage.setItem('token', newToken)
      localStorage.setItem('user', JSON.stringify(userInfo))
      
      return { success: true }
    } catch (error) {
      return { 
        success: false, 
        message: error.response?.data?.error || '登录失败' 
      }
    }
  }

  // 登出
  const logout = async () => {
    try {
      await api.post('/auth/logout')
    } catch (error) {
      console.error('登出请求失败:', error)
    } finally {
      // 清除本地数据
      token.value = null
      user.value = null
      localStorage.removeItem('token')
      localStorage.removeItem('user')
    }
  }

  // 验证token
  const verifyToken = async () => {
    if (!token.value) return false
    
    try {
      const response = await api.get('/auth/verify')
      user.value = response.data.user
      return true
    } catch (error) {
      // token无效，清除本地数据
      logout()
      return false
    }
  }

  // 更新用户信息
  const updateProfile = async (profileData) => {
    try {
      await api.put('/users/profile', profileData)
      // 更新本地用户信息
      user.value = { ...user.value, ...profileData }
      localStorage.setItem('user', JSON.stringify(user.value))
      return { success: true }
    } catch (error) {
      return { 
        success: false, 
        message: error.response?.data?.error || '更新失败' 
      }
    }
  }

  // 修改密码
  const changePassword = async (passwordData) => {
    try {
      await api.put('/auth/change-password', passwordData)
      return { success: true }
    } catch (error) {
      return { 
        success: false, 
        message: error.response?.data?.error || '修改密码失败' 
      }
    }
  }

  // 初始化用户信息（从localStorage恢复）
  const initUser = () => {
    const savedUser = localStorage.getItem('user')
    if (savedUser && token.value) {
      try {
        user.value = JSON.parse(savedUser)
      } catch (error) {
        console.error('解析用户信息失败:', error)
        logout()
      }
    }
  }

  return {
    // 状态
    user,
    token,
    
    // 计算属性
    isLoggedIn,
    isTeacher,
    isAdmin,
    
    // 方法
    login,
    logout,
    verifyToken,
    updateProfile,
    changePassword,
    initUser
  }
})