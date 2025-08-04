// 管理员端JavaScript

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', function() {
    // 检查登录状态
    const savedUser = localStorage.getItem('currentUser');
    if (!savedUser) {
        window.location.href = 'index.html';
        return;
    }

    currentUser = JSON.parse(savedUser);
    if (currentUser.role !== 'admin') {
        window.location.href = 'index.html';
        return;
    }

    // 初始化页面
    initAdminPage();
    loadDashboard();
    initVideoPlayer(); // 初始化视频播放器
});

// 初始化管理员页面
function initAdminPage() {
    // 更新用户信息显示
    document.getElementById('userAvatar').textContent = currentUser.avatar || currentUser.name.charAt(0);
    document.getElementById('userName').textContent = currentUser.name;
    document.getElementById('userDepartment').textContent = currentUser.department;
}

// 加载仪表盘数据
function loadDashboard() {
    const activities = dataStore.getActivities();
    const registrations = dataStore.getRegistrations();
    const data = dataStore.getData();
    
    // 计算统计数据
    const totalTeachers = Object.keys(data.users).filter(key => data.users[key].role === 'teacher').length;
    const totalCreditsIssued = registrations
        .filter(r => r.attended)
        .reduce((sum, r) => {
            const activity = activities.find(a => a.id === r.activityId);
            return sum + (activity ? activity.credits : 0);
        }, 0);

    // 更新统计卡片
    document.getElementById('totalActivities').textContent = activities.length;
    document.getElementById('totalTeachers').textContent = totalTeachers;
    document.getElementById('totalRegistrations').textContent = registrations.length;
    document.getElementById('totalCreditsIssued').textContent = totalCreditsIssued;

    // 加载最新活动
    loadRecentActivities();
}

// 加载最新活动
function loadRecentActivities() {
    const activities = dataStore.getActivities();
    const recentActivities = activities
        .sort((a, b) => new Date(b.startTime) - new Date(a.startTime))
        .slice(0, 5);

    const container = document.getElementById('recentActivities');
    if (recentActivities.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: #666; padding: 20px;">暂无活动</p>';
        return;
    }

    container.innerHTML = recentActivities.map(activity => {
        const status = getActivityStatus(activity);
        return `
            <div class="recent-activity" style="padding: 15px; border-bottom: 1px solid #e1e8ed; display: flex; justify-content: space-between; align-items: center;">
                <div>
                    <h4 style="margin: 0 0 5px 0; color: #333;">${activity.title}</h4>
                    <p style="margin: 0; color: #666; font-size: 14px;">
                        <i class="fas fa-clock"></i> ${formatDate(activity.startTime)}
                        <i class="fas fa-users" style="margin-left: 15px;"></i> ${activity.currentParticipants}/${activity.maxParticipants}人
                    </p>
                </div>
                <div style="display: flex; align-items: center; gap: 10px;">
                    <span class="badge ${status.class}">${status.text}</span>
                    <button class="btn btn-outline" onclick="editActivity(${activity.id})">
                        <i class="fas fa-edit"></i>
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

// 页面切换时更新标题和加载数据
function showPage(pageId) {
    // 防止重复调用和递归
    if (window.currentPage === pageId || window.isPageChanging) {
        return;
    }
    
    window.isPageChanging = true;

    // 隐藏所有页面内容
    const pages = document.querySelectorAll('.page-content');
    pages.forEach(page => page.classList.remove('active'));
    
    // 显示目标页面
    const targetPage = document.getElementById(pageId);
    if (targetPage) {
        targetPage.classList.add('active');
        window.currentPage = pageId;
    }
    
    // 更新导航状态
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => link.classList.remove('active'));
    
    const activeLink = document.querySelector(`[onclick*="${pageId}"]`);
    if (activeLink) {
        activeLink.classList.add('active');
    }

    // 更新页面标题
    const titles = {
        'dashboard': '数据概览',
        'activity-management': '活动管理',
        'registration-management': '报名管理',
        'scoring-management': '评分管理',
        'teacher-management': '教师管理',
        'resource-management': '资源管理',
        'statistics': '统计报表'
    };
    
    document.getElementById('pageTitle').textContent = titles[pageId] || '数据概览';

    // 根据页面加载相应数据
    switch(pageId) {
        case 'dashboard':
            loadDashboard();
            break;
        case 'activity-management':
            loadActivityManagement();
            break;
        case 'registration-management':
            loadRegistrationManagement();
            break;
        case 'scoring-management':
            loadScoringManagement();
            break;
        case 'teacher-management':
            loadTeacherManagement();
            break;
        case 'resource-management':
            loadResourceManagement();
            break;
        case 'statistics':
            loadStatistics();
            break;
    }
    
    // 重置标志位
    setTimeout(() => {
        window.isPageChanging = false;
    }, 100);
}

// 加载活动管理
function loadActivityManagement() {
    const activities = dataStore.getActivities();
    
    const tbody = document.getElementById('activitiesManagementTableBody');
    tbody.innerHTML = activities.map(activity => {
        const status = getActivityStatus(activity);
        
        return `
            <tr>
                <td>
                    <div>
                        <strong>${activity.title}</strong>
                        <br>
                        <small style="color: #666;">${activity.description.substring(0, 50)}...</small>
                    </div>
                </td>
                <td>
                    <div>${formatDate(activity.startTime)}</div>
                    <small style="color: #666;">${activity.location}</small>
                </td>
                <td>${activity.instructor}</td>
                <td>
                    <div>${activity.currentParticipants}/${activity.maxParticipants}</div>
                    <div style="width: 100px; height: 6px; background: #e1e8ed; border-radius: 3px; margin-top: 3px;">
                        <div style="width: ${(activity.currentParticipants / activity.maxParticipants) * 100}%; height: 100%; background: #27ae60; border-radius: 3px;"></div>
                    </div>
                </td>
                <td><span class="badge ${status.class}">${status.text}</span></td>
                <td>
                    <button class="btn btn-outline" onclick="editActivity(${activity.id})" title="编辑">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-primary" onclick="showQRCode(${activity.id})" title="二维码" style="margin-left: 5px;">
                        <i class="fas fa-qrcode"></i>
                    </button>
                    <button class="btn btn-danger" onclick="deleteActivity(${activity.id})" title="删除" style="margin-left: 5px;">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

// 添加活动
function addActivity() {
    const title = document.getElementById('activityTitle').value.trim();
    const instructor = document.getElementById('activityInstructor').value.trim();
    const startTime = document.getElementById('activityStartTime').value;
    const endTime = document.getElementById('activityEndTime').value;
    const location = document.getElementById('activityLocation').value.trim();
    const maxParticipants = parseInt(document.getElementById('activityMaxParticipants').value);
    const credits = parseFloat(document.getElementById('activityCredits').value);
    const deadline = document.getElementById('activityDeadline').value;
    const description = document.getElementById('activityDescription').value.trim();

    // 验证必填字段
    if (!title || !instructor || !startTime || !endTime || !location || !maxParticipants || !credits || !deadline || !description) {
        showAlert('请填写所有必填字段', 'warning');
        return;
    }

    // 验证时间逻辑
    if (new Date(startTime) >= new Date(endTime)) {
        showAlert('结束时间必须晚于开始时间', 'warning');
        return;
    }

    if (new Date(deadline) >= new Date(startTime)) {
        showAlert('报名截止时间必须早于活动开始时间', 'warning');
        return;
    }

    const activity = {
        title: title,
        description: description,
        startTime: startTime,
        endTime: endTime,
        location: location,
        instructor: instructor,
        maxParticipants: maxParticipants,
        currentParticipants: 0,
        credits: credits,
        status: 'published',
        registrationDeadline: deadline,
        materials: [],
        videos: []
    };

    dataStore.addActivity(activity);
    showAlert('活动创建成功', 'success');
    closeModal('addActivityModal');
    
    // 清空表单
    document.getElementById('addActivityForm').reset();
    
    // 刷新页面数据
    if (currentPage === 'activity-management') {
        loadActivityManagement();
    }
    loadDashboard();
}

// 删除活动
function deleteActivity(activityId) {
    if (confirm('确定要删除这个活动吗？此操作不可恢复！')) {
        dataStore.deleteActivity(activityId);
        showAlert('活动删除成功', 'success');
        
        // 刷新页面数据
        if (currentPage === 'activity-management') {
            loadActivityManagement();
        }
        loadDashboard();
    }
}

// 显示活动报名二维码
function showQRCode(activityId) {
    const activity = dataStore.getActivity(activityId);
    if (!activity) {
        showAlert('找不到活动信息', 'error');
        return;
    }

    // 生成报名链接
    const baseUrl = window.location.origin + window.location.pathname.replace('admin.html', '');
    const registrationUrl = `${baseUrl}teacher.html?register=${activityId}`;
    
    // 使用在线二维码生成API
    const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(registrationUrl)}`;
    
    document.getElementById('qrCodeContent').innerHTML = `
        <img src="${qrCodeUrl}" alt="活动报名二维码" style="max-width: 100%; height: auto;">
    `;
    
    document.getElementById('qrCodeLink').href = registrationUrl;
    document.getElementById('qrCodeLink').textContent = registrationUrl;
    
    // 存储当前活动ID用于下载
    window.currentQRCodeActivity = activityId;
    
    openModal('qrCodeModal');
}

// 生成所有活动的二维码
function generateQRCodes() {
    const activities = dataStore.getActivities();
    const activeActivities = activities.filter(activity => {
        const status = getActivityStatus(activity);
        return status.text === '报名中';
    });

    if (activeActivities.length === 0) {
        showAlert('当前没有可报名的活动', 'info');
        return;
    }

    // 创建包含所有二维码的页面
    const qrCodePage = window.open('', '_blank');
    qrCodePage.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>活动报名二维码</title>
            <style>
                body { font-family: Arial, sans-serif; padding: 20px; }
                .qr-item { 
                    display: inline-block; 
                    margin: 20px; 
                    text-align: center; 
                    page-break-inside: avoid;
                    border: 1px solid #ddd;
                    padding: 20px;
                    border-radius: 10px;
                }
                .qr-title { font-weight: bold; margin-bottom: 10px; }
                .qr-info { font-size: 12px; color: #666; margin-top: 10px; }
                @media print {
                    .qr-item { margin: 10px; }
                }
            </style>
        </head>
        <body>
            <h1>教师发展活动报名二维码</h1>
            ${activeActivities.map(activity => `
                <div class="qr-item">
                    <div class="qr-title">${activity.title}</div>
                    <div style="width: 200px; height: 200px; border: 2px solid #ddd; margin: 10px auto; display: flex; align-items: center; justify-content: center; background: #f8f9fa;">
                        <div style="text-align: center;">
                            <i style="font-size: 48px; color: #667eea;">📱</i><br>
                            二维码<br>
                            <small>${dataStore.generateQRCode(activity.id)}</small>
                        </div>
                    </div>
                    <div class="qr-info">
                        时间: ${formatDate(activity.startTime)}<br>
                        地点: ${activity.location}<br>
                        学分: ${activity.credits}
                    </div>
                </div>
            `).join('')}
            <script>
                window.onload = function() {
                    if (confirm('是否立即打印二维码？')) {
                        window.print();
                    }
                };
            </script>
        </body>
        </html>
    `);
}

// 加载报名管理
function loadRegistrationManagement() {
    const activities = dataStore.getActivities();
    const registrations = dataStore.getRegistrations();
    const data = dataStore.getData();

    // 填充活动筛选下拉框
    const activityFilter = document.getElementById('activityFilter');
    activityFilter.innerHTML = '<option value="">所有活动</option>' + 
        activities.map(activity => `<option value="${activity.id}">${activity.title}</option>`).join('');

    // 加载报名数据
    loadRegistrationTable();
}

// 加载报名表格
function loadRegistrationTable(activityId = null) {
    const activities = dataStore.getActivities();
    const registrations = dataStore.getRegistrations();
    const data = dataStore.getData();

    const filteredRegistrations = activityId ? 
        registrations.filter(r => r.activityId === parseInt(activityId)) : 
        registrations;

    const tbody = document.getElementById('registrationsTableBody');
    tbody.innerHTML = filteredRegistrations.map(registration => {
        const activity = activities.find(a => a.id === registration.activityId);
        const teacher = Object.values(data.users).find(u => u.username === registration.teacherId);
        
        if (!activity || !teacher) return '';

        return `
            <tr>
                <td>${activity.title}</td>
                <td>${teacher.name}</td>
                <td>${teacher.department}</td>
                <td>${teacher.title}</td>
                <td>${formatDate(registration.registrationTime)}</td>
                <td>
                    <span class="badge ${registration.attended ? 'badge-success' : 'badge-warning'}">
                        ${registration.attended ? '已参与' : '未参与'}
                    </span>
                </td>
                <td>
                    <button class="btn btn-outline" onclick="toggleAttendance(${registration.id})" title="切换参与状态">
                        <i class="fas fa-check"></i>
                    </button>
                    <button class="btn btn-primary" onclick="viewRegistrationDetails(${registration.id})" title="查看详情" style="margin-left: 5px;">
                        <i class="fas fa-eye"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

// 筛选报名记录
function filterRegistrations() {
    const activityId = document.getElementById('activityFilter').value;
    loadRegistrationTable(activityId);
}

// 切换参与状态
function toggleAttendance(registrationId) {
    const data = dataStore.getData();
    const registration = data.registrations.find(r => r.id === registrationId);
    
    if (registration) {
        registration.attended = !registration.attended;
        dataStore.saveData(data);
        showAlert(`已${registration.attended ? '标记为已参与' : '取消参与标记'}`, 'success');
        loadRegistrationTable();
        loadDashboard(); // 更新统计数据
    }
}

// 导出报名数据
function exportRegistrations() {
    const activityId = document.getElementById('activityFilter').value;
    
    if (!activityId) {
        showAlert('请先选择要导出的活动', 'warning');
        return;
    }

    const exportData = dataStore.exportRegistrations(activityId);
    const filename = `${exportData.activity.title}_报名数据_${new Date().toISOString().slice(0, 10)}.csv`;
    
    exportToCSV(exportData.registrations, filename);
}

// 加载教师管理
function loadTeacherManagement() {
    const data = dataStore.getData();
    const teachers = Object.values(data.users).filter(user => user.role === 'teacher');
    const registrations = dataStore.getRegistrations();
    const achievements = dataStore.getAchievements();

    const tbody = document.getElementById('teachersTableBody');
    tbody.innerHTML = teachers.map(teacher => {
        const teacherRegistrations = registrations.filter(r => r.teacherId === teacher.username);
        const teacherAchievements = achievements.filter(a => a.teacherId === teacher.username);
        const credits = dataStore.getCredits(teacher.username);

        return `
            <tr>
                <td>
                    <div>
                        <strong>${teacher.name}</strong>
                        <br>
                        <small style="color: #666;">${teacher.email}</small>
                    </div>
                </td>
                <td>${teacher.department}</td>
                <td>${teacher.title}</td>
                <td><span class="badge badge-info">${credits.totalCredits}学分</span></td>
                <td>${teacherRegistrations.length}次</td>
                <td>${teacherAchievements.length}项</td>
                <td>
                    <button class="btn btn-outline" onclick="viewTeacherDetails('${teacher.username}')" title="查看详情">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="btn btn-primary" onclick="exportTeacherReport('${teacher.username}')" title="导出报告" style="margin-left: 5px;">
                        <i class="fas fa-download"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

// 加载资源管理
function loadResourceManagement() {
    const activities = dataStore.getActivities();
    
    // 填充活动选择下拉框
    const activitySelect = document.getElementById('resourceActivity');
    activitySelect.innerHTML = '<option value="">选择活动...</option>' + 
        activities.map(activity => `<option value="${activity.id}">${activity.title}</option>`).join('');
    
    // 显示所有活动的资源
    const container = document.getElementById('resourceManagementContent');
    container.innerHTML = activities.map(activity => {
        const materials = activity.materials || [];
        const videos = activity.videos || [];
        
        if (materials.length === 0 && videos.length === 0) {
            return `
                <div class="content-card" style="margin-bottom: 20px;">
                    <div class="card-header">
                        <h3>${activity.title}</h3>
                        <p>暂无资源文件</p>
                    </div>
                </div>
            `;
        }
        
        return `
            <div class="content-card" style="margin-bottom: 20px;">
                <div class="card-header">
                    <h3>${activity.title}</h3>
                    <p>资源文件管理</p>
                </div>
                
                ${materials.length > 0 ? `
                    <div class="resource-section">
                        <h4><i class="fas fa-file-alt"></i> 课程资料</h4>
                        <div class="resource-list">
                            ${materials.map((material, index) => `
                                <div class="resource-item">
                                    <div class="resource-info">
                                        <i class="fas fa-file-pdf"></i>
                                        <span>${material.name}</span>
                                        <small>${formatFileSize(material.size)}</small>
                                    </div>
                                    <div class="resource-actions">
                                        <button class="btn btn-sm btn-outline" onclick="downloadResource(${activity.id}, 'material', ${index})">
                                            <i class="fas fa-download"></i> 下载
                                        </button>
                                        <button class="btn btn-sm btn-danger" onclick="deleteResource(${activity.id}, 'material', ${index})">
                                            <i class="fas fa-trash"></i> 删除
                                        </button>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                ` : ''}
                
                ${videos.length > 0 ? `
                    <div class="resource-section">
                        <h4><i class="fas fa-video"></i> 培训视频</h4>
                        <div class="resource-list">
                            ${videos.map((video, index) => `
                                <div class="resource-item">
                                    <div class="resource-info">
                                        <i class="fas fa-play-circle"></i>
                                        <span>${video.name}</span>
                                        <small>${video.duration || '未知时长'}</small>
                                    </div>
                                    <div class="resource-actions">
                                        <button class="btn btn-sm btn-primary" onclick="playVideo('${video.url}', '${video.name}', '${activity.title}')">
                                            <i class="fas fa-play"></i> 播放
                                        </button>
                                        <button class="btn btn-sm btn-outline" onclick="downloadResource(${activity.id}, 'video', ${index})">
                                            <i class="fas fa-download"></i> 下载
                                        </button>
                                        <button class="btn btn-sm btn-danger" onclick="deleteResource(${activity.id}, 'video', ${index})">
                                            <i class="fas fa-trash"></i> 删除
                                        </button>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                ` : ''}
            </div>
        `;
    }).join('');
}

// 处理资源文件上传
function handleResourceFile(input) {
    handleFileUpload(input, (file) => {
        window.currentResourceFile = file;
        document.getElementById('resourceFileInfo').innerHTML = `
            <div style="display: flex; align-items: center; gap: 10px; padding: 10px; background: #f8f9fa; border-radius: 5px;">
                <i class="fas fa-file" style="color: #667eea;"></i>
                <span>${file.name} (${(file.size / 1024 / 1024).toFixed(1)} MB)</span>
                <button type="button" onclick="clearResourceFile()" style="margin-left: auto; background: none; border: none; color: #e74c3c; cursor: pointer;">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        `;
    });
}

// 清除资源文件
function clearResourceFile() {
    window.currentResourceFile = null;
    document.getElementById('resourceFile').value = '';
    document.getElementById('resourceFileInfo').innerHTML = '';
}

// 上传资源
function uploadResource() {
    const activityId = document.getElementById('resourceActivity').value;
    const type = document.getElementById('resourceType').value;
    const name = document.getElementById('resourceName').value.trim();
    const file = window.currentResourceFile;

    if (!activityId) {
        showAlert('请选择关联活动', 'warning');
        return;
    }

    if (!name) {
        showAlert('请输入资源名称', 'warning');
        return;
    }

    if (!file) {
        showAlert('请选择要上传的文件', 'warning');
        return;
    }

    const resource = {
        name: name,
        url: '#', // 实际项目中这里应该是上传后的文件URL
        type: file.type,
        size: file.size
    };

    // 添加时长信息（如果是视频）
    if (type === 'video') {
        resource.duration = '未知'; // 实际项目中可以通过视频文件获取时长
    }

    // 更新活动数据
    const activity = dataStore.getActivity(parseInt(activityId));
    if (activity) {
        if (type === 'video') {
            activity.videos.push(resource);
        } else {
            activity.materials.push(resource);
        }
        dataStore.updateActivity(activity.id, activity);
    }

    showAlert('资源上传成功', 'success');
    closeModal('uploadResourceModal');
    
    // 清空表单
    document.getElementById('resourceName').value = '';
    clearResourceFile();
    
    loadResourceManagement();
}

// 加载统计数据
function loadStatistics() {
    const activities = dataStore.getActivities();
    const registrations = dataStore.getRegistrations();
    const scores = dataStore.getScores();
    
    // 计算统计指标
    const totalRegistrations = registrations.length;
    const attendedRegistrations = registrations.filter(r => r.attended).length;
    const attendanceRate = totalRegistrations > 0 ? ((attendedRegistrations / totalRegistrations) * 100).toFixed(0) : 0;
    const feedbackCount = registrations.filter(r => r.feedback).length;
    
    // 计算平均评分
    const avgRating = scores.length > 0 ? 
        (scores.reduce((sum, s) => sum + s.score, 0) / scores.length).toFixed(1) : '0.0';

    // 更新统计卡片
    document.getElementById('attendanceRate').textContent = attendanceRate + '%';
    document.getElementById('avgRating').textContent = avgRating;
    document.getElementById('feedbackCount').textContent = feedbackCount;
    document.getElementById('topTeacher').textContent = '5'; // 模拟数据

    // 初始化图表
    initCharts();
}

// 初始化图表
function initCharts() {
    // 活动参与趋势图
    initParticipationChart();
    
    // 学分分布统计图
    initCreditsChart();
    
    // 评分分布图
    initScoreChart();
    
    // 部门参与情况图
    initDepartmentChart();
}

// 活动参与趋势图
function initParticipationChart() {
    const ctx = document.getElementById('participationChart');
    if (!ctx) return;
    
    const activities = dataStore.getActivities();
    const registrations = dataStore.getRegistrations();
    
    const labels = activities.slice(0, 6).map(a => a.title.substring(0, 10) + '...');
    const data = activities.slice(0, 6).map(activity => {
        const activityRegs = registrations.filter(r => r.activityId === activity.id);
        return activityRegs.length;
    });
    
    new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: '报名人数',
                data: data,
                borderColor: '#667eea',
                backgroundColor: 'rgba(102, 126, 234, 0.1)',
                tension: 0.4,
                fill: true
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        stepSize: 1
                    }
                }
            }
        }
    });
}

// 学分分布统计图
function initCreditsChart() {
    const ctx = document.getElementById('creditsChart');
    if (!ctx) return;
    
    const users = dataStore.getData().users;
    const teacherUsers = Object.values(users).filter(u => u.role === 'teacher');
    
    const creditRanges = [
        { min: 0, max: 10, label: '0-10学分' },
        { min: 11, max: 20, label: '11-20学分' },
        { min: 21, max: 30, label: '21-30学分' },
        { min: 31, max: 50, label: '31-50学分' },
        { min: 51, max: 100, label: '50+学分' }
    ];
    
    const data = creditRanges.map(range => {
        return teacherUsers.filter(user => {
            const credits = dataStore.getCredits(user.username);
            return credits.totalCredits >= range.min && credits.totalCredits <= range.max;
        }).length;
    });
    
    const labels = creditRanges.map(r => r.label);
    
    new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: [
                    '#667eea',
                    '#764ba2',
                    '#f093fb',
                    '#f5576c',
                    '#4facfe'
                ]
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom'
                }
            }
        }
    });
}

// 评分分布图
function initScoreChart() {
    const ctx = document.getElementById('scoreChart');
    if (!ctx) return;
    
    const scores = dataStore.getScores();
    
    const scoreRanges = [
        { min: 0, max: 60, label: '0-60分' },
        { min: 61, max: 70, label: '61-70分' },
        { min: 71, max: 80, label: '71-80分' },
        { min: 81, max: 90, label: '81-90分' },
        { min: 91, max: 100, label: '91-100分' }
    ];
    
    const data = scoreRanges.map(range => {
        return scores.filter(score => 
            score.score >= range.min && score.score <= range.max
        ).length;
    });
    
    const labels = scoreRanges.map(r => r.label);
    
    new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: '评分分布',
                data: data,
                backgroundColor: [
                    '#ff6b6b',
                    '#ffa726',
                    '#ffd54f',
                    '#81c784',
                    '#4caf50'
                ],
                borderColor: [
                    '#d32f2f',
                    '#f57c00',
                    '#fbc02d',
                    '#388e3c',
                    '#2e7d32'
                ],
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        stepSize: 1
                    }
                }
            }
        }
    });
}

// 部门参与情况图
function initDepartmentChart() {
    const ctx = document.getElementById('departmentChart');
    if (!ctx) return;
    
    const users = dataStore.getData().users;
    const registrations = dataStore.getRegistrations();
    
    // 统计各部门参与情况
    const departmentStats = {};
    
    registrations.forEach(reg => {
        const user = Object.values(users).find(u => u.username === reg.teacherId);
        if (user && user.department) {
            if (!departmentStats[user.department]) {
                departmentStats[user.department] = 0;
            }
            departmentStats[user.department]++;
        }
    });
    
    const labels = Object.keys(departmentStats);
    const data = Object.values(departmentStats);
    
    new Chart(ctx, {
        type: 'pie',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: [
                    '#667eea',
                    '#764ba2',
                    '#f093fb',
                    '#f5576c',
                    '#4facfe',
                    '#00f2fe'
                ]
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom'
                }
            }
        }
    });
}

// 下载二维码（模拟功能）
function downloadQRCode() {
    if (window.currentQRCodeActivity) {
        showAlert('二维码下载功能需要在实际项目中实现', 'info');
    }
}

// 视频播放相关函数

// 播放视频
function playVideo(videoUrl, videoName, activityTitle) {
    const videoPlayer = document.getElementById('videoPlayer');
    const videoSource = document.getElementById('videoSource');
    const videoTitle = document.getElementById('videoTitle');
    const videoDescription = document.getElementById('videoDescription');
    
    // 设置视频源
    videoSource.src = videoUrl;
    videoPlayer.load();
    
    // 设置视频信息
    videoTitle.textContent = videoName;
    videoDescription.textContent = `来自活动：${activityTitle}`;
    
    // 打开模态框
    openModal('videoModal');
    
    // 自动播放（需要用户交互）
    videoPlayer.play().catch(e => {
        console.log('自动播放被阻止，需要用户交互');
    });
}

// 视频播放结束处理
// 在页面加载完成后初始化视频播放器
function initVideoPlayer() {
    const videoPlayer = document.getElementById('videoPlayer');
    if (videoPlayer) {
        videoPlayer.addEventListener('ended', function() {
            // 视频播放结束后的处理逻辑
            console.log('视频播放结束');
        });
    }
}

// 文件大小格式化函数
function formatFileSize(bytes) {
    if (!bytes || bytes === 0) return '0 B';
    
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// 其他辅助函数
function editActivity(activityId) {
    // 实际项目中可以打开编辑模态框
    showAlert('编辑功能待实现', 'info');
}

function viewRegistrationDetails(registrationId) {
    showAlert('查看详情功能待实现', 'info');
}

function viewTeacherDetails(teacherId) {
    showAlert('查看教师详情功能待实现', 'info');
}

function exportTeacherReport(teacherId) {
    showAlert('导出教师报告功能待实现', 'info');
}

function downloadResource(activityId, type, index) {
    showAlert('下载资源功能需要在实际项目中实现', 'info');
}

function deleteResource(activityId, type, index) {
    if (confirm('确定要删除这个资源吗？')) {
        showAlert('删除资源功能待实现', 'info');
    }
}

// 评分管理相关函数

// 加载评分管理页面
function loadScoringManagement() {
    const registrations = dataStore.getRegistrations();
    const activities = dataStore.getActivities();
    const users = dataStore.getData().users;
    
    // 筛选有培训感想的报名记录
    const scoringItems = registrations.filter(reg => reg.feedback);
    
    const tableBody = document.getElementById('scoringTableBody');
    if (scoringItems.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="6" style="text-align: center; color: #666; padding: 20px;">暂无需要评分的培训感想</td></tr>';
        return;
    }

    tableBody.innerHTML = scoringItems.map(reg => {
        const activity = activities.find(a => a.id === reg.activityId);
        const user = Object.values(users).find(u => u.username === reg.teacherId);
        const score = dataStore.getScore(reg.id);
        const status = score ? '已评分' : '待评分';
        const scoreText = score ? `${score.score}分` : '未评分';
        
        return `
            <tr>
                <td>${user ? user.name : reg.teacherId}</td>
                <td>${activity ? activity.title : '未知活动'}</td>
                <td>${reg.feedbackTime || reg.registrationTime}</td>
                <td><span class="badge ${score ? 'badge-success' : 'badge-warning'}">${status}</span></td>
                <td>${scoreText}</td>
                <td>
                    <button class="btn btn-sm btn-primary" onclick="openScoringModal(${reg.id})">
                        ${score ? '查看评分' : '评分'}
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

// 打开评分模态框
function openScoringModal(registrationId) {
    const registration = dataStore.getRegistrations().find(r => r.id === registrationId);
    if (!registration) {
        showAlert('找不到报名记录', 'error');
        return;
    }

    const activity = dataStore.getActivity(registration.activityId);
    const users = dataStore.getData().users;
    const user = Object.values(users).find(u => u.username === registration.teacherId);
    const score = dataStore.getScore(registrationId);

    // 填充基本信息
    document.getElementById('scoringTeacherName').textContent = user ? user.name : registration.teacherId;
    document.getElementById('scoringActivityName').textContent = activity ? activity.title : '未知活动';
    document.getElementById('scoringSubmitTime').textContent = registration.feedbackTime || registration.registrationTime;
    
    // 填充培训感想内容
    document.getElementById('scoringFeedback').innerHTML = `
        <div class="feedback-text">${registration.feedback || '无培训感想内容'}</div>
    `;

    // 生成评分标准
    const criteria = dataStore.getScoringCriteria()[0]; // 使用第一个评分标准
    const criteriaHtml = criteria.criteria.map(c => `
        <div class="criteria-item">
            <label>${c.name} (${c.maxScore}分)：</label>
            <input type="number" class="criteria-score" 
                   data-max="${c.maxScore}" 
                   value="${score ? Math.round(score.score * c.weight / 100) : 0}"
                   min="0" max="${c.maxScore}" 
                   ${score ? 'readonly' : ''}
                   onchange="updateTotalScore()">
        </div>
    `).join('');
    
    document.getElementById('scoringCriteria').innerHTML = criteriaHtml;
    
    // 填充评语
    document.getElementById('scoringFeedbackText').value = score ? score.feedback : '';
    
    // 计算总分
    updateTotalScore();
    
    // 如果是已评分，禁用输入
    if (score) {
        document.querySelectorAll('.criteria-score').forEach(input => input.readOnly = true);
        document.getElementById('scoringFeedbackText').readOnly = true;
        document.querySelector('#scoringModal .btn-primary').textContent = '查看评分';
    } else {
        document.querySelectorAll('.criteria-score').forEach(input => input.readOnly = false);
        document.getElementById('scoringFeedbackText').readOnly = false;
        document.querySelector('#scoringModal .btn-primary').textContent = '提交评分';
    }
    
    // 存储当前评分的报名ID
    window.currentScoringRegistrationId = registrationId;
    
    openModal('scoringModal');
}

// 更新总分
function updateTotalScore() {
    const scoreInputs = document.querySelectorAll('.criteria-score');
    let total = 0;
    
    scoreInputs.forEach(input => {
        const score = parseInt(input.value) || 0;
        const max = parseInt(input.dataset.max);
        if (score > max) {
            input.value = max;
            total += max;
        } else {
            total += score;
        }
    });
    
    document.getElementById('totalScore').textContent = total;
}

// 提交评分
function submitScore() {
    const registrationId = window.currentScoringRegistrationId;
    if (!registrationId) {
        showAlert('评分信息错误', 'error');
        return;
    }

    const registration = dataStore.getRegistrations().find(r => r.id === registrationId);
    if (!registration) {
        showAlert('找不到报名记录', 'error');
        return;
    }

    const totalScore = parseInt(document.getElementById('totalScore').textContent);
    const feedback = document.getElementById('scoringFeedbackText').value.trim();

    if (totalScore === 0) {
        showAlert('请至少给出一个评分', 'warning');
        return;
    }

    const score = {
        registrationId: registrationId,
        activityId: registration.activityId,
        teacherId: registration.teacherId,
        score: totalScore,
        feedback: feedback,
        scoredBy: currentUser.username,
        status: 'scored'
    };

    dataStore.addScore(score);
    
    showAlert('评分提交成功', 'success');
    closeModal('scoringModal');
    
    // 重新加载评分列表
    loadScoringManagement();
}

// 筛选评分项目
function filterScoringItems() {
    const searchTerm = document.getElementById('scoringSearch').value.toLowerCase();
    const statusFilter = document.getElementById('scoringStatusFilter').value;
    
    const registrations = dataStore.getRegistrations();
    const activities = dataStore.getActivities();
    const users = dataStore.getData().users;
    
    let filteredItems = registrations.filter(reg => reg.feedback);
    
    // 按状态筛选
    if (statusFilter) {
        filteredItems = filteredItems.filter(reg => {
            const score = dataStore.getScore(reg.id);
            if (statusFilter === 'pending') {
                return !score;
            } else if (statusFilter === 'scored') {
                return score;
            }
            return true;
        });
    }
    
    // 按搜索词筛选
    if (searchTerm) {
        filteredItems = filteredItems.filter(reg => {
            const activity = activities.find(a => a.id === reg.activityId);
            const user = Object.values(users).find(u => u.username === reg.teacherId);
            
            const activityName = activity ? activity.title.toLowerCase() : '';
            const teacherName = user ? user.name.toLowerCase() : '';
            
            return activityName.includes(searchTerm) || teacherName.includes(searchTerm);
        });
    }
    
    // 更新表格显示
    const tableBody = document.getElementById('scoringTableBody');
    if (filteredItems.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="6" style="text-align: center; color: #666; padding: 20px;">没有找到匹配的评分项目</td></tr>';
        return;
    }

    tableBody.innerHTML = filteredItems.map(reg => {
        const activity = activities.find(a => a.id === reg.activityId);
        const user = Object.values(users).find(u => u.username === reg.teacherId);
        const score = dataStore.getScore(reg.id);
        const status = score ? '已评分' : '待评分';
        const scoreText = score ? `${score.score}分` : '未评分';
        
        return `
            <tr>
                <td>${user ? user.name : reg.teacherId}</td>
                <td>${activity ? activity.title : '未知活动'}</td>
                <td>${reg.feedbackTime || reg.registrationTime}</td>
                <td><span class="badge ${score ? 'badge-success' : 'badge-warning'}">${status}</span></td>
                <td>${scoreText}</td>
                <td>
                    <button class="btn btn-sm btn-primary" onclick="openScoringModal(${reg.id})">
                        ${score ? '查看评分' : '评分'}
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

// 查看活动详情
function viewActivity(activityId) {
    const activity = dataStore.getActivity(activityId);
    if (!activity) {
        showAlert('找不到活动信息', 'error');
        return;
    }
    
    const registrations = dataStore.getRegistrations().filter(r => r.activityId === activityId);
    const status = getActivityStatus(activity);
    
    const details = `
        <div class="activity-details">
            <h3>${activity.title}</h3>
            <div class="activity-info">
                <p><strong>活动描述：</strong>${activity.description}</p>
                <p><strong>开始时间：</strong>${formatDate(activity.startTime)}</p>
                <p><strong>结束时间：</strong>${formatDate(activity.endTime)}</p>
                <p><strong>地点：</strong>${activity.location}</p>
                <p><strong>主讲人：</strong>${activity.instructor}</p>
                <p><strong>学分：</strong>${activity.credits}学分</p>
                <p><strong>状态：</strong><span class="badge badge-${status.type}">${status.text}</span></p>
                <p><strong>报名人数：</strong>${registrations.length}人</p>
            </div>
            
            ${activity.materials && activity.materials.length > 0 ? `
                <div class="activity-materials">
                    <h4>活动材料</h4>
                    <div class="materials-list">
                        ${activity.materials.map((material, index) => `
                            <div class="material-item">
                                <i class="fas fa-file-alt"></i>
                                <span>${material.name}</span>
                                <button class="btn btn-sm btn-outline" onclick="downloadResource(${activityId}, 'materials', ${index})">
                                    <i class="fas fa-download"></i> 下载
                                </button>
                            </div>
                        `).join('')}
                    </div>
                </div>
            ` : ''}
            
            ${activity.videos && activity.videos.length > 0 ? `
                <div class="activity-videos">
                    <h4>活动视频</h4>
                    <div class="videos-list">
                        ${activity.videos.map((video, index) => `
                            <div class="video-item">
                                <i class="fas fa-video"></i>
                                <span>${video.name}</span>
                                <button class="btn btn-sm btn-primary" onclick="playVideo('${video.url}', '${video.name}', '${activity.title}')">
                                    <i class="fas fa-play"></i> 播放
                                </button>
                            </div>
                        `).join('')}
                    </div>
                </div>
            ` : ''}
        </div>
    `;
    
    // 使用现代抽屉形式显示
    showDrawer('activity-drawer', '活动详情', details);
}

// 现代抽屉组件
function showDrawer(drawerId, title, content) {
    // 创建抽屉元素
    let drawer = document.getElementById(drawerId);
    if (!drawer) {
        drawer = document.createElement('div');
        drawer.id = drawerId;
        drawer.className = 'drawer-overlay';
        drawer.innerHTML = `
            <div class="drawer">
                <div class="drawer-header">
                    <h3 class="drawer-title">${title}</h3>
                    <button class="drawer-close" onclick="closeDrawer('${drawerId}')">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="drawer-content">
                    ${content}
                </div>
            </div>
        `;
        document.body.appendChild(drawer);
    } else {
        drawer.querySelector('.drawer-title').textContent = title;
        drawer.querySelector('.drawer-content').innerHTML = content;
    }
    
    // 显示抽屉
    drawer.classList.add('active');
    document.body.style.overflow = 'hidden';
}

// 关闭抽屉
function closeDrawer(drawerId) {
    const drawer = document.getElementById(drawerId);
    if (drawer) {
        drawer.classList.remove('active');
        document.body.style.overflow = '';
    }
}

// 点击抽屉遮罩关闭
document.addEventListener('click', function(e) {
    if (e.target.classList.contains('drawer-overlay')) {
        e.target.classList.remove('active');
        document.body.style.overflow = '';
    }
});