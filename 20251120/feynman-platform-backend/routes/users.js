// routes/users.js
const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

// 用户注册接口
router.post('/register', async (req, res) => {
    console.log('=== 注册请求开始 ===');
    console.log('请求体:', JSON.stringify(req.body, null, 2));
    
    try {
        // 验证请求体
        if (!req.body || Object.keys(req.body).length === 0) {
            console.log('错误: 请求体为空');
            return res.status(400).json({ 
                error: '请求体不能为空',
                received: req.body 
            });
        }

        const { username, email, password } = req.body;

        // 检查必需字段
        if (!username || !email || !password) {
            console.log('错误: 缺少必需字段', { username, email, password: password ? '***' : undefined });
            return res.status(400).json({ 
                error: '缺少必需字段',
                required: ['username', 'email', 'password'],
                received: { username, email, password: password ? '***' : undefined }
            });
        }

        console.log('检查邮箱是否已存在...');
        // 检查邮箱是否已注册
        let existingUser = await User.findOne({ email });
        if (existingUser) {
            console.log('错误: 邮箱已存在', email);
            return res.status(400).json({ 
                error: '邮箱已被注册',
                field: 'email'
            });
        }

        console.log('检查用户名是否已存在...');
        // 检查用户名是否已注册
        existingUser = await User.findOne({ username });
        if (existingUser) {
            console.log('错误: 用户名已存在', username);
            return res.status(400).json({ 
                error: '用户名已被使用', 
                field: 'username'
            });
        }

        console.log('创建新用户...');
        // 创建新用户
        const user = new User({
            username,
            email,
            password // 明文密码，下一步加密
        });

        console.log('加密密码...');
        // 密码加密
        const salt = await bcrypt.genSalt(10);
        user.password = await bcrypt.hash(password, salt);

        console.log('保存用户到数据库...');
        // 保存到数据库
        await user.save();
        console.log('用户保存成功，ID:', user._id);

        // 检查 JWT_SECRET
        if (!process.env.JWT_SECRET) {
            console.log('错误: JWT_SECRET 未设置');
            return res.status(500).json({ 
                error: '服务器配置错误',
                message: 'JWT_SECRET 未配置'
            });
        }

        console.log('生成JWT令牌...');
        // 生成JWT
        const payload = {
            user: {
                id: user.id
            }
        };

        // 使用 Promise 方式代替回调
        const token = jwt.sign(
            payload,
            process.env.JWT_SECRET,
            { expiresIn: '5h' }
        );

        console.log('=== 注册成功 ===');
        res.status(201).json({
            message: '注册成功',
            token: token,
            user: {
                id: user._id,
                username: user.username,
                email: user.email,
                createdAt: user.createdAt
            }
        });

    } catch (err) {
        console.error('=== 注册错误详情 ===');
        console.error('错误名称:', err.name);
        console.error('错误信息:', err.message);
        console.error('错误堆栈:', err.stack);
        
        // 检查是否是验证错误
        if (err.name === 'ValidationError') {
            const errors = {};
            for (let field in err.errors) {
                errors[field] = err.errors[field].message;
            }
            console.error('验证错误详情:', errors);
            return res.status(400).json({
                error: '数据验证失败',
                details: errors
            });
        }
        
        // 检查是否是MongoDB连接错误
        if (err.name === 'MongoNetworkError' || err.name === 'MongoTimeoutError') {
            console.error('数据库连接错误');
            return res.status(503).json({
                error: '数据库连接失败',
                message: '请检查数据库连接'
            });
        }

        // 其他服务器错误
        console.error('服务器错误详情:', err);
        res.status(500).json({
            error: '服务器内部错误',
            message: process.env.NODE_ENV === 'development' ? err.message : '请稍后重试',
            ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
        });
    }
});

// 用户登录接口
router.post('/login', async (req, res) => {
    console.log('=== 登录请求开始 ===');
    console.log('请求体:', JSON.stringify(req.body, null, 2));
    
    try {
        const { email, password } = req.body;

        // 基本验证
        if (!email || !password) {
            return res.status(400).json({ 
                error: '邮箱和密码不能为空' 
            });
        }

        console.log('查找用户...');
        // 检查用户是否存在
        const user = await User.findOne({ email });
        if (!user) {
            console.log('错误: 用户不存在', email);
            return res.status(400).json({ 
                error: '邮箱或密码错误',
                message: '用户不存在，请先注册',
                field: 'email'
            });
        }

        console.log('验证密码...');
        // 验证密码
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            console.log('错误: 密码不匹配');
            return res.status(400).json({ 
                error: '邮箱或密码错误',
                message: '密码错误，请重新输入',
                field: 'password'
            });
        }

        // 检查 JWT_SECRET
        if (!process.env.JWT_SECRET) {
            return res.status(500).json({ 
                error: '服务器配置错误' 
            });
        }

        console.log('生成JWT令牌...');
        // 生成JWT
        const payload = {
            user: {
                id: user.id
            }
        };

        const token = jwt.sign(
            payload,
            process.env.JWT_SECRET,
            { expiresIn: '5h' }
        );

        console.log('=== 登录成功 ===');
        res.json({
            message: '登录成功',
            token: token,
            user: {
                id: user._id,
                username: user.username,
                email: user.email
            }
        });

    } catch (err) {
        console.error('登录错误:', err);
        res.status(500).json({
            error: '服务器内部错误',
            message: process.env.NODE_ENV === 'development' ? err.message : '请稍后重试'
        });
    }
});

// 获取当前用户信息（可选）
router.get('/me', async (req, res) => {
    try {
        // 这里需要中间件来验证token，暂时返回测试信息
        res.json({ 
            message: '用户信息接口',
            note: '需要实现JWT验证中间件'
        });
    } catch (err) {
        console.error('获取用户信息错误:', err);
        res.status(500).json({ error: '服务器错误' });
    }
});

module.exports = router;