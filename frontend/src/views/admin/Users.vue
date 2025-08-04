<template>
  <div class="admin-users">
    <!-- 页面头部 -->
    <div class="page-header">
      <div class="header-left">
        <h1>用户管理</h1>
        <p>管理平台上的所有用户，包括教师和管理员账号</p>
      </div>
      <div class="header-actions">
        <el-button type="primary" @click="createUser" :icon="Plus">
          添加用户
        </el-button>
        <el-button @click="exportUsers" :icon="Download">
          导出数据
        </el-button>
      </div>
    </div>

    <!-- 统计卡片 -->
    <div class="stats-row">
      <div class="stat-card">
        <div class="stat-icon total">
          <el-icon size="24"><User /></el-icon>
        </div>
        <div class="stat-content">
          <div class="stat-value">{{ userStats.total || 0 }}</div>
          <div class="stat-label">用户总数</div>
        </div>
      </div>
      
      <div class="stat-card">
        <div class="stat-icon teachers">
          <el-icon size="24"><Avatar /></el-icon>
        </div>
        <div class="stat-content">
          <div class="stat-value">{{ userStats.teachers || 0 }}</div>
          <div class="stat-label">教师用户</div>
        </div>
      </div>
      
      <div class="stat-card">
        <div class="stat-icon admins">
          <el-icon size="24"><UserFilled /></el-icon>
        </div>
        <div class="stat-content">
          <div class="stat-value">{{ userStats.admins || 0 }}</div>
          <div class="stat-label">管理员</div>
        </div>
      </div>
      
      <div class="stat-card">
        <div class="stat-icon active">
          <el-icon size="24"><CircleCheck /></el-icon>
        </div>
        <div class="stat-content">
          <div class="stat-value">{{ userStats.active || 0 }}</div>
          <div class="stat-label">活跃用户</div>
        </div>
      </div>
    </div>

    <!-- 搜索和筛选 -->
    <div class="filter-section">
      <div class="filter-left">
        <el-input
          v-model="searchQuery"
          placeholder="搜索用户姓名、用户名或邮箱..."
          :prefix-icon="Search"
          style="width: 300px"
          @input="handleSearch"
          clearable
        />
        <el-select
          v-model="roleFilter"
          placeholder="用户角色"
          style="width: 120px"
          @change="loadUsers"
        >
          <el-option label="全部" value="" />
          <el-option label="教师" value="teacher" />
          <el-option label="管理员" value="admin" />
        </el-select>
        <el-select
          v-model="departmentFilter"
          placeholder="部门"
          style="width: 150px"
          @change="loadUsers"
        >
          <el-option label="全部" value="" />
          <el-option 
            v-for="dept in departments" 
            :key="dept" 
            :label="dept" 
            :value="dept" 
          />
        </el-select>
      </div>
      <div class="filter-right">
        <el-button @click="resetFilters" :icon="Refresh">重置</el-button>
      </div>
    </div>

    <!-- 用户列表 -->
    <div class="content-card">
      <el-table
        v-loading="loading"
        :data="users"
        style="width: 100%"
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="50" />
        
        <el-table-column label="用户信息" min-width="200">
          <template #default="{ row }">
            <div class="user-info">
              <el-avatar :size="40" class="user-avatar">
                {{ row.name?.[0] }}
              </el-avatar>
              <div class="user-details">
                <h4>{{ row.name }}</h4>
                <div class="user-meta">
                  <span class="username">@{{ row.username }}</span>
                  <el-tag :type="getRoleType(row.role)" size="small">
                    {{ getRoleText(row.role) }}
                  </el-tag>
                </div>
              </div>
            </div>
          </template>
        </el-table-column>
        
        <el-table-column prop="email" label="邮箱" width="200">
          <template #default="{ row }">
            {{ row.email || '-' }}
          </template>
        </el-table-column>
        
        <el-table-column prop="department" label="部门" width="150">
          <template #default="{ row }">
            {{ row.department || '-' }}
          </template>
        </el-table-column>
        
        <el-table-column prop="title" label="职称" width="120">
          <template #default="{ row }">
            {{ row.title || '-' }}
          </template>
        </el-table-column>
        
        <el-table-column label="活动参与" width="120">
          <template #default="{ row }">
            <div class="activity-stats">
              <div class="activity-count">{{ row.activity_count || 0 }}次</div>
              <div class="credits-count">{{ row.total_credits || 0 }}学分</div>
            </div>
          </template>
        </el-table-column>
        
        <el-table-column prop="created_at" label="注册时间" width="180">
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
                @click="viewUser(row)"
                :icon="View"
              >
                查看
              </el-button>
              <el-button
                type="text"
                size="small"
                @click="editUser(row)"
                :icon="Edit"
              >
                编辑
              </el-button>
              <el-dropdown @command="(command) => handleAction(command, row)">
                <el-button type="text" size="small" :icon="More" />
                <template #dropdown>
                  <el-dropdown-menu>
                    <el-dropdown-item command="resetPassword" :icon="Lock">
                      重置密码
                    </el-dropdown-item>
                    <el-dropdown-item 
                      command="delete" 
                      :icon="Delete"
                      :disabled="row.id === userStore.user.id"
                      divided
                    >
                      删除用户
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
          @size-change="loadUsers"
          @current-change="loadUsers"
        />
      </div>
    </div>

    <!-- 批量操作栏 -->
    <transition name="batch-bar">
      <div v-if="selectedUsers.length > 0" class="batch-actions">
        <div class="batch-info">
          已选择 {{ selectedUsers.length }} 个用户
        </div>
        <div class="batch-buttons">
          <el-button @click="batchResetPassword">批量重置密码</el-button>
          <el-button type="danger" @click="batchDelete">批量删除</el-button>
        </div>
      </div>
    </transition>

    <!-- 用户详情对话框 -->
    <el-dialog
      v-model="detailDialogVisible"
      :title="currentUser?.name + ' - 用户详情'"
      width="600px"
      class="user-detail-dialog"
    >
      <div v-if="currentUser" class="user-detail">
        <div class="detail-section">
          <h4>基本信息</h4>
          <div class="detail-grid">
            <div class="detail-item">
              <label>用户名：</label>
              <span>{{ currentUser.username }}</span>
            </div>
            <div class="detail-item">
              <label>姓名：</label>
              <span>{{ currentUser.name }}</span>
            </div>
            <div class="detail-item">
              <label>角色：</label>
              <el-tag :type="getRoleType(currentUser.role)">
                {{ getRoleText(currentUser.role) }}
              </el-tag>
            </div>
            <div class="detail-item">
              <label>邮箱：</label>
              <span>{{ currentUser.email || '未设置' }}</span>
            </div>
            <div class="detail-item">
              <label>部门：</label>
              <span>{{ currentUser.department || '未设置' }}</span>
            </div>
            <div class="detail-item">
              <label>职称：</label>
              <span>{{ currentUser.title || '未设置' }}</span>
            </div>
          </div>
        </div>
        
        <div class="detail-section">
          <h4>活动统计</h4>
          <div class="activity-summary">
            <div class="summary-item">
              <div class="summary-number">{{ currentUser.activity_count || 0 }}</div>
              <div class="summary-text">参与活动</div>
            </div>
            <div class="summary-item">
              <div class="summary-number">{{ currentUser.total_credits || 0 }}</div>
              <div class="summary-text">获得学分</div>
            </div>
            <div class="summary-item">
              <div class="summary-number">{{ formatDate(currentUser.created_at) }}</div>
              <div class="summary-text">注册时间</div>
            </div>
          </div>
        </div>
      </div>
      
      <template #footer>
        <el-button @click="detailDialogVisible = false">关闭</el-button>
        <el-button type="primary" @click="editUser(currentUser)">
          编辑用户
        </el-button>
      </template>
    </el-dialog>

    <!-- 创建/编辑用户对话框 -->
    <el-dialog
      v-model="userFormDialogVisible"
      :title="isEditMode ? '编辑用户' : '添加用户'"
      width="500px"
      @close="resetUserForm"
    >
      <el-form ref="userFormRef" :model="userForm" :rules="userFormRules" label-width="80px">
        <el-form-item label="用户名" prop="username">
          <el-input 
            v-model="userForm.username" 
            :disabled="isEditMode"
            placeholder="请输入用户名"
          />
        </el-form-item>
        
        <el-form-item v-if="!isEditMode" label="密码" prop="password">
          <el-input 
            v-model="userForm.password" 
            type="password" 
            show-password
            placeholder="请输入密码"
          />
        </el-form-item>
        
        <el-form-item label="姓名" prop="name">
          <el-input 
            v-model="userForm.name" 
            placeholder="请输入真实姓名"
          />
        </el-form-item>
        
        <el-form-item label="角色" prop="role">
          <el-radio-group v-model="userForm.role">
            <el-radio label="teacher">教师</el-radio>
            <el-radio label="admin">管理员</el-radio>
          </el-radio-group>
        </el-form-item>
        
        <el-form-item label="邮箱" prop="email">
          <el-input 
            v-model="userForm.email" 
            type="email"
            placeholder="请输入邮箱地址"
          />
        </el-form-item>
        
        <el-form-item label="部门" prop="department">
          <el-input 
            v-model="userForm.department" 
            placeholder="请输入部门名称"
          />
        </el-form-item>
        
        <el-form-item label="职称" prop="title">
          <el-input 
            v-model="userForm.title" 
            placeholder="请输入职称"
          />
        </el-form-item>
      </el-form>
      
      <template #footer>
        <el-button @click="userFormDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="userFormLoading" @click="handleUserSubmit">
          {{ isEditMode ? '更新' : '创建' }}
        </el-button>
      </template>
    </el-dialog>

    <!-- 重置密码对话框 -->
    <el-dialog
      v-model="passwordDialogVisible"
      title="重置密码"
      width="400px"
    >
      <el-form ref="passwordFormRef" :model="passwordForm" :rules="passwordRules">
        <el-form-item label="新密码" prop="newPassword">
          <el-input
            v-model="passwordForm.newPassword"
            type="password"
            show-password
            placeholder="请输入新密码"
          />
        </el-form-item>
        <el-form-item label="确认密码" prop="confirmPassword">
          <el-input
            v-model="passwordForm.confirmPassword"
            type="password"
            show-password
            placeholder="请再次输入新密码"
          />
        </el-form-item>
      </el-form>
      
      <template #footer>
        <el-button @click="passwordDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="passwordLoading" @click="handlePasswordReset">
          重置密码
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useUserStore } from '@/stores/user'
import api from '@/utils/api'

const userStore = useUserStore()

// 数据状态
const loading = ref(false)
const users = ref([])
const selectedUsers = ref([])
const currentUser = ref(null)
const detailDialogVisible = ref(false)
const userFormDialogVisible = ref(false)
const passwordDialogVisible = ref(false)
const isEditMode = ref(false)

// 搜索和筛选
const searchQuery = ref('')
const roleFilter = ref('')
const departmentFilter = ref('')
const departments = ref(['教务处', '人事处', '财务处', '学生处', '科研处', '图书馆', '信息中心'])

// 分页
const currentPage = ref(1)
const pageSize = ref(20)
const total = ref(0)

// 统计数据
const userStats = ref({
  total: 0,
  teachers: 0,
  admins: 0,
  active: 0
})

// 表单数据
const userFormRef = ref()
const userFormLoading = ref(false)
const userForm = reactive({
  username: '',
  password: '',
  name: '',
  email: '',
  department: '',
  title: '',
  role: 'teacher'
})

const passwordFormRef = ref()
const passwordLoading = ref(false)
const passwordForm = reactive({
  newPassword: '',
  confirmPassword: ''
})
const resetPasswordUserId = ref(null)

// 表单验证规则
const userFormRules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { min: 3, max: 20, message: '用户名长度在3到20个字符', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码长度不少于6位', trigger: 'blur' }
  ],
  name: [
    { required: true, message: '请输入姓名', trigger: 'blur' }
  ],
  email: [
    { type: 'email', message: '请输入正确的邮箱格式', trigger: 'blur' }
  ]
}

const passwordRules = {
  newPassword: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 6, message: '密码长度不少于6位', trigger: 'blur' }
  ],
  confirmPassword: [
    { required: true, message: '请确认新密码', trigger: 'blur' },
    {
      validator: (rule, value, callback) => {
        if (value !== passwordForm.newPassword) {
          callback(new Error('两次输入的密码不一致'))
        } else {
          callback()
        }
      },
      trigger: 'blur'
    }
  ]
}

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

const formatDate = (dateStr) => {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleDateString('zh-CN')
}

// 获取角色类型
const getRoleType = (role) => {
  const map = {
    'teacher': 'success',
    'admin': 'danger'
  }
  return map[role] || 'info'
}

// 获取角色文本
const getRoleText = (role) => {
  const map = {
    'teacher': '教师',
    'admin': '管理员'
  }
  return map[role] || '未知'
}

// 加载用户列表
const loadUsers = async () => {
  loading.value = true
  try {
    const params = {
      page: currentPage.value,
      limit: pageSize.value,
      search: searchQuery.value,
      role: roleFilter.value,
      department: departmentFilter.value
    }
    
    // 移除空值参数
    Object.keys(params).forEach(key => {
      if (params[key] === '' || params[key] === null || params[key] === undefined) {
        delete params[key]
      }
    })
    
    const response = await api.get('/users', { params })
    users.value = response.data.users || []
    total.value = response.data.total || 0
    
    // 更新统计数据
    updateStats()
    
  } catch (error) {
    console.error('加载用户列表失败:', error)
    ElMessage.error('加载用户列表失败')
  } finally {
    loading.value = false
  }
}

// 更新统计数据
const updateStats = () => {
  const stats = {
    total: users.value.length,
    teachers: 0,
    admins: 0,
    active: 0
  }
  
  users.value.forEach(user => {
    if (user.role === 'teacher') stats.teachers++
    else if (user.role === 'admin') stats.admins++
    
    // 简单的活跃度判断：有参与活动的用户
    if (user.activity_count > 0) stats.active++
  })
  
  userStats.value = stats
}

// 搜索处理
const handleSearch = () => {
  currentPage.value = 1
  loadUsers()
}

// 重置筛选
const resetFilters = () => {
  searchQuery.value = ''
  roleFilter.value = ''
  departmentFilter.value = ''
  currentPage.value = 1
  loadUsers()
}

// 选择变化处理
const handleSelectionChange = (selection) => {
  selectedUsers.value = selection
}

// 查看用户详情
const viewUser = (user) => {
  currentUser.value = user
  detailDialogVisible.value = true
}

// 创建用户
const createUser = () => {
  isEditMode.value = false
  resetUserForm()
  userFormDialogVisible.value = true
}

// 编辑用户
const editUser = (user) => {
  isEditMode.value = true
  Object.assign(userForm, {
    id: user.id,
    username: user.username,
    name: user.name,
    email: user.email || '',
    department: user.department || '',
    title: user.title || '',
    role: user.role
  })
  userFormDialogVisible.value = true
}

// 处理单个操作
const handleAction = async (command, user) => {
  switch (command) {
    case 'resetPassword':
      await resetPassword(user)
      break
    case 'delete':
      await deleteUser(user)
      break
  }
}

// 重置用户密码
const resetPassword = (user) => {
  resetPasswordUserId.value = user.id
  passwordForm.newPassword = ''
  passwordForm.confirmPassword = ''
  passwordDialogVisible.value = true
}

// 删除用户
const deleteUser = async (user) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除用户"${user.name}"吗？此操作不可恢复。`,
      '删除确认',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    await api.delete(`/users/${user.id}`)
    ElMessage.success('用户删除成功')
    loadUsers()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('删除用户失败')
    }
  }
}

// 处理用户表单提交
const handleUserSubmit = async () => {
  if (!userFormRef.value) return
  
  await userFormRef.value.validate(async (valid) => {
    if (!valid) return
    
    userFormLoading.value = true
    
    try {
      if (isEditMode.value) {
        // 编辑用户
        await api.put(`/users/${userForm.id}`, {
          name: userForm.name,
          email: userForm.email,
          department: userForm.department,
          title: userForm.title,
          role: userForm.role
        })
        ElMessage.success('用户信息更新成功')
      } else {
        // 创建用户
        await api.post('/users', userForm)
        ElMessage.success('用户创建成功')
      }
      
      userFormDialogVisible.value = false
      loadUsers()
    } catch (error) {
      ElMessage.error(isEditMode.value ? '更新用户失败' : '创建用户失败')
    } finally {
      userFormLoading.value = false
    }
  })
}

// 处理密码重置
const handlePasswordReset = async () => {
  if (!passwordFormRef.value) return
  
  await passwordFormRef.value.validate(async (valid) => {
    if (!valid) return
    
    passwordLoading.value = true
    
    try {
      await api.put(`/users/${resetPasswordUserId.value}/password`, {
        newPassword: passwordForm.newPassword
      })
      
      ElMessage.success('密码重置成功')
      passwordDialogVisible.value = false
    } catch (error) {
      ElMessage.error('密码重置失败')
    } finally {
      passwordLoading.value = false
    }
  })
}

// 重置用户表单
const resetUserForm = () => {
  Object.assign(userForm, {
    id: null,
    username: '',
    password: '',
    name: '',
    email: '',
    department: '',
    title: '',
    role: 'teacher'
  })
  userFormRef.value?.clearValidate()
}

// 批量重置密码
const batchResetPassword = async () => {
  try {
    if (selectedUsers.value.length === 0) {
      ElMessage.warning('请先选择要重置密码的用户')
      return
    }

    const { value: newPassword } = await ElMessageBox.prompt(
      `确定要为选中的 ${selectedUsers.value.length} 个用户重置密码吗？\n请输入新密码（留空将使用默认密码 123456）`,
      '批量重置密码',
      {
        confirmButtonText: '确定重置',
        cancelButtonText: '取消',
        inputPlaceholder: '输入新密码或留空使用默认密码',
        inputPattern: /^.{0,20}$/,
        inputErrorMessage: '密码长度不超过20位',
        inputValue: ''
      }
    )

    const password = newPassword || '123456'
    let successCount = 0
    let failedUsers = []

    // 逐个重置密码
    for (const user of selectedUsers.value) {
      try {
        await api.put(`/users/${user.id}/password`, {
          password: password
        })
        successCount++
      } catch (error) {
        console.error(`重置用户 ${user.name} 的密码失败:`, error)
        failedUsers.push(user.name)
      }
    }

    // 显示结果
    if (successCount === selectedUsers.value.length) {
      ElMessage.success(`成功重置 ${successCount} 个用户的密码`)
    } else if (successCount > 0) {
      ElMessage.warning(`成功重置 ${successCount} 个用户的密码，${failedUsers.length} 个失败`)
      if (failedUsers.length > 0) {
        console.log('重置失败的用户:', failedUsers)
      }
    } else {
      ElMessage.error('批量重置密码失败')
    }

    // 清空选择
    selectedUsers.value = []
    
  } catch (error) {
    if (error !== 'cancel') {
      console.error('批量重置密码失败:', error)
      ElMessage.error('批量重置密码失败')
    }
  }
}

// 批量删除
const batchDelete = async () => {
  try {
    await ElMessageBox.confirm(
      `确定要删除选中的 ${selectedUsers.value.length} 个用户吗？此操作不可恢复。`,
      '批量删除确认',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    const ids = selectedUsers.value.map(user => user.id)
    await api.delete('/users/batch', { data: { ids } })
    
    ElMessage.success(`成功删除 ${ids.length} 个用户`)
    selectedUsers.value = []
    loadUsers()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('批量删除失败')
    }
  }
}

// 导出数据
const exportUsers = async () => {
  try {
    // 获取所有用户数据进行导出
    const response = await api.get('/users', {
      params: {
        page: 1,
        limit: 1000, // 获取足够多的数据
        ...filterForm
      }
    })
    
    const allUsers = response.data.users || []
    
    // 构建导出数据
    const exportData = []
    
    // 添加标题行
    exportData.push(['用户数据导出报告'])
    exportData.push(['导出时间：' + new Date().toLocaleString('zh-CN')])
    exportData.push(['总用户数：' + allUsers.length])
    exportData.push([])
    
    // 添加表头
    exportData.push([
      '用户名',
      '姓名', 
      '邮箱',
      '部门',
      '职称',
      '角色',
      '注册时间',
      '最后登录'
    ])
    
    // 添加用户数据
    allUsers.forEach(user => {
      const roleMap = {
        teacher: '教师',
        admin: '管理员'
      }
      
      exportData.push([
        user.username,
        user.name,
        user.email || '',
        user.department || '',
        user.title || '',
        roleMap[user.role] || user.role,
        new Date(user.created_at).toLocaleDateString('zh-CN'),
        user.last_login ? new Date(user.last_login).toLocaleDateString('zh-CN') : '从未登录'
      ])
    })
    
    // 添加统计信息
    exportData.push([])
    exportData.push(['统计信息'])
    const teacherCount = allUsers.filter(u => u.role === 'teacher').length
    const adminCount = allUsers.filter(u => u.role === 'admin').length
    exportData.push(['教师用户数', teacherCount])
    exportData.push(['管理员用户数', adminCount])
    
    // 转换为CSV格式
    const csvContent = exportData.map(row => 
      row.map(cell => `"${cell}"`).join(',')
    ).join('\n')
    
    // 创建下载链接
    const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', `用户数据_${new Date().toISOString().slice(0, 10)}.csv`)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    
    ElMessage.success('用户数据导出成功')
  } catch (error) {
    console.error('导出失败:', error)
    ElMessage.error('用户数据导出失败')
  }
}

onMounted(() => {
  loadUsers()
})
</script>

<style scoped>
.admin-users {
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

.stat-icon.teachers {
  background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%);
}

.stat-icon.admins {
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
}

.stat-icon.active {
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

.user-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.user-avatar {
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
  color: white;
  font-weight: 600;
  flex-shrink: 0;
}

.user-details h4 {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 4px;
}

.user-meta {
  display: flex;
  align-items: center;
  gap: 8px;
}

.username {
  font-size: 12px;
  color: #909399;
}

.activity-stats {
  text-align: center;
}

.activity-count {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
}

.credits-count {
  font-size: 12px;
  color: #909399;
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

.user-detail {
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

.activity-summary {
  display: flex;
  gap: 40px;
  padding: 16px;
  background: #f8f9fa;
  border-radius: 8px;
}

.summary-item {
  text-align: center;
}

.summary-number {
  font-size: 24px;
  font-weight: 700;
  color: #409EFF;
  line-height: 1;
  margin-bottom: 4px;
}

.summary-text {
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

  .activity-summary {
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