// models/User.js（正确的模型文件，放在models文件夹下）
const mongoose = require('mongoose');

// 定义用户表结构（字段：username、email、password，自动加时间戳）
const UserSchema = new mongoose.Schema({
    username: { 
        type: String, 
        required: true, 
        unique: true    
    },
    email: { 
        type: String, 
        required: true, 
        unique: true    
    },
    password: { 
        type: String, 
        required: true  
    },
}, { 
    timestamps: true  // 自动添加 createdAt、updatedAt 字段
});

// 导出模型（供routes/users.js使用）
module.exports = mongoose.model('User', UserSchema);