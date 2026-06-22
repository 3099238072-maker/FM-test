// routes/knowledgePoints.js
const { addKnowledgePointToStore, deleteKnowledgePointFromStore } = require('../services/vectorStoreService');
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const KnowledgePoint = require('../models/KnowledgePoint');

/**
 * 日志记录辅助函数
 */
const logAction = (action, userId, knowledgePointId = null, status = 'success') => {
    console.log(`📋 ${action} | 用户: ${userId} | 知识点ID: ${knowledgePointId || 'N/A'} | 状态: ${status}`);
};

/**
 * 错误处理辅助函数
 */
const handleError = (res, error, context, statusCode = 500) => {
    console.error(`❌ ${context} 失败:`, error);
    return res.status(statusCode).json({
        success: false,
        message: `处理知识点${context}时发生错误`,
        error: error.message || '未知错误',
        context: context
    });
};

/**
 * 1. 新增知识点（POST /api/knowledge-points）- 需登录
 */
router.post('/', auth, async (req, res) => {
    try {
        // 解构请求体数据
        const { title, content, status = 'draft', reviewList = false } = req.body;
        
        // 验证必填字段
        if (!title || !content) {
            return res.status(400).json({
                success: false,
                message: '标题和内容是必填字段',
                error: 'missing_required_fields'
            });
        }
        
        // 创建新的知识点
        const newKp = new KnowledgePoint({
            user: req.user.id,
            title,
            content,
            status,
            reviewList
        });
        
        // 保存到数据库
        const kp = await newKp.save();
        
        // 记录成功操作
        logAction('创建知识点', req.user.id, kp._id);
        
        // 异步调用，无需等待其完成即可返回响应给用户，提升体验
        addKnowledgePointToStore(kp);
        
        // 返回成功响应，确保日期字段为ISO字符串格式
        const responseKp = {
            ...kp._doc,
            createdAt: kp.createdAt.toISOString(),
            updatedAt: kp.updatedAt.toISOString()
        };
        res.status(201).json({
            success: true,
            message: '知识点创建成功',
            data: responseKp
        });
        
    } catch (error) {
        handleError(res, error, '创建');
    }
});

/**
 * 2. 查询当前用户所有知识点（GET /api/knowledge-points）- 需登录
 */
router.get('/', auth, async (req, res) => {
    try {
        // 获取查询参数
        const { status, limit = 50, page = 1 } = req.query;
        const query = { user: req.user.id };
        
        // 根据状态筛选（如果提供）
        if (status) {
            query.status = status;
        }
        
        // 计算分页参数
        const skip = (page - 1) * limit;
        
        // 查询知识点并排序（最新的在前）
        const kps = await KnowledgePoint
            .find(query)
            .sort({ createdAt: -1 })
            .limit(parseInt(limit))
            .skip(skip);
        
        // 获取总数
        const total = await KnowledgePoint.countDocuments(query);
        
        // 记录查询操作
        logAction('查询知识点列表', req.user.id);
        
        // 返回成功响应，确保日期字段为ISO字符串格式
        const responseKps = kps.map(kp => ({
            ...kp._doc,
            createdAt: kp.createdAt.toISOString(),
            updatedAt: kp.updatedAt.toISOString()
        }));
        res.json({
            success: true,
            message: '知识点列表获取成功',
            data: {
                knowledgePoints: responseKps,
                pagination: {
                    total,
                    page: parseInt(page),
                    limit: parseInt(limit),
                    pages: Math.ceil(total / limit)
                }
            }
        });
        
    } catch (error) {
        handleError(res, error, '查询');
    }
});

/**
 * 3. 查询单个知识点（GET /api/knowledge-points/:id）- 需登录
 */
router.get('/:id', auth, async (req, res) => {
    try {
        // 检查ID是否有效
        if (!req.params.id || req.params.id === 'undefined') {
            return res.status(400).json({
                success: false,
                message: '知识点ID不能为空',
                error: 'missing_id'
            });
        }
        
        // 查询知识点
        const kp = await KnowledgePoint.findById(req.params.id);
        
        // 检查是否存在
        if (!kp) {
            return res.status(404).json({
                success: false,
                message: '知识点不存在',
                error: 'not_found'
            });
        }
        
        // 检查权限（只能访问自己的知识点）
        if (kp.user.toString() !== req.user.id) {
            return res.status(401).json({
                success: false,
                message: '无权访问该知识点',
                error: 'unauthorized'
            });
        }
        
        // 记录查询操作
        logAction('查询单个知识点', req.user.id, req.params.id);
        
        // 返回成功响应，确保日期字段为ISO字符串格式
        const responseKp = {
            ...kp._doc,
            createdAt: kp.createdAt.toISOString(),
            updatedAt: kp.updatedAt.toISOString()
        };
        res.json({
            success: true,
            message: '知识点获取成功',
            data: responseKp
        });
        
    } catch (error) {
        // 处理无效的ID格式
        if (error.name === 'CastError') {
            return res.status(404).json({
                success: false,
                message: '无效的知识点ID',
                error: 'invalid_id'
            });
        }
        handleError(res, error, '查询');
    }
});

/**
 * 4. 更新知识点（PUT /api/knowledge-points/:id）- 需登录
 */
router.put('/:id', auth, async (req, res) => {
    try {
        // 检查ID是否有效
        if (!req.params.id || req.params.id === 'undefined') {
            return res.status(400).json({
                success: false,
                message: '知识点ID不能为空',
                error: 'missing_id'
            });
        }
        
        // 查询知识点
        let kp = await KnowledgePoint.findById(req.params.id);
        
        // 检查是否存在
        if (!kp) {
            return res.status(404).json({
                success: false,
                message: '知识点不存在',
                error: 'not_found'
            });
        }
        
        // 检查权限
        if (kp.user.toString() !== req.user.id) {
            return res.status(401).json({
                success: false,
                message: '无权修改该知识点',
                error: 'unauthorized'
            });
        }
        
        // 准备更新数据
        const updates = req.body;
        
        // 确保不允许修改用户ID
        if (updates.user) {
            delete updates.user;
        }
        
        // 获取更新前的内容用于比较
        const oldContent = kp.content;
        
        // 更新知识点
        kp = await KnowledgePoint.findByIdAndUpdate(
            req.params.id,
            { $set: updates },
            { new: true, runValidators: true }
        );
        
        // 当内容发生变化时，才重新索引
        if (kp.content !== oldContent) {
            addKnowledgePointToStore(kp);
        }
        
        // 记录更新操作
        logAction('更新知识点', req.user.id, req.params.id);
        
        // 返回成功响应，确保日期字段为ISO字符串格式
        const responseKp = {
            ...kp._doc,
            createdAt: kp.createdAt.toISOString(),
            updatedAt: kp.updatedAt.toISOString()
        };
        res.json({
            success: true,
            message: '知识点更新成功',
            data: responseKp
        });
        
    } catch (error) {
        if (error.name === 'CastError') {
            return res.status(404).json({
                success: false,
                message: '无效的知识点ID',
                error: 'invalid_id'
            });
        }
        handleError(res, error, '更新');
    }
});

/**
 * 5. 删除知识点（DELETE /api/knowledge-points/:id）- 需登录
 */
router.delete('/:id', auth, async (req, res) => {
    try {
        // 检查ID是否有效
        if (!req.params.id || req.params.id === 'undefined') {
            return res.status(400).json({
                success: false,
                message: '知识点ID不能为空',
                error: 'missing_id'
            });
        }
        
        // 查询知识点
        let kp = await KnowledgePoint.findById(req.params.id);
        
        // 检查是否存在
        if (!kp) {
            return res.status(404).json({
                success: false,
                message: '知识点不存在',
                error: 'not_found'
            });
        }
        
        // 检查权限
        if (kp.user.toString() !== req.user.id) {
            return res.status(401).json({
                success: false,
                message: '无权删除该知识点',
                error: 'unauthorized'
            });
        }
        
        // 删除知识点
        await KnowledgePoint.findByIdAndDelete(req.params.id);
        
        // 从向量存储中删除知识点
        await deleteKnowledgePointFromStore(req.params.id);
        
        // 记录删除操作
        logAction('删除知识点', req.user.id, req.params.id);
        
        // 返回成功响应
        res.json({
            success: true,
            message: '知识点删除成功',
            data: { id: req.params.id }
        });
        
    } catch (error) {
        if (error.name === 'CastError') {
            return res.status(404).json({
                success: false,
                message: '无效的知识点ID',
                error: 'invalid_id'
            });
        }
        handleError(res, error, '删除');
    }
});

module.exports = router;