// 模拟数据存储
class DataStore {
    constructor() {
        this.init();
    }

    init() {
        // 初始化本地存储数据
        if (!localStorage.getItem('teacherData')) {
            localStorage.setItem('teacherData', JSON.stringify(this.getInitialData()));
        }
    }

    getInitialData() {
        return {
            // 用户数据
            users: {
                teacher: {
                    username: 'teacher',
                    password: '123456',
                    role: 'teacher',
                    name: '张教授',
                    email: 'teacher@university.edu',
                    department: '计算机科学系',
                    title: '副教授',
                    phone: '138****8888',
                    avatar: 'T'
                },
                admin: {
                    username: 'admin',
                    password: '123456',
                    role: 'admin',
                    name: '李管理员',
                    email: 'admin@university.edu',
                    department: '教务处',
                    title: '教务管理员',
                    phone: '139****9999',
                    avatar: 'A'
                }
            },

            // 活动数据
            activities: [
                {
                    id: 1,
                    title: '新时代教师教学能力提升研修班',
                    description: '深入学习新时代教育理念，提升教师教学能力和教学质量',
                    startTime: '2025-07-15 09:00',
                    endTime: '2025-07-15 17:00',
                    location: '教学楼A座301',
                    instructor: '王教授',
                    maxParticipants: 50,
                    currentParticipants: 32,
                    credits: 8,
                    status: 'published',
                    registrationDeadline: '2025-07-10 23:59',
                    materials: [
                        { name: '课程大纲.pdf', url: '#' },
                        { name: '参考资料.doc', url: '#' }
                    ],
                    videos: [
                        { name: '开场介绍', url: '#', duration: '15:30' },
                        { name: '理论讲解', url: '#', duration: '45:20' }
                    ]
                },
                {
                    id: 2,
                    title: '教学信息化技术应用培训',
                    description: '学习最新的教学信息化技术，掌握智慧教室使用方法',
                    startTime: '2025-07-20 14:00',
                    endTime: '2025-07-20 17:00',
                    location: '智慧教室B205',
                    instructor: '刘博士',
                    maxParticipants: 30,
                    currentParticipants: 28,
                    credits: 4,
                    status: 'published',
                    registrationDeadline: '2025-07-18 23:59',
                    materials: [
                        { name: '操作手册.pdf', url: '#' }
                    ],
                    videos: []
                },
                {
                    id: 3,
                    title: '课程思政建设专题讲座',
                    description: '探讨如何在专业课教学中融入思政元素，实现育人目标',
                    startTime: '2025-07-25 09:00',
                    endTime: '2025-07-25 12:00',
                    location: '学术报告厅',
                    instructor: '陈院长',
                    maxParticipants: 100,
                    currentParticipants: 85,
                    credits: 4,
                    status: 'published',
                    registrationDeadline: '2025-07-22 23:59',
                    materials: [],
                    videos: []
                }
            ],

            // 报名记录
            registrations: [
                {
                    id: 1,
                    teacherId: 'teacher',
                    activityId: 1,
                    registrationTime: '2025-07-08 10:30',
                    status: 'registered',
                    attended: false,
                    feedback: null
                },
                {
                    id: 2,
                    teacherId: 'teacher',
                    activityId: 2,
                    registrationTime: '2025-07-12 15:20',
                    status: 'registered',
                    attended: true,
                    feedback: '非常实用的培训，学到了很多新的教学技术。'
                }
            ],

            // 教师成果
            achievements: [
                {
                    id: 1,
                    teacherId: 'teacher',
                    type: 'paper',
                    title: '基于人工智能的个性化学习系统研究',
                    journal: '计算机教育',
                    publishDate: '2025-02-15',
                    status: 'published',
                    file: '论文.pdf'
                },
                {
                    id: 2,
                    teacherId: 'teacher',
                    type: 'lecture',
                    title: '机器学习在教育中的应用',
                    event: '全国高校教师发展研讨会',
                    date: '2025-01-20',
                    duration: 90,
                    audience: 200
                }
            ],

            // 学分统计
            credits: {
                teacher: {
                    totalCredits: 24,
                    currentYearCredits: 12,
                    requiredCredits: 30,
                    breakdown: {
                        teaching: 8,
                        research: 6,
                        service: 4,
                        development: 6
                    }
                }
            },

            // 评分记录数据
            scores: [
                {
                    id: 1,
                    registrationId: 1,
                    activityId: 1,
                    teacherId: 'teacher',
                    score: 85,
                    feedback: '培训感想内容充实，体现了对教学理念的深入思考',
                    scoredBy: 'admin',
                    scoredAt: '2025-07-16 10:30',
                    status: 'scored' // pending, scored, approved
                }
            ],

            // 评分标准
            scoringCriteria: [
                {
                    id: 1,
                    name: '培训感想评分标准',
                    criteria: [
                        { name: '内容质量', weight: 40, maxScore: 40 },
                        { name: '思考深度', weight: 30, maxScore: 30 },
                        { name: '实用性', weight: 20, maxScore: 20 },
                        { name: '格式规范', weight: 10, maxScore: 10 }
                    ]
                }
            ],

            // 通知消息
            notifications: [
                {
                    id: 1,
                    userId: 'teacher',
                    title: '培训感想已评分',
                    content: '您提交的"新时代教师教学能力提升研修班"培训感想已评分，请查看详情',
                    type: 'score', // score, activity, system
                    read: false,
                    createdAt: '2025-07-16 10:35'
                }
            ]
        };
    }

    // 获取数据
    getData() {
        return JSON.parse(localStorage.getItem('teacherData'));
    }

    // 保存数据
    saveData(data) {
        localStorage.setItem('teacherData', JSON.stringify(data));
    }

    // 获取用户信息
    getUser(username) {
        const data = this.getData();
        return data.users[username];
    }

    // 获取活动列表
    getActivities() {
        const data = this.getData();
        return data.activities;
    }

    // 获取活动详情
    getActivity(id) {
        const data = this.getData();
        return data.activities.find(activity => activity.id === parseInt(id));
    }

    // 添加活动
    addActivity(activity) {
        const data = this.getData();
        const newId = Math.max(...data.activities.map(a => a.id), 0) + 1;
        activity.id = newId;
        data.activities.push(activity);
        this.saveData(data);
        return activity;
    }

    // 更新活动
    updateActivity(id, updates) {
        const data = this.getData();
        const activityIndex = data.activities.findIndex(a => a.id === parseInt(id));
        if (activityIndex !== -1) {
            data.activities[activityIndex] = { ...data.activities[activityIndex], ...updates };
            this.saveData(data);
            return data.activities[activityIndex];
        }
        return null;
    }

    // 删除活动
    deleteActivity(id) {
        const data = this.getData();
        data.activities = data.activities.filter(a => a.id !== parseInt(id));
        this.saveData(data);
    }

    // 获取报名记录
    getRegistrations(teacherId = null) {
        const data = this.getData();
        if (teacherId) {
            return data.registrations.filter(r => r.teacherId === teacherId);
        }
        return data.registrations;
    }

    // 添加报名
    addRegistration(registration) {
        const data = this.getData();
        const newId = Math.max(...data.registrations.map(r => r.id), 0) + 1;
        registration.id = newId;
        registration.registrationTime = new Date().toISOString().slice(0, 16).replace('T', ' ');
        registration.status = 'registered';
        registration.attended = false;
        registration.feedback = null;
        data.registrations.push(registration);
        
        // 更新活动参与人数
        const activity = data.activities.find(a => a.id === registration.activityId);
        if (activity) {
            activity.currentParticipants += 1;
        }
        
        this.saveData(data);
        return registration;
    }

    // 更新报名状态
    updateRegistration(id, updates) {
        const data = this.getData();
        const regIndex = data.registrations.findIndex(r => r.id === parseInt(id));
        if (regIndex !== -1) {
            data.registrations[regIndex] = { ...data.registrations[regIndex], ...updates };
            this.saveData(data);
            return data.registrations[regIndex];
        }
        return null;
    }

    // 获取成果
    getAchievements(teacherId = null) {
        const data = this.getData();
        if (teacherId) {
            return data.achievements.filter(a => a.teacherId === teacherId);
        }
        return data.achievements;
    }

    // 添加成果
    addAchievement(achievement) {
        const data = this.getData();
        const newId = Math.max(...data.achievements.map(a => a.id), 0) + 1;
        achievement.id = newId;
        data.achievements.push(achievement);
        this.saveData(data);
        return achievement;
    }

    // 获取学分统计
    getCredits(teacherId) {
        const data = this.getData();
        return data.credits[teacherId] || {
            totalCredits: 0,
            currentYearCredits: 0,
            requiredCredits: 30,
            breakdown: {
                teaching: 0,
                research: 0,
                service: 0,
                development: 0
            }
        };
    }

    // 更新学分
    updateCredits(teacherId, credits) {
        const data = this.getData();
        data.credits[teacherId] = credits;
        this.saveData(data);
    }

    // 生成活动报名二维码数据
    generateQRCode(activityId) {
        const baseUrl = window.location.origin + window.location.pathname;
        return `${baseUrl}?register=${activityId}`;
    }

    // 导出报名数据
    exportRegistrations(activityId) {
        const data = this.getData();
        const activity = this.getActivity(activityId);
        const registrations = data.registrations.filter(r => r.activityId === parseInt(activityId));
        
        const exportData = registrations.map(reg => {
            const user = Object.values(data.users).find(u => u.username === reg.teacherId);
            return {
                '姓名': user ? user.name : reg.teacherId,
                '部门': user ? user.department : '',
                '职称': user ? user.title : '',
                '邮箱': user ? user.email : '',
                '电话': user ? user.phone : '',
                '报名时间': reg.registrationTime,
                '参与状态': reg.attended ? '已参与' : '未参与',
                '反馈': reg.feedback || '',
                '评分': this.getScore(reg.id)?.score || '未评分'
            };
        });

        return {
            activity: activity,
            registrations: exportData,
            summary: {
                total: registrations.length,
                attended: registrations.filter(r => r.attended).length,
                withFeedback: registrations.filter(r => r.feedback).length,
                scored: registrations.filter(r => this.getScore(r.id)).length
            }
        };
    }

    // 评分系统相关方法

    // 获取评分记录
    getScores(registrationId = null) {
        const data = this.getData();
        if (registrationId) {
            return data.scores.filter(s => s.registrationId === parseInt(registrationId));
        }
        return data.scores;
    }

    // 获取单个评分
    getScore(registrationId) {
        const scores = this.getScores(registrationId);
        return scores.length > 0 ? scores[0] : null;
    }

    // 添加评分
    addScore(score) {
        const data = this.getData();
        const newId = Math.max(...data.scores.map(s => s.id), 0) + 1;
        score.id = newId;
        score.scoredAt = new Date().toLocaleString();
        data.scores.push(score);
        
        // 自动更新学分
        this.updateCreditsFromScore(score);
        
        // 发送通知
        this.addNotification({
            userId: score.teacherId,
            title: '培训感想已评分',
            content: `您提交的培训感想已评分，得分：${score.score}分`,
            type: 'score'
        });
        
        this.saveData(data);
        return score;
    }

    // 更新评分
    updateScore(id, updates) {
        const data = this.getData();
        const scoreIndex = data.scores.findIndex(s => s.id === parseInt(id));
        if (scoreIndex !== -1) {
            data.scores[scoreIndex] = { ...data.scores[scoreIndex], ...updates };
            this.saveData(data);
            return data.scores[scoreIndex];
        }
        return null;
    }

    // 根据评分更新学分
    updateCreditsFromScore(score) {
        const registration = this.getRegistrations().find(r => r.id === score.registrationId);
        if (!registration) return;
        
        const activity = this.getActivity(score.activityId);
        if (!activity) return;
        
        // 根据评分计算实际获得的学分
        const scorePercentage = score.score / 100;
        const earnedCredits = Math.round(activity.credits * scorePercentage);
        
        // 更新教师学分
        const currentCredits = this.getCredits(score.teacherId);
        currentCredits.totalCredits += earnedCredits;
        currentCredits.currentYearCredits += earnedCredits;
        currentCredits.breakdown.development += earnedCredits;
        
        this.updateCredits(score.teacherId, currentCredits);
    }

    // 获取评分标准
    getScoringCriteria() {
        const data = this.getData();
        return data.scoringCriteria;
    }

    // 通知系统相关方法

    // 获取通知
    getNotifications(userId = null) {
        const data = this.getData();
        if (userId) {
            return data.notifications.filter(n => n.userId === userId);
        }
        return data.notifications;
    }

    // 添加通知
    addNotification(notification) {
        const data = this.getData();
        const newId = Math.max(...data.notifications.map(n => n.id), 0) + 1;
        notification.id = newId;
        notification.createdAt = new Date().toLocaleString();
        notification.read = false;
        data.notifications.push(notification);
        this.saveData(data);
        return notification;
    }

    // 标记通知为已读
    markNotificationAsRead(notificationId) {
        const data = this.getData();
        const notification = data.notifications.find(n => n.id === parseInt(notificationId));
        if (notification) {
            notification.read = true;
            this.saveData(data);
        }
    }

    // 获取未读通知数量
    getUnreadNotificationCount(userId) {
        const notifications = this.getNotifications(userId);
        return notifications.filter(n => !n.read).length;
    }
}

// 创建全局数据存储实例
window.dataStore = new DataStore();