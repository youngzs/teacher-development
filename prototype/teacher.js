// 教师端JavaScript

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', function() {
    // 检查登录状态
    const savedUser = localStorage.getItem('currentUser');
    if (!savedUser) {
        window.location.href = 'index.html';
        return;
    }

    currentUser = JSON.parse(savedUser);
    if (currentUser.role !== 'teacher') {
        window.location.href = 'index.html';
        return;
    }

    // 初始化页面
    initTeacherPage();
    loadDashboard();
    
    // 检查URL参数，处理扫码报名
    const urlParams = new URLSearchParams(window.location.search);
    const registerActivityId = urlParams.get('register');
    
    if (registerActivityId) {
        // 清除URL参数
        window.history.replaceState({}, document.title, window.location.pathname);
        
        // 延迟执行，确保页面加载完成
        setTimeout(() => {
            showPage('activities');
            setTimeout(() => {
                viewActivity(parseInt(registerActivityId));
            }, 500);
        }, 1000);
    }
    
    // 延迟更新通知数量，确保用户信息已加载
    setTimeout(() => {
        if (currentUser && currentUser.role === 'teacher') {
            updateNotificationCount();
        }
    }, 1000);
});

// 初始化教师页面
function initTeacherPage() {
    // 更新用户信息显示
    document.getElementById('userAvatar').textContent = currentUser.avatar || currentUser.name.charAt(0);
    document.getElementById('userName').textContent = currentUser.name;
    document.getElementById('userDepartment').textContent = currentUser.department;
}

// 加载仪表盘数据
function loadDashboard() {
    const registrations = dataStore.getRegistrations(currentUser.username);
    const achievements = dataStore.getAchievements(currentUser.username);
    const credits = dataStore.getCredits(currentUser.username);

    // 更新统计数据
    document.getElementById('totalCredits').textContent = credits.totalCredits;
    document.getElementById('registeredActivities').textContent = registrations.length;
    document.getElementById('publishedPapers').textContent = achievements.filter(a => a.type === 'paper').length;
    document.getElementById('lectureCount').textContent = achievements.filter(a => a.type === 'lecture').length;

    // 更新学分进度
    const progressPercent = (credits.currentYearCredits / credits.requiredCredits) * 100;
    document.getElementById('creditProgress').textContent = `${credits.currentYearCredits}/${credits.requiredCredits}`;
    document.getElementById('creditProgressBar').style.width = `${Math.min(progressPercent, 100)}%`;

    // 更新学分分类统计
    document.getElementById('teachingCredits').textContent = credits.breakdown.teaching;
    document.getElementById('researchCredits').textContent = credits.breakdown.research;
    document.getElementById('serviceCredits').textContent = credits.breakdown.service;
    document.getElementById('developmentCredits').textContent = credits.breakdown.development;

    // 加载即将开始的活动
    loadUpcomingActivities();
}

// 加载即将开始的活动
function loadUpcomingActivities() {
    const activities = dataStore.getActivities();
    const registrations = dataStore.getRegistrations(currentUser.username);
    const registeredActivityIds = registrations.map(r => r.activityId);
    
    const now = new Date();
    const upcomingActivities = activities
        .filter(activity => {
            const startTime = new Date(activity.startTime);
            return startTime > now && registeredActivityIds.includes(activity.id);
        })
        .sort((a, b) => new Date(a.startTime) - new Date(b.startTime))
        .slice(0, 3);

    const container = document.getElementById('upcomingActivities');
    if (upcomingActivities.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: #666; padding: 20px;">暂无即将开始的活动</p>';
        return;
    }

    container.innerHTML = upcomingActivities.map(activity => `
        <div class="upcoming-activity" style="padding: 15px; border-bottom: 1px solid #e1e8ed; display: flex; justify-content: space-between; align-items: center;">
            <div>
                <h4 style="margin: 0 0 5px 0; color: #333;">${activity.title}</h4>
                <p style="margin: 0; color: #666; font-size: 14px;">
                    <i class="fas fa-clock"></i> ${formatDate(activity.startTime)}
                    <i class="fas fa-map-marker-alt" style="margin-left: 15px;"></i> ${activity.location}
                </p>
            </div>
            <div>
                <span class="badge badge-info">${activity.credits}学分</span>
            </div>
        </div>
    `).join('');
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
        'dashboard': '仪表盘',
        'activities': '活动报名',
        'my-activities': '我的活动',
        'credits': '学分统计',
        'achievements': '成果管理',
        'notifications': '消息通知',
        'lectures': '主讲活动'
    };

    document.getElementById('pageTitle').textContent = titles[pageId] || '仪表盘';

    // 根据页面ID加载相应数据
    switch(pageId) {
        case 'dashboard':
            loadDashboard();
            break;
        case 'activities':
            loadActivities();
            break;
        case 'my-activities':
            loadMyActivities();
            break;
        case 'credits':
            loadCredits();
            break;
        case 'achievements':
            loadAchievements();
            break;
        case 'notifications':
            loadNotifications();
            break;
        case 'lectures':
            loadLectures();
            break;
    }
    
    // 重置标志位
    setTimeout(() => {
        window.isPageChanging = false;
    }, 100);
}

// 加载活动列表
function loadActivities() {
    const activities = dataStore.getActivities();
    const registrations = dataStore.getRegistrations(currentUser.username);
    const registeredActivityIds = registrations.map(r => r.activityId);

    const tbody = document.getElementById('activitiesTableBody');
    tbody.innerHTML = activities.map(activity => {
        const status = getActivityStatus(activity);
        const isRegistered = registeredActivityIds.includes(activity.id);
        const canRegister = status.text === '报名中' && !isRegistered;

        return `
            <tr>
                <td>
                    <div>
                        <strong>${activity.title}</strong>
                        <br>
                        <small style="color: #666;">${activity.description}</small>
                    </div>
                </td>
                <td>
                    <div>${formatDate(activity.startTime)}</div>
                    <small style="color: #666;">${activity.location}</small>
                </td>
                <td>${activity.instructor}</td>
                <td><span class="badge badge-info">${activity.credits}学分</span></td>
                <td>${activity.currentParticipants}/${activity.maxParticipants}</td>
                <td><span class="badge ${status.class}">${status.text}</span></td>
                <td>
                    <button class="btn btn-outline" onclick="viewActivity(${activity.id})">
                        <i class="fas fa-eye"></i> 详情
                    </button>
                    ${canRegister ? 
                        `<button class="btn btn-primary" onclick="quickRegister(${activity.id})" style="margin-left: 5px;">
                            <i class="fas fa-user-plus"></i> 报名
                        </button>` : 
                        (isRegistered ? '<span class="badge badge-success" style="margin-left: 5px;">已报名</span>' : '')
                    }
                </td>
            </tr>
        `;
    }).join('');
}

// 查看活动详情
function viewActivity(activityId) {
    const activity = dataStore.getActivity(activityId);
    if (!activity) return;

    const registrations = dataStore.getRegistrations(currentUser.username);
    const isRegistered = registrations.some(r => r.activityId === activityId);
    const status = getActivityStatus(activity);
    const canRegister = status.text === '报名中' && !isRegistered;

    document.getElementById('activityModalBody').innerHTML = `
        <div class="activity-details">
            <h4>${activity.title}</h4>
            <div class="activity-info" style="margin: 20px 0;">
                <div class="info-item">
                    <i class="fas fa-clock"></i>
                    <strong>时间：</strong> ${formatDate(activity.startTime)} - ${formatDate(activity.endTime)}
                </div>
                <div class="info-item">
                    <i class="fas fa-map-marker-alt"></i>
                    <strong>地点：</strong> ${activity.location}
                </div>
                <div class="info-item">
                    <i class="fas fa-user-tie"></i>
                    <strong>主讲人：</strong> ${activity.instructor}
                </div>
                <div class="info-item">
                    <i class="fas fa-users"></i>
                    <strong>报名情况：</strong> ${activity.currentParticipants}/${activity.maxParticipants}人
                </div>
                <div class="info-item">
                    <i class="fas fa-certificate"></i>
                    <strong>学分：</strong> ${activity.credits}学分
                </div>
                <div class="info-item">
                    <i class="fas fa-calendar-times"></i>
                    <strong>报名截止：</strong> ${formatDate(activity.registrationDeadline)}
                </div>
            </div>
            <div class="activity-description">
                <h5>活动描述</h5>
                <p>${activity.description}</p>
            </div>
            ${activity.materials.length > 0 ? `
                <div class="activity-materials">
                    <h5>课程资料</h5>
                    <ul>
                        ${activity.materials.map(material => `
                            <li><a href="${material.url}" target="_blank"><i class="fas fa-download"></i> ${material.name}</a></li>
                        `).join('')}
                    </ul>
                </div>
            ` : ''}
            ${activity.videos.length > 0 ? `
                <div class="activity-videos">
                    <h5>视频资源</h5>
                    <ul>
                        ${activity.videos.map(video => `
                            <li><a href="${video.url}" target="_blank"><i class="fas fa-play"></i> ${video.name} (${video.duration})</a></li>
                        `).join('')}
                    </ul>
                </div>
            ` : ''}
        </div>
    `;

    // 更新按钮状态
    const registerBtn = document.getElementById('registerBtn');
    if (canRegister) {
        registerBtn.style.display = 'inline-flex';
        registerBtn.onclick = () => registerActivity(activityId);
    } else {
        registerBtn.style.display = 'none';
    }

    // 存储当前活动ID
    window.currentActivityId = activityId;
    showModal('activityModal');
}

// 快速报名
function quickRegister(activityId) {
    registerActivity(activityId);
}

// 报名活动
function registerActivity(activityId = null) {
    const id = activityId || window.currentActivityId;
    if (!id) return;

    const activity = dataStore.getActivity(id);
    const status = getActivityStatus(activity);
    
    if (status.text !== '报名中') {
        showAlert('该活动不在报名期内', 'warning');
        return;
    }

    // 检查是否已报名
    const registrations = dataStore.getRegistrations(currentUser.username);
    if (registrations.some(r => r.activityId === id)) {
        showAlert('您已经报名了该活动', 'warning');
        return;
    }

    // 添加报名记录
    dataStore.addRegistration({
        teacherId: currentUser.username,
        activityId: id
    });

    showAlert('报名成功！', 'success');
    closeModal('activityModal');
    
    // 刷新页面数据
    if (window.currentPage === 'activities') {
        loadActivities();
    }
    loadDashboard();
}

// 加载我的活动
function loadMyActivities() {
    const registrations = dataStore.getRegistrations(currentUser.username);
    const activities = dataStore.getActivities();

    const tbody = document.getElementById('myActivitiesTableBody');
    tbody.innerHTML = registrations.map(registration => {
        const activity = activities.find(a => a.id === registration.activityId);
        if (!activity) return '';

        const duration = calculateDuration(activity.startTime, activity.endTime);
        const isPast = new Date() > new Date(activity.endTime);

        return `
            <tr>
                <td>
                    <div>
                        <strong>${activity.title}</strong>
                        <br>
                        <small style="color: #666;">${activity.instructor}</small>
                    </div>
                </td>
                <td>
                    <div>${formatDate(activity.startTime)}</div>
                    <small style="color: #666;">${formatDuration(duration)}</small>
                </td>
                <td><span class="badge badge-info">${activity.credits}学分</span></td>
                <td>
                    <span class="badge ${registration.attended ? 'badge-success' : (isPast ? 'badge-danger' : 'badge-warning')}">
                        ${registration.attended ? '已参与' : (isPast ? '未参与' : '待参与')}
                    </span>
                </td>
                <td>
                    ${registration.feedback ? 
                        `<span class="badge badge-success">已提交</span>` : 
                        `<span class="badge badge-warning">未提交</span>`
                    }
                </td>
                <td>
                    ${isPast && registration.attended && !registration.feedback ? 
                        `<button class="btn btn-primary" onclick="openFeedbackModal(${registration.id})">
                            <i class="fas fa-edit"></i> 提交感想
                        </button>` : 
                        `<button class="btn btn-outline" onclick="viewActivity(${activity.id})">
                            <i class="fas fa-eye"></i> 查看
                        </button>`
                    }
                </td>
            </tr>
        `;
    }).join('');
}

// 打开反馈模态框
function openFeedbackModal(registrationId) {
    window.currentRegistrationId = registrationId;
    document.getElementById('feedbackText').value = '';
    document.getElementById('feedbackFileInfo').innerHTML = '';
    showModal('feedbackModal');
}

// 处理反馈文件上传
function handleFeedbackFile(input) {
    handleFileUpload(input, (file) => {
        window.currentFeedbackFile = file;
        document.getElementById('feedbackFileInfo').innerHTML = `
            <div style="display: flex; align-items: center; gap: 10px; padding: 10px; background: #f8f9fa; border-radius: 5px;">
                <i class="fas fa-file-word" style="color: #2b5797;"></i>
                <span>${file.name} (${(file.size / 1024).toFixed(1)} KB)</span>
                <button type="button" onclick="clearFeedbackFile()" style="margin-left: auto; background: none; border: none; color: #e74c3c; cursor: pointer;">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        `;
    });
}

// 清除反馈文件
function clearFeedbackFile() {
    window.currentFeedbackFile = null;
    document.getElementById('feedbackFile').value = '';
    document.getElementById('feedbackFileInfo').innerHTML = '';
}

// 提交培训感想
function submitFeedback() {
    const text = document.getElementById('feedbackText').value.trim();
    const file = window.currentFeedbackFile;

    if (!text && !file) {
        showAlert('请填写培训感想或上传文档', 'warning');
        return;
    }

    const feedback = text || '已上传培训感想文档';
    
    dataStore.updateRegistration(window.currentRegistrationId, {
        feedback: feedback,
        feedbackFile: file
    });

    showAlert('培训感想提交成功', 'success');
    closeModal('feedbackModal');
    loadMyActivities();
}

// 加载成果管理
function loadAchievements() {
    const achievements = dataStore.getAchievements(currentUser.username);
    
    const tbody = document.getElementById('achievementsTableBody');
    tbody.innerHTML = achievements.map(achievement => {
        const typeLabels = {
            'paper': '学术论文',
            'lecture': '学术讲座',
            'project': '教学项目',
            'award': '获奖情况'
        };

        return `
            <tr>
                <td><span class="badge badge-info">${typeLabels[achievement.type]}</span></td>
                <td>
                    <div>
                        <strong>${achievement.title}</strong>
                        ${achievement.journal ? `<br><small style="color: #666;">${achievement.journal}</small>` : ''}
                        ${achievement.event ? `<br><small style="color: #666;">${achievement.event}</small>` : ''}
                    </div>
                </td>
                <td>${formatDate(achievement.publishDate || achievement.date)}</td>
                <td><span class="badge badge-success">${achievement.status === 'published' ? '已发表' : '进行中'}</span></td>
                <td>
                    <button class="btn btn-outline" onclick="viewAchievement(${achievement.id})">
                        <i class="fas fa-eye"></i> 查看
                    </button>
                    <button class="btn btn-danger" onclick="deleteAchievement(${achievement.id})" style="margin-left: 5px;">
                        <i class="fas fa-trash"></i> 删除
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

// 处理成果文件上传
function handleAchievementFile(input) {
    handleFileUpload(input, (file) => {
        window.currentAchievementFile = file;
        document.getElementById('achievementFileInfo').innerHTML = `
            <div style="display: flex; align-items: center; gap: 10px; padding: 10px; background: #f8f9fa; border-radius: 5px;">
                <i class="fas fa-file-pdf" style="color: #e74c3c;"></i>
                <span>${file.name} (${(file.size / 1024).toFixed(1)} KB)</span>
                <button type="button" onclick="clearAchievementFile()" style="margin-left: auto; background: none; border: none; color: #e74c3c; cursor: pointer;">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        `;
    });
}

// 清除成果文件
function clearAchievementFile() {
    window.currentAchievementFile = null;
    document.getElementById('achievementFile').value = '';
    document.getElementById('achievementFileInfo').innerHTML = '';
}

// 添加成果
function addAchievement() {
    const type = document.getElementById('achievementType').value;
    const title = document.getElementById('achievementTitle').value.trim();
    const venue = document.getElementById('achievementVenue').value.trim();
    const date = document.getElementById('achievementDate').value;
    const file = window.currentAchievementFile;

    if (!title || !date) {
        showAlert('请填写必要信息', 'warning');
        return;
    }

    const achievement = {
        teacherId: currentUser.username,
        type: type,
        title: title,
        publishDate: date,
        status: 'published',
        file: file ? file.name : null
    };

    if (type === 'paper') {
        achievement.journal = venue;
    } else if (type === 'lecture') {
        achievement.event = venue;
        achievement.date = date;
        delete achievement.publishDate;
    }

    dataStore.addAchievement(achievement);
    showAlert('成果添加成功', 'success');
    closeModal('addAchievementModal');
    
    // 清空表单
    document.getElementById('achievementTitle').value = '';
    document.getElementById('achievementVenue').value = '';
    document.getElementById('achievementDate').value = '';
    clearAchievementFile();
    
    loadAchievements();
    loadDashboard(); // 更新统计数据
}

// 删除成果
function deleteAchievement(achievementId) {
    if (confirm('确定要删除这个成果吗？')) {
        const data = dataStore.getData();
        data.achievements = data.achievements.filter(a => a.id !== achievementId);
        dataStore.saveData(data);
        
        showAlert('成果删除成功', 'success');
        loadAchievements();
        loadDashboard();
    }
}

// 加载主讲活动
function loadLectures() {
    const achievements = dataStore.getAchievements(currentUser.username);
    const lectures = achievements.filter(a => a.type === 'lecture');
    
    const tbody = document.getElementById('lecturesTableBody');
    tbody.innerHTML = lectures.map(lecture => `
        <tr>
            <td>
                <div>
                    <strong>${lecture.title}</strong>
                    <br>
                    <small style="color: #666;">${lecture.event || '内部培训'}</small>
                </div>
            </td>
            <td>${formatDate(lecture.date)}</td>
            <td>${lecture.duration ? formatDuration(lecture.duration) : '未记录'}</td>
            <td>${lecture.audience || 0}人</td>
            <td>
                <button class="btn btn-outline" onclick="viewLecture(${lecture.id})">
                    <i class="fas fa-eye"></i> 查看
                </button>
            </td>
        </tr>
    `).join('');
}

// 加载学分统计页面
function loadCredits() {
    const credits = dataStore.getCredits(currentUser.username);
    
    // 更新学分进度
    const progressPercent = (credits.currentYearCredits / credits.requiredCredits) * 100;
    document.getElementById('creditProgress').textContent = `${credits.currentYearCredits}/${credits.requiredCredits}`;
    document.getElementById('creditProgressBar').style.width = `${Math.min(progressPercent, 100)}%`;

    // 更新学分分类统计
    document.getElementById('teachingCredits').textContent = credits.breakdown.teaching;
    document.getElementById('researchCredits').textContent = credits.breakdown.research;
    document.getElementById('serviceCredits').textContent = credits.breakdown.service;
    document.getElementById('developmentCredits').textContent = credits.breakdown.development;
    
    // 更新总学分
    document.getElementById('totalCredits').textContent = credits.totalCredits;
}

// CSS样式补充
const additionalStyles = `
    .activity-details .info-item {
        margin: 10px 0;
        display: flex;
        align-items: center;
        gap: 10px;
    }
    
    .activity-details .info-item i {
        width: 20px;
        color: #667eea;
    }
    
    .progress-container {
        padding: 20px 0;
    }
    
    .progress-item {
        margin-bottom: 15px;
    }
    
    .progress-label {
        display: flex;
        justify-content: space-between;
        margin-bottom: 8px;
        font-size: 14px;
        color: #333;
    }
    
    .progress-bar {
        height: 8px;
        background: #e1e8ed;
        border-radius: 4px;
        overflow: hidden;
    }
    
    .progress-fill {
        height: 100%;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        transition: width 0.3s ease;
    }
    
    .mt-2 {
        margin-top: 0.5rem;
    }
`;

// 添加样式到页面
const styleSheet = document.createElement('style');
styleSheet.textContent = additionalStyles;
document.head.appendChild(styleSheet);

// 通知相关函数

// 加载通知列表
function loadNotifications() {
    const notifications = dataStore.getNotifications(currentUser.username);
    
    const container = document.getElementById('notificationsList');
    if (notifications.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: #666; padding: 20px;">暂无通知消息</p>';
        return;
    }

    container.innerHTML = notifications.map(notification => `
        <div class="notification-item ${notification.read ? 'read' : 'unread'}" onclick="markNotificationAsRead(${notification.id})">
            <div class="notification-icon">
                <i class="fas ${getNotificationIcon(notification.type)}"></i>
            </div>
            <div class="notification-content">
                <div class="notification-header">
                    <h4 class="notification-title">${notification.title}</h4>
                    <span class="notification-time">${formatDate(notification.createdAt)}</span>
                </div>
                <p class="notification-text">${notification.content}</p>
            </div>
            <div class="notification-status">
                ${!notification.read ? '<span class="unread-dot"></span>' : ''}
            </div>
        </div>
    `).join('');
    
    // 更新未读通知数量
    updateNotificationCount();
}

// 获取通知图标
function getNotificationIcon(type) {
    switch(type) {
        case 'score':
            return 'fa-star';
        case 'activity':
            return 'fa-calendar-alt';
        case 'system':
            return 'fa-info-circle';
        default:
            return 'fa-bell';
    }
}

// 标记通知为已读
function markNotificationAsRead(notificationId) {
    dataStore.markNotificationAsRead(notificationId);
    loadNotifications();
    updateNotificationCount();
}

// 更新未读通知数量
function updateNotificationCount() {
    const unreadCount = dataStore.getUnreadNotificationCount(currentUser.username);
    const badge = document.getElementById('notificationCount');
    
    if (unreadCount > 0) {
        badge.textContent = unreadCount;
        badge.style.display = 'inline';
    } else {
        badge.style.display = 'none';
    }
}

// 筛选通知
function filterNotifications() {
    const searchTerm = document.getElementById('notificationSearch').value.toLowerCase();
    const typeFilter = document.getElementById('notificationTypeFilter').value;
    
    let notifications = dataStore.getNotifications(currentUser.username);
    
    // 按类型筛选
    if (typeFilter) {
        notifications = notifications.filter(n => n.type === typeFilter);
    }
    
    // 按搜索词筛选
    if (searchTerm) {
        notifications = notifications.filter(n => 
            n.title.toLowerCase().includes(searchTerm) || 
            n.content.toLowerCase().includes(searchTerm)
        );
    }
    
    // 更新显示
    const container = document.getElementById('notificationsList');
    if (notifications.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: #666; padding: 20px;">没有找到匹配的通知</p>';
        return;
    }

    container.innerHTML = notifications.map(notification => `
        <div class="notification-item ${notification.read ? 'read' : 'unread'}" onclick="markNotificationAsRead(${notification.id})">
            <div class="notification-icon">
                <i class="fas ${getNotificationIcon(notification.type)}"></i>
            </div>
            <div class="notification-content">
                <div class="notification-header">
                    <h4 class="notification-title">${notification.title}</h4>
                    <span class="notification-time">${formatDate(notification.createdAt)}</span>
                </div>
                <p class="notification-text">${notification.content}</p>
            </div>
            <div class="notification-status">
                ${!notification.read ? '<span class="unread-dot"></span>' : ''}
            </div>
        </div>
    `).join('');
}

// 查看成果详情
function viewAchievement(achievementId) {
    const achievement = dataStore.getAchievements(currentUser.username).find(a => a.id === achievementId);
    if (!achievement) {
        showAlert('找不到成果信息', 'error');
        return;
    }
    
    // 显示成果详情
    const details = `
        <div class="achievement-details">
            <h3>${achievement.title}</h3>
            <div class="achievement-info">
                <p><strong>类型：</strong>${getAchievementTypeName(achievement.type)}</p>
                <p><strong>发表/发生时间：</strong>${formatDate(achievement.date)}</p>
                <p><strong>期刊/会议/项目：</strong>${achievement.venue || '未填写'}</p>
                ${achievement.description ? `<p><strong>描述：</strong>${achievement.description}</p>` : ''}
            </div>
            ${achievement.fileUrl ? `
                <div class="achievement-file">
                    <strong>相关文件：</strong>
                    <a href="${achievement.fileUrl}" target="_blank" class="btn btn-sm btn-outline">
                        <i class="fas fa-download"></i> 下载文件
                    </a>
                </div>
            ` : ''}
        </div>
    `;
    
    // 使用现代抽屉形式显示
    showDrawer('achievement-drawer', '成果详情', details);
}

// 查看讲座详情
function viewLecture(lectureId) {
    const lecture = dataStore.getAchievements(currentUser.username).find(a => a.id === lectureId && a.type === 'lecture');
    if (!lecture) {
        showAlert('找不到讲座信息', 'error');
        return;
    }
    
    // 显示讲座详情
    const details = `
        <div class="lecture-details">
            <h3>${lecture.title}</h3>
            <div class="lecture-info">
                <p><strong>讲座时间：</strong>${formatDate(lecture.date)}</p>
                <p><strong>讲座地点/活动：</strong>${lecture.event || '未填写'}</p>
                <p><strong>时长：</strong>${lecture.duration ? formatDuration(lecture.duration) : '未记录'}</p>
                <p><strong>听众数量：</strong>${lecture.audience || 0}人</p>
                ${lecture.description ? `<p><strong>讲座内容：</strong>${lecture.description}</p>` : ''}
            </div>
            ${lecture.fileUrl ? `
                <div class="lecture-file">
                    <strong>相关材料：</strong>
                    <a href="${lecture.fileUrl}" target="_blank" class="btn btn-sm btn-outline">
                        <i class="fas fa-download"></i> 下载材料
                    </a>
                </div>
            ` : ''}
        </div>
    `;
    
    // 使用现代抽屉形式显示
    showDrawer('lecture-drawer', '讲座详情', details);
}

// 获取成果类型名称
function getAchievementTypeName(type) {
    const typeNames = {
        'paper': '学术论文',
        'lecture': '学术讲座',
        'project': '教学项目',
        'award': '获奖情况'
    };
    return typeNames[type] || type;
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