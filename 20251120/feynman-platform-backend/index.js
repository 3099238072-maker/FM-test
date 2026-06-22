// 引入所需模块
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet'); // 安全头部设置
const rateLimit = require('express-rate-limit'); // 请求速率限制
require('dotenv').config();

// 创建 Express 实例
const app = express();
const port = process.env.PORT || 3000;
const isDevelopment = process.env.NODE_ENV !== 'production';

// --- 安全配置 ---

// CORS配置
const corsOptions = {
    origin: isDevelopment 
        ? ['http://localhost:3000', 'http://localhost:5173', 'http://localhost:8080']
        : process.env.ALLOWED_ORIGINS?.split(',') || ['https://your-production-domain.com'],
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-auth-token'],
    credentials: true,
    optionsSuccessStatus: 200
};

// 请求速率限制
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15分钟
    max: 100, // 每个IP限制请求数
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: '请求过于频繁，请稍后再试' }
});

// --- 中间件 ---
// 安全头部
app.use(helmet());

// CORS
app.use(cors(corsOptions));

// JSON解析
app.use(express.json({ limit: '10mb' }));

// 速率限制（应用于所有请求）
app.use(limiter);

// 全局请求日志中间件（优化版）
app.use((req, res, next) => {
    // 记录请求开始时间用于计算响应时间
    const startTime = Date.now();
    const timestamp = new Date().toISOString();
    
    // 基本请求信息
    console.log(`📝 [${timestamp}] ${req.method} ${req.originalUrl}`);
    console.log(`🔗 客户端IP: ${req.ip}`);
    
    // 在开发环境下记录请求体（但过滤敏感信息）
    if (isDevelopment && req.body && Object.keys(req.body).length > 0) {
        const safeBody = { ...req.body };
        // 过滤敏感字段
        const sensitiveFields = ['password', 'token', 'secret', 'key'];
        sensitiveFields.forEach(field => {
            if (safeBody[field]) {
                safeBody[field] = '***HIDDEN***';
            }
        });
        console.log('📥 请求体:', safeBody);
    }
    
    // 监听响应完成事件
    res.on('finish', () => {
        const responseTime = Date.now() - startTime;
        const statusColor = res.statusCode >= 500 ? '🔴' : res.statusCode >= 400 ? '🟠' : '🟢';
        console.log(`${statusColor} [${timestamp}] 响应: ${res.statusCode} ${res.statusMessage} (${responseTime}ms)`);
    });
    
    next();
});

// --- 数据库连接 ---
// MongoDB连接选项（仅删除弃用参数，保留其余配置）
const mongooseOptions = {
    serverSelectionTimeoutMS: 30000,
    socketTimeoutMS: 45000,
    maxPoolSize: 10,
    autoIndex: isDevelopment, // 生产环境关闭自动索引
};

// 数据库连接函数
async function connectToDatabase() {
    let retries = 3;
    while (retries > 0) {
        try {
            // 优先使用环境变量，无则使用本地MongoDB（解决SRV解析失败问题）
            const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/feynman_platform';
            await mongoose.connect(mongoUri, mongooseOptions);
            console.log('✅ MongoDB连接成功！');
            return;
        } catch (err) {
            retries--;
            console.error(`❌ MongoDB连接失败 (${3 - retries}/3):`, err.message);
            if (retries > 0) {
                console.log(`⏱️  ${retries}秒后重试...`);
                await new Promise(resolve => setTimeout(resolve, 3000));
            } else {
                console.error('❌ 数据库连接重试失败，应用将在没有数据库连接的情况下启动');
            }
        }
    }
}

// 连接数据库
connectToDatabase();

// --- 路由 ---
// 基础测试接口
app.get('/', (req, res) => {
    res.send('后端服务启动成功！');
});

app.get('/user', (req, res) => {
    res.json({
        "name": "陈宁馨",
        "major": "软件工程",
        "timestamp": new Date().toISOString(),
        "status": "active"
    });
});

// API路由组
const apiRoutes = {
    users: require('./routes/users'),
    knowledgePoints: require('./routes/knowledgePoints'),
    audio: require('./routes/audio'),
    questions: require('./routes/questions'),
    ai: require('./routes/ai'),
    graph: require('./routes/graph')
};

// 应用路由
app.use('/api/users', apiRoutes.users);
app.use('/api/knowledge-points', apiRoutes.knowledgePoints);
app.use('/api/audio', apiRoutes.audio);
app.use('/api/questions', apiRoutes.questions);
app.use('/api/ai', apiRoutes.ai);
app.use('/api/graph', apiRoutes.graph);

// 直接访问路由支持
// 注册接口
app.post('/api/register', (req, res) => {
    try {
        const registerHandler = apiRoutes.users.stack.find(layer => 
            layer.route && layer.route.path === '/register' && layer.route.methods.post
        )?.handle;
        
        if (registerHandler) {
            registerHandler(req, res);
        } else {
            res.status(404).json({ 
                success: false, 
                message: '注册接口未找到',
                error: 'endpoint_not_found'
            });
        }
    } catch (error) {
        res.status(500).json({ 
            success: false, 
            message: '处理注册请求时出错',
            error: 'server_error'
        });
    }
});

// 登录接口
app.post('/api/login', (req, res) => {
    try {
        const loginHandler = apiRoutes.users.stack.find(layer => 
            layer.route && layer.route.path === '/login' && layer.route.methods.post
        )?.handle;
        
        if (loginHandler) {
            loginHandler(req, res);
        } else {
            res.status(404).json({ 
                success: false, 
                message: '登录接口未找到',
                error: 'endpoint_not_found'
            });
        }
    } catch (error) {
        res.status(500).json({ 
            success: false, 
            message: '处理登录请求时出错',
            error: 'server_error'
        });
    }
});

// 测试路由（增强版）
app.get('/api/test', (req, res) => {
    res.json({ 
        success: true,
        message: '测试接口正常工作',
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV || 'development',
        database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
        availableRoutes: [
            'GET /',
            'GET /user',
            'GET /api/test',
            'POST /api/register',
            'POST /api/login',
            'GET /api/knowledge-points',
            'POST /api/knowledge-points',
            'POST /api/audio/transcribe',
            'POST /api/ai/rag-qa'
        ]
    });
});

// --- 错误处理 ---
// 自定义404错误处理
app.use((req, res, next) => {
    const error = new Error('接口不存在');
    error.status = 404;
    next(error);
});

// 全局错误处理中间件
app.use((err, req, res, next) => {
    // 日志记录错误
    console.error('💥 服务器错误:', { 
        message: err.message,
        stack: isDevelopment ? err.stack : undefined,
        path: req.originalUrl,
        method: req.method,
        status: err.status || 500
    });
    
    // 构建错误响应
    const errorResponse = {
        success: false,
        message: err.status === 404 
            ? '请求的接口不存在' 
            : isDevelopment 
                ? err.message 
                : '服务器内部错误',
        error: err.status === 404 ? 'not_found' : 'server_error',
        timestamp: new Date().toISOString()
    };
    
    // 添加请求路径信息
    if (err.status === 404) {
        errorResponse.requestedUrl = req.originalUrl;
    }
    
    // 添加开发环境下的更多信息
    if (isDevelopment && err.status !== 404) {
        errorResponse.stack = err.stack;
    }
    
    res.status(err.status || 500).json(errorResponse);
});

// --- 服务启动 ---
// 启动服务
const server = app.listen(port, () => {
    console.log('========================================');
    console.log(`🚀 服务已启动，可访问 http://localhost:${port}`);
    console.log(`📊 环境: ${process.env.NODE_ENV || 'development'}`);
    console.log(`🔒 是否生产模式: ${!isDevelopment}`);
    console.log(`🗄️  数据库: ${process.env.MONGO_URI ? '已配置' : '使用默认连接'}`);
    console.log(`🌐 CORS: ${isDevelopment ? '开发环境配置' : '生产环境配置'}`);
    console.log('========================================');
});

// 优雅关闭处理
process.on('SIGTERM', () => {
    console.log('🛑 收到终止信号，正在关闭服务...');
    server.close(async () => {
        console.log('✅ 服务已关闭');
        if (mongoose.connection.readyState === 1) {
            await mongoose.connection.close();
            console.log('✅ 数据库连接已关闭');
        }
        process.exit(0);
    });
});

// 未捕获异常处理
process.on('uncaughtException', (error) => {
    console.error('💀 未捕获的异常:', error);
    process.exit(1);
});

// 未处理的Promise拒绝处理
process.on('unhandledRejection', (reason, promise) => {
    console.error('💀 未处理的Promise拒绝:', reason);
});