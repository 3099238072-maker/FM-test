// models/KnowledgePoint.js
const mongoose = require('mongoose');

// 定义知识点表结构（关联用户、包含标题/内容/学习状态等字段）
const KnowledgePointSchema = new mongoose.Schema({
    user: { // 关联当前登录用户（确保知识点属于指定用户）
        type: mongoose.Schema.Types.ObjectId, // 关联MongoDB的用户ID类型
        ref: 'User' // 关联User模型（对应models/User.js）
    },
    title: { // 知识点标题（必填）
        type: String,
        required: true
    },
    content: { // 知识点内容（存Markdown/LaTeX等，必填）
        type: String,
        required: true
    },
    status: { // 学习状态（默认未开始，可选值：not_started/in_progress/mastered）
        type: String,
        default: 'not_started'
    },
    reviewList: { // 是否加入复习列表（默认不加入）
        type: Boolean,
        default: false
    }
}, { 
    timestamps: true // 自动添加createdAt（创建时间）、updatedAt（更新时间）字段
});

// 导出模型，供路由文件使用
module.exports = mongoose.model('KnowledgePoint', KnowledgePointSchema);