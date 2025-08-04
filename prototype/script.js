// 全局变量
let currentUser = null;
let currentPage = 'dashboard';

// 页面加载完成后初始化（仅在登录页面运行）
document.addEventListener('DOMContentLoaded', function() {
    // 检查当前页面是否为登录页面
    if (window.location.pathname.includes('index.html') || window.location.pathname.endsWith('/')) {
        // 检查URL参数是否有注册活动
        const urlParams = new URLSearchParams(window.location.search);
        const registerId = urlParams.get('register');
        if (registerId) {
            localStorage.setItem('pendingRegistration', registerId);
        }

        // 检查是否已登录
        const savedUser = localStorage.getItem('currentUser');
        if (savedUser) {
            currentUser = JSON.parse(savedUser);
            if (currentUser.role === 'teacher') {
                window.location.href = 'teacher.html';
            } else if (currentUser.role === 'admin') {
                window.location.href = 'admin.html';
            }
        }
    }
});

// 登录处理
function handleLogin() {
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    const role = document.querySelector('input[name="role"]:checked').value;

    if (!username || !password) {
        showAlert('请输入用户名和密码', 'warning');
        return;
    }

    const user = dataStore.getUser(username);
    if (!user || user.password !== password || user.role !== role) {
        showAlert('用户名、密码或角色选择错误', 'danger');
        return;
    }

    currentUser = user;
    localStorage.setItem('currentUser', JSON.stringify(user));

    showAlert('登录成功', 'success');
    
    setTimeout(() => {
        if (role === 'teacher') {
            window.location.href = 'teacher.html';
        } else if (role === 'admin') {
            window.location.href = 'admin.html';
        }
    }, 1000);
}

// 演示账号填充
function fillDemo(type) {
    if (type === 'teacher') {
        document.getElementById('username').value = 'teacher';
        document.getElementById('password').value = '123456';
        document.querySelector('input[name="role"][value="teacher"]').checked = true;
    } else if (type === 'admin') {
        document.getElementById('username').value = 'admin';
        document.getElementById('password').value = '123456';
        document.querySelector('input[name="role"][value="admin"]').checked = true;
    }
}

// 退出登录
function logout() {
    localStorage.removeItem('currentUser');
    currentUser = null;
    window.location.href = 'index.html';
}

// 显示提示消息
function showAlert(message, type = 'info') {
    // 创建提示框
    const alert = document.createElement('div');
    alert.className = `alert alert-${type}`;
    alert.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 20px;
        border-radius: 8px;
        color: white;
        font-weight: 500;
        z-index: 9999;
        animation: slideInRight 0.3s ease;
    `;

    // 设置背景颜色
    const colors = {
        success: '#27ae60',
        danger: '#e74c3c',
        warning: '#f39c12',
        info: '#3498db'
    };
    alert.style.background = colors[type] || colors.info;

    alert.textContent = message;
    document.body.appendChild(alert);

    // 3秒后自动移除
    setTimeout(() => {
        alert.style.animation = 'slideOutRight 0.3s ease';
        setTimeout(() => {
            document.body.removeChild(alert);
        }, 300);
    }, 3000);
}

// 格式化日期
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// 格式化时长
function formatDuration(minutes) {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
        return `${hours}小时${mins > 0 ? mins + '分钟' : ''}`;
    }
    return `${mins}分钟`;
}

// 计算活动时长
function calculateDuration(startTime, endTime) {
    const start = new Date(startTime);
    const end = new Date(endTime);
    return Math.round((end - start) / (1000 * 60)); // 返回分钟数
}

// 获取活动状态
function getActivityStatus(activity) {
    const now = new Date();
    const start = new Date(activity.startTime);
    const deadline = new Date(activity.registrationDeadline);
    
    if (now > start) {
        return { text: '已结束', class: 'badge-danger' };
    } else if (now > deadline) {
        return { text: '报名截止', class: 'badge-warning' };
    } else if (activity.currentParticipants >= activity.maxParticipants) {
        return { text: '名额已满', class: 'badge-warning' };
    } else {
        return { text: '报名中', class: 'badge-success' };
    }
}

// 模态框管理
function showModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'block';
        document.body.style.overflow = 'hidden';
    }
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'none';
        document.body.style.overflow = 'auto';
    }
}

// 点击模态框外部关闭
document.addEventListener('click', function(e) {
    if (e.target.classList.contains('modal')) {
        e.target.style.display = 'none';
        document.body.style.overflow = 'auto';
    }
});

// 生成二维码
function generateQRCode(text, containerId) {
    const container = document.getElementById(containerId);
    if (container) {
        // 使用在线二维码API生成真实的二维码
        const encodedText = encodeURIComponent(text);
        const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodedText}`;
        
        container.innerHTML = `
            <div style="text-align: center;">
                <img src="${qrCodeUrl}" 
                     alt="二维码" 
                     style="width: 200px; height: 200px; border: 3px solid #e1e8ed; border-radius: 10px; background: white;"
                     onerror="this.parentElement.innerHTML='<div style=&quot;width: 200px; height: 200px; border: 3px solid #e1e8ed; border-radius: 10px; display: flex; align-items: center; justify-content: center; background: #f8f9fa; margin: 0 auto;&quot;><div style=&quot;text-align: center;&quot;><i class=&quot;fas fa-qrcode&quot; style=&quot;font-size: 48px; color: #667eea; margin-bottom: 10px;&quot;></i><br>二维码生成中...<br><small>请确保网络连接正常</small></div></div>'">
            </div>
        `;
    }
}

// 文件上传处理
function handleFileUpload(input, callback) {
    const file = input.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            callback({
                name: file.name,
                size: file.size,
                type: file.type,
                data: e.target.result
            });
        };
        reader.readAsDataURL(file);
    }
}

// 导出数据为CSV
function exportToCSV(data, filename) {
    if (!data || data.length === 0) {
        showAlert('没有数据可导出', 'warning');
        return;
    }

    const headers = Object.keys(data[0]);
    const csvContent = [
        headers.join(','),
        ...data.map(row => headers.map(header => {
            const value = row[header] || '';
            // 处理包含逗号的值
            return typeof value === 'string' && value.includes(',') 
                ? `"${value}"` 
                : value;
        }).join(','))
    ].join('\n');

    const blob = new Blob(['\ufeff' + csvContent], { 
        type: 'text/csv;charset=utf-8;' 
    });
    
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    showAlert('导出成功', 'success');
}

// 页面切换管理（仅在登录页面运行）
function showPage(pageId) {
    // 检查当前页面是否为登录页面
    if (window.location.pathname.includes('index.html') || window.location.pathname.endsWith('/')) {
        // 隐藏所有页面内容
        const pages = document.querySelectorAll('.page-content');
        pages.forEach(page => page.classList.remove('active'));
        
        // 显示目标页面
        const targetPage = document.getElementById(pageId);
        if (targetPage) {
            targetPage.classList.add('active');
            currentPage = pageId;
        }
        
        // 更新导航状态
        const navLinks = document.querySelectorAll('.nav-link');
        navLinks.forEach(link => link.classList.remove('active'));
        
        const activeLink = document.querySelector(`[onclick*="${pageId}"]`);
        if (activeLink) {
            activeLink.classList.add('active');
        }
    }
}

// 搜索过滤功能
function filterTable(tableId, searchValue) {
    const table = document.getElementById(tableId);
    if (!table) return;
    
    const rows = table.querySelectorAll('tbody tr');
    const searchTerm = searchValue.toLowerCase();
    
    rows.forEach(row => {
        const text = row.textContent.toLowerCase();
        row.style.display = text.includes(searchTerm) ? '' : 'none';
    });
}

// 添加CSS动画
const style = document.createElement('style');
style.textContent = `
    @keyframes slideInRight {
        from {
            opacity: 0;
            transform: translateX(100%);
        }
        to {
            opacity: 1;
            transform: translateX(0);
        }
    }
    
    @keyframes slideOutRight {
        from {
            opacity: 1;
            transform: translateX(0);
        }
        to {
            opacity: 0;
            transform: translateX(100%);
        }
    }
    
    .alert {
        animation: slideInRight 0.3s ease;
    }
`;
document.head.appendChild(style);