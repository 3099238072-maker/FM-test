// routes/audio.js
const express = require('express');
const router = express.Router();
const multer = require('multer');
const auth = require('../middleware/auth');
const { transcribeAudio, answerWithRAG } = require('../controllers/baiduAiController');

/**
 * Multer配置 - 文件上传处理
 * 使用内存存储，适合临时中转给百度AI处理的场景
 */
const upload = multer({
    storage: multer.memoryStorage(),
    // 限制文件大小为10MB（与控制器中的限制保持一致）
    limits: {
        fileSize: 10 * 1024 * 1024 // 10MB
    },
    // 可选的文件过滤器，可以在这里先做初步的格式检查
    fileFilter: (req, file, cb) => {
        // 只接受WAV格式的音频文件
        if (!file.mimetype.includes('audio/wav') && !file.mimetype.includes('audio/x-wav')) {
            return cb(new Error('只支持WAV格式的音频文件'), false);
        }
        cb(null, true);
    }
});

/**
 * 请求日志中间件
 * 记录API调用信息，便于调试和监控
 */
const requestLogger = (req, res, next) => {
    console.log(`📤 收到音频转录请求: ${req.method} ${req.originalUrl}`);
    console.log(`👤 用户ID: ${req.user ? req.user.id : '未认证'}`);
    
    // 记录响应信息
    const originalSend = res.send;
    res.send = function(body) {
        console.log(`📥 音频转录响应: 状态码 ${res.statusCode}`);
        return originalSend.call(this, body);
    };
    
    next();
};

/**
 * 错误处理中间件
 * 捕获和处理路由中的错误
 */
const errorHandler = (err, req, res, next) => {
    // 处理Multer文件上传错误
    if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({
                success: false,
                message: '文件大小超过限制，请上传小于10MB的音频文件',
                error: 'file_too_large'
            });
        }
        return res.status(400).json({
            success: false,
            message: '文件上传过程中发生错误',
            error: 'upload_error',
            details: err.message
        });
    }
    
    // 处理文件格式错误
    if (err.message && err.message.includes('只支持WAV格式')) {
        return res.status(400).json({
            success: false,
            message: '不支持的音频格式，请上传WAV文件',
            error: 'unsupported_format'
        });
    }
    
    // 其他错误
    next(err);
};

/**
 * @route   POST /api/audio/transcribe
 * @desc    上传音频并进行百度AI语音识别
 * @access  Private (需要认证)
 * @body    {FormData} 包含名为'audio'的WAV音频文件
 * @returns {Object} 识别结果或错误信息
 */
router.post(
    '/transcribe',
    auth,              // 用户认证中间件
    requestLogger,     // 请求日志中间件
    upload.single('audio'), // 单文件上传处理，字段名必须为'audio'
    transcribeAudio,   // 音频转录控制器
    errorHandler       // 错误处理中间件
);

module.exports = router;