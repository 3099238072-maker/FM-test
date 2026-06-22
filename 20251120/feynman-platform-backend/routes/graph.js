// routes/graph.js
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const KnowledgePoint = require('../models/KnowledgePoint');

// @route   GET /api/graph/knowledge-map
// @desc    获取知识图谱数据
// @access  Private
router.get('/knowledge-map', auth, async (req, res) => {
    try {
        // 获取当前用户的所有知识点
        const kps = await KnowledgePoint.find({ user: req.user.id });

        if (kps.length === 0) {
            return res.json({ nodes: [], links: [] });
        }

        // 生成节点列表
        const nodes = kps.map(kp => ({
            id: kp._id.toString(),
            name: kp.title,
            value: kp.content.substring(0, 100), // 截取部分内容作为提示
            symbolSize: 20 + Math.min(kp.content.length / 50, 30), // 根据内容长度调整节点大小
        }));

        // 生成边列表
        const links = [];
        const kpTitleMap = new Map(kps.map(kp => [kp.title, kp._id.toString()]));

        // 遍历所有知识点，查找内容中包含其他知识点标题的关系
        for (const sourceKp of kps) {
            for (const targetTitle of kpTitleMap.keys()) {
                if (sourceKp.title === targetTitle) continue; // 跳过自身
                if (sourceKp.content.includes(targetTitle)) {
                    links.push({
                        source: sourceKp._id.toString(),
                        target: kpTitleMap.get(targetTitle),
                        label: { show: true, formatter: '引用' }
                    });
                }
            }
        }

        // 返回符合ECharts要求的数据格式
        res.json({ nodes, links });

    } catch (error) {
        console.error('Error generating knowledge graph:', error);
        res.status(500).send('Server Error');
    }
});

module.exports = router;