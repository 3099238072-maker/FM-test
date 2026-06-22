// routes/ai.js
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { answerWithRAG } = require('../controllers/baiduAiController');

/**
 * 请求日志中间件
 * 记录API调用信息，便于调试和监控
 */
const requestLogger = (req, res, next) => {
    console.log(`📤 收到AI问答请求: ${req.method} ${req.originalUrl}`);
    console.log(`👤 用户ID: ${req.user ? req.user.id : '未认证'}`);
    next();
};

/**
 * @route   POST /api/ai/rag-qa
 * @desc    使用RAG技术回答用户问题
 * @access  Private (需要认证)
 * @body    {Object} { question: "用户的问题" }
 * @returns {Object} { answer: "AI的回答" }
 */
router.post(
    '/rag-qa',
    auth,              // 用户认证中间件
    requestLogger,     // 请求日志中间件
    answerWithRAG      // RAG问答控制器
);

module.exports = router;