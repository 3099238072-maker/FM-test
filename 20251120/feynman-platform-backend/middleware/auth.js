// middleware/auth.js
const jwt = require('jsonwebtoken');

// 简单的token黑名单 - 生产环境建议使用Redis等持久化存储
// 用于存储已注销/已撤销的token
const tokenBlacklist = new Set();

/**
 * 用户认证中间件
 * 验证JWT token并将用户信息添加到请求对象
 */
module.exports = function(req, res, next) {
    try {
        // 1. 获取客户端IP地址用于安全审计
        const clientIP = req.ip || req.connection.remoteAddress;
        
        // 2. 从多种可能的header中获取token
        const token = req.header('x-auth-token') || 
                      req.header('Authorization')?.replace('Bearer ', '') ||
                      req.header('authorization')?.replace('Bearer ', '');

        // 3. 检查是否有token
        if (!token) {
            console.warn(`🔒 认证失败: 未提供token | IP: ${clientIP}`);
            return res.status(401).json({
                success: false,
                message: '未提供认证令牌',
                error: 'no_token_provided'
            });
        }

        // 4. 检查token是否在黑名单中
        if (tokenBlacklist.has(token)) {
            console.warn(`🔒 认证失败: token已被注销 | IP: ${clientIP}`);
            return res.status(401).json({
                success: false,
                message: '认证令牌已失效',
                error: 'token_revoked'
            });
        }

        // 5. 检查JWT_SECRET是否存在
        if (!process.env.JWT_SECRET) {
            console.error('❌ 服务器配置错误: JWT_SECRET 未配置');
            return res.status(500).json({
                success: false,
                message: '服务器内部配置错误',
                error: 'server_configuration_error'
            });
        }

        // 6. 验证token
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        // 7. 检查必要的用户信息是否存在
        if (!decoded.user || !decoded.user.id) {
            console.warn(`🔒 认证失败: token缺少用户信息 | IP: ${clientIP}`);
            return res.status(401).json({
                success: false,
                message: '无效的认证令牌',
                error: 'invalid_token_structure'
            });
        }
        
        // 8. 将用户信息添加到请求对象
        req.user = decoded.user;
        
        // 9. 记录认证成功信息
        console.log(`✅ 用户认证成功: ${decoded.user.id} | IP: ${clientIP} | 路径: ${req.originalUrl}`);
        
        // 10. 继续处理请求
        next();
    } catch (err) {
        // 11. 错误处理
        const clientIP = req.ip || req.connection.remoteAddress;
        console.error(`❌ Token验证失败 | IP: ${clientIP} | 错误: ${err.name} | 消息: ${err.message}`);
        
        // 根据错误类型返回不同的错误信息
        if (err.name === 'JsonWebTokenError') {
            return res.status(401).json({
                success: false,
                message: '无效的认证令牌',
                error: 'invalid_token'
            });
        } else if (err.name === 'TokenExpiredError') {
            return res.status(401).json({
                success: false,
                message: '认证令牌已过期',
                error: 'token_expired',
                details: {
                    expiredAt: err.expiredAt.toISOString()
                }
            });
        } else if (err.name === 'NotBeforeError') {
            return res.status(401).json({
                success: false,
                message: '认证令牌尚未生效',
                error: 'token_not_active',
                details: {
                    date: err.date.toISOString()
                }
            });
        } else {
            return res.status(401).json({
                success: false,
                message: '认证失败',
                error: 'authentication_failed'
            });
        }
    }
};

/**
 * 将token添加到黑名单（用于用户登出或token撤销）
 * 注意：生产环境建议使用Redis等持久化存储
 */
module.exports.addToBlacklist = function(token) {
    tokenBlacklist.add(token);
    console.log(`📝 Token已添加到黑名单`);
};

/**
 * 从黑名单中移除token
 * 注意：生产环境建议使用Redis等持久化存储
 */
module.exports.removeFromBlacklist = function(token) {
    tokenBlacklist.delete(token);
    console.log(`📝 Token已从黑名单中移除`);
};