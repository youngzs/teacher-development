import { createRouter, createWebHistory } from 'vue-router'
import { useUserStore } from '@/stores/user'

const routes = [
  {
    path: '/',
    redirect: '/login'
  },
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/Login.vue'),
    meta: { requiresAuth: false }
  },
  {
    path: '/teacher',
    name: 'Teacher',
    component: () => import('@/layouts/TeacherLayout.vue'),
    meta: { requiresAuth: true, role: 'teacher' },
    children: [
      {
        path: '',
        name: 'TeacherDashboard',
        component: () => import('@/views/teacher/Dashboard.vue')
      },
      {
        path: 'activities',
        name: 'TeacherActivities',
        component: () => import('@/views/teacher/Activities.vue')
      },
      {
        path: 'registrations',
        name: 'TeacherRegistrations',
        component: () => import('@/views/teacher/Registrations.vue')
      },
      {
        path: 'achievements',
        name: 'TeacherAchievements',
        component: () => import('@/views/teacher/Achievements.vue')
      },
      {
        path: 'credits',
        name: 'TeacherCredits',
        component: () => import('@/views/teacher/Credits.vue')
      },
      {
        path: 'profile',
        name: 'TeacherProfile',
        component: () => import('@/views/teacher/Profile.vue')
      }
    ]
  },
  {
    path: '/admin',
    name: 'Admin',
    component: () => import('@/layouts/AdminLayout.vue'),
    meta: { requiresAuth: true, role: 'admin' },
    children: [
      {
        path: '',
        name: 'AdminDashboard',
        component: () => import('@/views/admin/Dashboard.vue')
      },
      {
        path: 'activities',
        name: 'AdminActivities',
        component: () => import('@/views/admin/Activities.vue')
      },
      {
        path: 'activities/create',
        name: 'AdminActivityCreate',
        component: () => import('@/views/admin/ActivityForm.vue')
      },
      {
        path: 'activities/:id/edit',
        name: 'AdminActivityEdit',
        component: () => import('@/views/admin/ActivityForm.vue')
      },
      {
        path: 'activities/:id',
        name: 'AdminActivityDetail',
        component: () => import('@/views/admin/ActivityDetail.vue')
      },
      {
        path: 'users',
        name: 'AdminUsers',
        component: () => import('@/views/admin/Users.vue')
      },
      {
        path: 'registrations',
        name: 'AdminRegistrations',
        component: () => import('@/views/admin/Registrations.vue')
      },
      {
        path: 'statistics',
        name: 'AdminStatistics',
        component: () => import('@/views/admin/Statistics.vue')
      },
      {
        path: 'statistics/activities',
        name: 'AdminStatisticsActivities',
        component: () => import('@/views/admin/StatisticsActivities.vue')
      },
      {
        path: 'statistics/users',
        name: 'AdminStatisticsUsers',
        component: () => import('@/views/admin/StatisticsUsers.vue')
      },
      {
        path: 'files',
        name: 'AdminFiles',
        component: () => import('@/views/admin/Files.vue')
      },
      {
        path: 'settings',
        name: 'AdminSettings',
        component: () => import('@/views/admin/Settings.vue')
      }
    ]
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// 路由守卫
router.beforeEach((to, from, next) => {
  const userStore = useUserStore()
  
  // 检查是否需要认证
  if (to.meta.requiresAuth) {
    if (!userStore.isLoggedIn) {
      next('/login')
      return
    }
    
    // 检查角色权限
    if (to.meta.role && userStore.user.role !== to.meta.role) {
      // 如果角色不匹配，重定向到对应的页面
      if (userStore.user.role === 'teacher') {
        next('/teacher')
      } else if (userStore.user.role === 'admin') {
        next('/admin')
      } else {
        next('/login')
      }
      return
    }
  }
  
  // 如果已登录访问登录页，重定向到对应的主页
  if (to.name === 'Login' && userStore.isLoggedIn) {
    if (userStore.user.role === 'teacher') {
      next('/teacher')
    } else if (userStore.user.role === 'admin') {
      next('/admin')
    } else {
      next()
    }
    return
  }
  
  next()
})

export default router