// src/pages/GraphPage.jsx
import { useEffect, useState, useRef } from 'react';
import apiClient from '../api/axios';
import ReactECharts from 'echarts-for-react';
import { useNavigate } from 'react-router-dom';

// 添加CSS动画样式
const style = document.createElement('style');
style.textContent = `
    @keyframes nebulaFlow {
        0% { transform: translateX(0px) translateY(0px); }
        50% { transform: translateX(50px) translateY(30px); }
        100% { transform: translateX(-20px) translateY(-40px); }
    }
    
    @keyframes starPulse {
        0% { box-shadow: 0 0 40px rgba(255, 255, 255, 0.8); }
        50% { box-shadow: 0 0 80px rgba(255, 255, 255, 1); }
        100% { box-shadow: 0 0 40px rgba(255, 255, 255, 0.8); }
    }
    
    @keyframes neuralPulse {
        0% { background-position: 0% 0%; }
        100% { background-position: 100% 100%; }
    }
    
    /* 星星渐变消失动画 - 缓慢淡入淡出 */
    @keyframes starFade {
        0% { opacity: 0.3; transform: scale(1); }
        50% { opacity: 0.8; transform: scale(1.05); }
        100% { opacity: 0.3; transform: scale(1); }
    }
    
    /* 新激活知识点的提示闪烁动画 */
    @keyframes newNodePulse {
        0% { box-shadow: 0 0 15px rgba(50, 150, 255, 0.5); }
        50% { box-shadow: 0 0 30px rgba(50, 150, 255, 0.8); }
        100% { box-shadow: 0 0 15px rgba(50, 150, 255, 0.5); }
    }
    
    /* 菜单淡入动画 */
    @keyframes fadeIn {
        from { opacity: 0; transform: translateY(-10px); }
        to { opacity: 1; transform: translateY(0); }
    }
    
    /* 旋转加载动画 */
    @keyframes spin {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
    }
    
    /* 按钮点击动画 */
    @keyframes buttonClick {
        0% { transform: scale(1); }
        50% { transform: scale(0.95); }
        100% { transform: scale(1); }
    }
`;
document.head.appendChild(style);

function GraphPage() {
    const [option, setOption] = useState({});
    const [loading, setLoading] = useState(true);
    const [chartInstance, setChartInstance] = useState(null);
    const [hoveredNodeId, setHoveredNodeId] = useState(null);
    const navigate = useNavigate();
    
    // 添加鼠标悬停状态管理
    const [isHoveringNode, setIsHoveringNode] = useState(false);
    
    // 星空背景更新状态
    const [starsKey, setStarsKey] = useState(0);
    
    // 菜单状态管理
    const [menuVisible, setMenuVisible] = useState(false);
    const [menuPosition, setMenuPosition] = useState({ x: 0, y: 0 });
    const [selectedNode, setSelectedNode] = useState(null);
    const [showTooltip, setShowTooltip] = useState(false);
    const [tooltipPosition, setTooltipPosition] = useState({ x: 0, y: 0 });
    const [tooltipNode, setTooltipNode] = useState(null);
    
    // 使用ref来追踪菜单状态
    const menuRef = useRef(null);

    const loadReviewedPoints = () => {
        try {
            return JSON.parse(localStorage.getItem('reviewedKnowledgePoints') || '[]');
        } catch (error) {
            console.error('解析localStorage数据失败:', error);
            return [];
        }
    };

    const updateChartNodes = () => {
        if (!chartInstance) return;
        
        const currentOption = chartInstance.getOption();
        const reviewedPoints = loadReviewedPoints();
        
        const updatedNodes = currentOption.series[0].data.map(node => ({
            ...node,
            isCorrectlyAnswered: reviewedPoints.includes(node.id) || reviewedPoints.includes(node._id)
        }));
        
        // 仅更新data，减少重绘
        chartInstance.setOption({
            series: [
                {
                    data: updatedNodes
                }
            ]
        });
        
        setOption(prevOption => ({
            ...prevOption,
            series: [
                {
                    ...prevOption.series[0],
                    data: updatedNodes
                }
            ]
        }));
    };

    // 定期更新星空背景（几秒钟变换一次）
    useEffect(() => {
        const interval = setInterval(() => {
            setStarsKey(prev => prev + 1);
        }, 5000); // 每5秒变换一次
        
        return () => clearInterval(interval);
    }, []);
    
    // 点击外部关闭菜单 - 使用更可靠的mousedown事件
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (menuVisible && menuRef.current && !menuRef.current.contains(event.target)) {
                // 检查是否点击了图表区域
                const chartContainer = document.querySelector('.echarts-for-react');
                if (!chartContainer || !chartContainer.contains(event.target)) {
                    setMenuVisible(false);
                    setSelectedNode(null);
                }
            }
        };
        
        // 使用mousedown而不是click，避免冒泡问题
        document.addEventListener('mousedown', handleClickOutside);
        
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [menuVisible]);
    
    useEffect(() => {
        const fetchData = async () => {
            try {
                const response = await apiClient.get('/graph/knowledge-map');
                const graphData = response.data;

                // 保留后端返回的颜色，没有则用默认色
                const nodesWithStatus = graphData.nodes.map(node => ({
                    ...node,
                    isCorrectlyAnswered: false,
                    // 优先使用后端返回的颜色，没有则用默认色
                    originalColor: node.originalColor || node.color || '#409EFF'
                }));
                
                const reviewedPoints = loadReviewedPoints();
                const nodesWithReviewStatus = nodesWithStatus.map(node => ({
                    ...node,
                    isCorrectlyAnswered: reviewedPoints.includes(node.id) || reviewedPoints.includes(node._id)
                }));

                const chartOption = {
                    tooltip: {
                        formatter: '{b}: {c}'
                    },
                    series: [
                        {
                            type: 'graph',
                            layout: 'force',
                            data: nodesWithReviewStatus,
                            links: graphData.links,
                            roam: true,
                            draggable: true,
                            label: {
                                show: true,
                                position: 'right',
                                formatter: '{b}'
                            },
                            force: {
                                repulsion: 100,
                                edgeLength: 50
                            },
                            emphasis: {
                                focus: 'adjacency',
                                lineStyle: {
                                    width: 10
                                }
                            },
                            itemStyle: {
                                color: function(params) {
                                    return params.data.isCorrectlyAnswered ? '#faad14' : params.data.originalColor;
                                }
                            }
                        }
                    ]
                };
                setOption(chartOption);
                setLoading(false);
            } catch (error) {
                console.error('获取图谱数据失败', error);
                setLoading(false);
            }
        };
        fetchData();
        
        // 使用通用的更新函数
        const updateChartData = () => {
            updateChartNodes();
        };
        
        const handleStorageChange = (e) => {
            if (e.key === 'reviewedKnowledgePoints') {
                updateChartData();
            }
        };
        
        window.addEventListener('storage', handleStorageChange);
        
        return () => {
            window.removeEventListener('storage', handleStorageChange);
        };
    }, []);

    const onChartReady = (instance) => {
        setChartInstance(instance);
        console.log('图表实例已加载:', instance);
    };

    const restoreAllNodeStyles = () => {
        if (!chartInstance) return;

        const currentOption = chartInstance.getOption();
        // 直接修改数据，保留原有的函数和配置
        const updatedNodes = currentOption.series[0].data.map(node => ({
            ...node,
            isCorrectlyAnswered: false
        }));

        // 仅更新data，不修改其他配置（减少重绘）
        chartInstance.setOption({
            series: [{ data: updatedNodes }]
        });

        // 更新本地state
        setOption(prev => ({
            ...prev,
            series: [{ ...prev.series[0], data: updatedNodes }]
        }));

        localStorage.setItem('reviewedKnowledgePoints', '[]');
        // 主动调用更新函数（解决当前标签页监听问题）
        updateChartNodes();
        
        // 添加动画效果
        const button = document.querySelector('.restore-all-button');
        if (button) {
            button.style.animation = 'buttonClick 0.3s ease';
            setTimeout(() => {
                button.style.animation = '';
            }, 300);
        }
    };

    const restoreSingleNodeStyle = (nodeId) => {
        if (!chartInstance) return;

        const currentOption = chartInstance.getOption();
        const updatedNodes = currentOption.series[0].data.map(node => 
            node.id === nodeId ? { ...node, isCorrectlyAnswered: false } : node
        );

        chartInstance.setOption({ series: [{ data: updatedNodes }] });
        setOption(prev => ({
            ...prev,
            series: [{ ...prev.series[0], data: updatedNodes }]
        }));

        setHoveredNodeId(null);

        const reviewedPoints = loadReviewedPoints();
        const updatedReviewedPoints = reviewedPoints.filter(id => id !== nodeId);
        localStorage.setItem('reviewedKnowledgePoints', JSON.stringify(updatedReviewedPoints));
        // 主动调用更新函数（解决当前标签页监听问题）
        updateChartNodes();
    };

    // 简化的点击事件处理 - 直接使用鼠标坐标
    const onChartClick = (params) => {
        console.log('图表点击事件触发:', params);
        
        // 检查是否点击了节点
        if (params.componentType === 'series' && params.dataType === 'node' && params.data) {
            console.log('点击了节点:', params.data.name);
            
            // 立即设置选中的节点
            setSelectedNode(params.data);
            
            // 使用鼠标点击的坐标
            if (params.event && params.event.event) {
                const clientX = params.event.event.clientX;
                const clientY = params.event.event.clientY;
                
                console.log('鼠标位置:', { clientX, clientY });
                
                // 设置菜单位置（稍微偏移，避免被鼠标遮挡）
                setMenuPosition({ 
                    x: clientX + 10, 
                    y: clientY + 10 
                });
                
                // 显示菜单
                setMenuVisible(true);
                console.log('菜单已显示');
            }
        }
    };
    
    // 关闭菜单
    const closeMenu = () => {
        setMenuVisible(false);
        setSelectedNode(null);
    };
    
    // 菜单项点击处理 - 移除AI按钮，添加移出已复习功能
    const handleMenuItemClick = (action) => {
        if (!selectedNode) return;
        
        console.log(`点击菜单项: ${action}, 节点ID: ${selectedNode.id}`);
        
        switch (action) {
            case 'test':
                navigate(`/quiz/${selectedNode.id}`);
                break;
            case 'edit':
                navigate(`/kp/edit/${selectedNode.id}`);
                break;
            case 'restore':
                // 移出已复习状态
                restoreSingleNodeStyle(selectedNode.id);
                // 关闭菜单
                closeMenu();
                break;
            default:
                break;
        }
        
        closeMenu();
    };

    const getRestoreButtonPosition = () => {
        if (!chartInstance || !hoveredNodeId) return { display: 'none' };

        try {
            const currentOption = chartInstance.getOption();
            const node = currentOption.series[0].data.find(n => n.id === hoveredNodeId);
            if (!node || !node.x || !node.y) return { display: 'none' };

            const chartDom = chartInstance.getDom();
            const chartRect = chartDom.getBoundingClientRect();

            // 使用series坐标系进行坐标转换（graph图没有grid坐标系）
            const point = chartInstance.convertToPixel({ seriesIndex: 0 }, [node.x, node.y]);
            if (!point) return { display: 'none' };

            return {
                position: 'absolute',
                left: `${chartRect.left + point[0] + 10}px`, // +10 避免按钮与节点重叠
                top: `${chartRect.top + point[1] - 10}px`,
                zIndex: 1000,
                display: 'block'
            };
        } catch (error) {
            console.error('计算还原按钮位置失败:', error);
            return { display: 'none' };
        }
    };

    // 调试：手动显示菜单
    const showTestMenu = () => {
        setSelectedNode({
            id: 'test-1',
            name: '测试节点',
            description: '这是一个测试节点'
        });
        setMenuPosition({ x: 100, y: 100 });
        setMenuVisible(true);
        console.log('测试菜单已显示');
    };

    if (loading) {
        return (
            <div style={{ 
                display: 'flex', 
                justifyContent: 'center', 
                alignItems: 'center', 
                height: '100vh',
                background: 'linear-gradient(135deg, #0B0D1A 0%, #1A1E3B 50%, #2D2A4F 100%)',
                color: '#D6C0EE',
                fontSize: '20px',
                fontWeight: '600',
                position: 'relative',
                overflow: 'hidden'
            }}>
                {/* 宇宙深空加载背景 */}
                <div style={{ 
                    position: 'absolute', 
                    top: 0, 
                    left: 0, 
                    right: 0, 
                    bottom: 0, 
                    backgroundImage: `
                        radial-gradient(ellipse at 20% 30%, rgba(120, 50, 255, 0.15) 0%, transparent 50%),
                        radial-gradient(ellipse at 80% 70%, rgba(50, 150, 255, 0.15) 0%, transparent 50%),
                        /* 随机大小的星星 */
                        radial-gradient(circle at ${Math.random()*100}% ${Math.random()*100}%, rgba(255, 255, 255, 0.8) 0%, transparent ${(Math.random() * 1.5 + 0.5)}px),
                        radial-gradient(circle at ${Math.random()*100}% ${Math.random()*100}%, rgba(255, 255, 255, 0.7) 0%, transparent ${(Math.random() * 1.5 + 0.5)}px),
                        radial-gradient(circle at ${Math.random()*100}% ${Math.random()*100}%, rgba(255, 255, 255, 0.6) 0%, transparent ${(Math.random() * 1.5 + 0.5)}px),
                        radial-gradient(circle at ${Math.random()*100}% ${Math.random()*100}%, rgba(255, 255, 255, 0.5) 0%, transparent ${(Math.random() * 1.5 + 0.5)}px)
                    `,
                    backgroundSize: '100% 100%, 100% 100%, 60px 60px, 70px 70px, 80px 80px, 90px 90px',
                    opacity: 0.8, 
                    animation: 'nebulaFlow 200s ease-in-out infinite alternate'
                }}></div>
                
                <div style={{ textAlign: 'center', position: 'relative', zIndex: 1 }}>
                    <div style={{ 
                        width: '60px', 
                        height: '60px', 
                        margin: '0 auto 20px',
                        border: '3px solid rgba(192, 174, 214, 0.3)',
                        borderTop: '3px solid #C0AED6',
                        borderRadius: '50%',
                        animation: 'spin 1s linear infinite',
                        boxShadow: '0 0 20px rgba(192, 174, 214, 0.5)'
                    }}></div>
                    正在构建知识星空...
                </div>
            </div>
        );
    }

    return (
        <div style={{ padding: '5px 14px', background: 'linear-gradient(135deg, #0B0D1A 0%, #1A1E3B 100%)', minHeight: '100vh', position: 'relative', overflow: 'hidden' }}>
            {/* 星空闪点背景 - 2D效果 */}
            <div key={starsKey} style={{ 
                position: 'absolute', 
                top: 0, 
                left: 0, 
                right: 0, 
                bottom: 0, 
                backgroundImage: `
                    /* 蓝色星云效果 */
                    radial-gradient(ellipse at 30% 40%, rgba(50, 150, 255, 0.1) 0%, transparent 50%),
                    radial-gradient(ellipse at 70% 60%, rgba(50, 150, 255, 0.08) 0%, transparent 50%),
                    /* 基础星光 - 保持稳定微光 */
                    radial-gradient(circle at ${Math.random()*100}% ${Math.random()*100}%, rgba(255, 255, 255, 0.6) 0%, transparent ${(Math.random() * 2 + 1)}px),
                    radial-gradient(circle at ${Math.random()*100}% ${Math.random()*100}%, rgba(255, 255, 255, 0.5) 0%, transparent ${(Math.random() * 2 + 1)}px),
                    radial-gradient(circle at ${Math.random()*100}% ${Math.random()*100}%, rgba(255, 255, 255, 0.4) 0%, transparent ${(Math.random() * 2 + 1)}px),
                    /* 更大的亮星 */
                    radial-gradient(circle at ${Math.random()*100}% ${Math.random()*100}%, rgba(255, 255, 255, 0.7) 0%, transparent ${(Math.random() * 3 + 1.5)}px)
                `,
                backgroundSize: '100% 100%, 100% 100%, 100px 100px, 120px 120px, 140px 140px, 180px 180px',
                opacity: 1, 
                zIndex: 1,
                // 星星渐变消失动画
                animation: 'starFade 8s ease-in-out infinite'
            }}></div>
            
            {/* 顶部标题区域 - 压缩高度 */}
            <div style={{ textAlign: 'center', marginBottom: '10px', padding: '8px 12px', background: 'rgba(26, 30, 59, 0.7)', borderRadius: 16, border: '1px solid rgba(192, 174, 214, 0.3)', boxShadow: '0 0 20px rgba(192, 174, 214, 0.2)', position: 'relative', zIndex: 2 }}>
                <h1 style={{ background: 'linear-gradient(135deg, #D6C0EE 0%, #C0AED6 50%, #AED6FF 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', fontSize: 28, fontWeight: 800, marginBottom: 4, textShadow: '0 0 20px rgba(192, 174, 214, 0.5)' }}>
                    知识星空图
                </h1>
                <p style={{ color: 'rgba(192, 174, 214, 0.8)', fontSize: 12, margin: 0, letterSpacing: 0.5 }}>
                    探索知识宇宙，连接智慧星辰
                </p>
            </div>
            
            <div style={{ marginBottom: '10px', textAlign: 'center', position: 'relative', zIndex: 2 }}>
                <button 
                    onClick={restoreAllNodeStyles}
                    className="restore-all-button"
                    style={{
                        padding: '8px 18px',
                        backgroundColor: 'rgba(26, 30, 59, 0.8)',
                        color: '#D6C0EE',
                        border: '2px solid rgba(192, 174, 214, 0.4)',
                        borderRadius: '10px',
                        cursor: 'pointer',
                        fontSize: '12px',
                        fontWeight: '600',
                        boxShadow: '0 0 15px rgba(192, 174, 214, 0.3)',
                        transition: 'all 0.3s ease',
                        margin: '0 4px'
                    }}
                    onMouseEnter={(e) => {
                        e.target.style.backgroundColor = 'rgba(45, 42, 79, 0.9)';
                        e.target.style.borderColor = 'rgba(192, 174, 214, 0.7)';
                        e.target.style.boxShadow = '0 0 25px rgba(192, 174, 214, 0.5)';
                    }}
                    onMouseLeave={(e) => {
                        e.target.style.backgroundColor = 'rgba(26, 30, 59, 0.8)';
                        e.target.style.borderColor = 'rgba(192, 174, 214, 0.4)';
                        e.target.style.boxShadow = '0 0 15px rgba(192, 174, 214, 0.3)';
                    }}
                >
                    重置星图（全部恢复）
                </button>
                
                {/* 测试按钮 - 点击显示菜单 */}
                <button 
                    onClick={showTestMenu}
                    style={{
                        padding: '8px 18px',
                        backgroundColor: 'rgba(239, 68, 68, 0.8)',
                        color: 'white',
                        border: '2px solid rgba(239, 68, 68, 0.4)',
                        borderRadius: '10px',
                        cursor: 'pointer',
                        fontSize: '12px',
                        fontWeight: '600',
                        boxShadow: '0 0 15px rgba(239, 68, 68, 0.3)',
                        transition: 'all 0.3s ease',
                        margin: '0 4px'
                    }}
                >
                    测试菜单
                </button>
            </div>

            {/* 扩展图表容器高度，减少顶部空白 */}
            <div style={{ 
                position: 'relative', 
                height: '88vh', 
                width: '100%',
                background: 'rgba(26, 30, 59, 0.6)',
                borderRadius: '16px',
                border: '1px solid rgba(192, 174, 214, 0.3)',
                overflow: 'hidden',
                boxShadow: '0 0 30px rgba(192, 174, 214, 0.3)',
                zIndex: 2
            }}>
                {/* 星空背景装饰 - 稀疏分布淡粉紫和浅蓝微光粒子 */}
                <div style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    backgroundImage: `radial-gradient(circle at ${Math.random()*100}% ${Math.random()*100}%, rgba(192, 174, 214, 0.9) 0%, transparent 1px), radial-gradient(circle at ${Math.random()*100}% ${Math.random()*100}%, rgba(174, 214, 255, 0.9) 0%, transparent 1px), radial-gradient(circle at ${Math.random()*100}% ${Math.random()*100}%, rgba(192, 174, 214, 0.7) 0%, transparent 1px)`,
                    backgroundSize: '40px 40px, 60px 60px, 80px 80px',
                    opacity: 0.4,
                    zIndex: 1
                }}></div>
                
                <ReactECharts
                    option={{
                        ...option,
                        backgroundColor: 'transparent',
                        tooltip: {
                            ...option.tooltip,
                            backgroundColor: 'rgba(26, 30, 59, 0.95)',
                            borderColor: 'rgba(192, 174, 214, 0.5)',
                            textStyle: { color: '#D6C0EE' },
                            borderWidth: 1,
                            borderRadius: 12,
                            boxShadow: '0 0 20px rgba(192, 174, 214, 0.5)'
                        },
                        series: option.series.map((series, seriesIndex) => {
                            // 简化节点数据，移除中央恒星标记
                            const updatedData = series.data.map((node, index) => ({
                                ...node,
                                // 移除所有特殊符号（如果有）
                                name: node.name.replace(/[☀️🌟✨⭐]/g, '')
                            }));

                            return {
                                ...series,
                                data: updatedData,
                                // 基础布局，让节点分布更均匀
                                force: {
                                    ...series.force,
                                    repulsion: 120,
                                    edgeLength: 70,
                                    gravity: 0.05,
                                    center: ['50%', '50%']
                                },
                                // 节点样式 - 统一圆形
                                symbol: 'circle',
                                // 节点大小 - 基于复习状态，增加尺寸便于点击
                                symbolSize: function(params) {
                                    if (!params.data) return 40;
                                    // 复习过的节点稍大
                                    return params.data.isCorrectlyAnswered ? 48 : 40;
                                },
                                // 星轨连线 - 半透明蓝色
                                lineStyle: {
                                    ...series.lineStyle,
                                    color: 'rgba(50, 150, 255, 0.5)',
                                    width: 1.5,
                                    type: 'solid',
                                    shadowColor: 'rgba(50, 150, 255, 0.8)',
                                    shadowBlur: 8,
                                    opacity: 0.7,
                                    emphasis: {
                                        color: 'rgba(80, 180, 255, 0.9)',
                                        width: 3,
                                        shadowBlur: 15
                                    }
                                },
                                emphasis: {
                                    ...series.emphasis,
                                    focus: 'adjacency',
                                    lineStyle: {
                                        ...series.emphasis.lineStyle,
                                        color: 'rgba(80, 180, 255, 0.9)',
                                        width: 3,
                                        shadowBlur: 15
                                    },
                                    itemStyle: {
                                        ...series.emphasis.itemStyle,
                                        shadowBlur: 40, // 增加阴影模糊度
                                        shadowColor: function(params) {
                                            if (!params.data) return 'rgba(50, 150, 255, 0.8)';
                                            return params.data.isCorrectlyAnswered ? 'rgba(255, 165, 0, 0.9)' : 'rgba(50, 150, 255, 0.9)';
                                        },
                                        borderWidth: 3, // 增加边框宽度
                                        borderColor: function(params) {
                                            if (!params.data) return 'rgba(255, 255, 255, 0.8)';
                                            return params.data.isCorrectlyAnswered ? 'rgba(255, 165, 0, 1)' : 'rgba(50, 150, 255, 1)';
                                        },
                                        // 悬停时增加节点大小
                                        scale: 1.3
                                    },
                                    label: {
                                        fontSize: 16, // 增加标签字体大小
                                        fontWeight: 'bold', // 加粗标签
                                        textStyle: {
                                            color: '#ffffff',
                                            shadowColor: 'rgba(0, 0, 0, 0.8)',
                                            shadowBlur: 10
                                        }
                                    }
                                },
                                // 节点样式 - 两种颜色（蓝色/橙色）
                                itemStyle: {
                                    ...series.itemStyle,
                                    color: function(params) {
                                        if (!params.data) return '#3296FF';
                                        // 复习过的节点用橙色，否则用蓝色
                                        return params.data.isCorrectlyAnswered ? '#FFA500' : '#3296FF';
                                    },
                                    // 发光光晕效果
                                    shadowBlur: 25,
                                    shadowColor: function(params) {
                                        if (!params.data) return 'rgba(50, 150, 255, 0.7)';
                                        // 对应节点颜色的光晕
                                        return params.data.isCorrectlyAnswered ? 'rgba(255, 165, 0, 0.7)' : 'rgba(50, 150, 255, 0.7)';
                                    },
                                    borderWidth: 2, // 增加边框宽度
                                    borderColor: function(params) {
                                        if (!params.data) return 'rgba(255, 255, 255, 0.5)';
                                        // 复习过的节点用橙色边框，否则用蓝色边框
                                        return params.data.isCorrectlyAnswered ? 'rgba(255, 165, 0, 0.8)' : 'rgba(50, 150, 255, 0.8)';
                                    },
                                    opacity: 1,
                                    // 新激活节点的闪烁效果
                                    animation: isHoveringNode ? 'newNodePulse 1.5s ease-in-out 2' : 'none'
                                },
                                // 节点标签样式 - 移除所有特殊符号
                                label: {
                                    ...series.label,
                                    color: '#D6C0EE',
                                    fontSize: 12,
                                    fontWeight: '600',
                                    textShadowColor: '#0B0D1A',
                                    textShadowBlur: 10,
                                    formatter: function(params) {
                                        // 确保移除所有特殊符号
                                        return params.name.replace(/[☀️🌟✨⭐]/g, '');
                                    }
                                }
                            };
                        })
                    }}
                    style={{ 
                        height: '100%', 
                        width: '100%', 
                        position: 'relative', 
                        zIndex: 2,
                        // 将星空背景集成到图表容器内部
                        backgroundImage: `
                            /* 蓝色星云效果 */
                            radial-gradient(ellipse at 30% 40%, rgba(50, 150, 255, 0.1) 0%, transparent 50%),
                            radial-gradient(ellipse at 70% 60%, rgba(50, 150, 255, 0.08) 0%, transparent 50%),
                            /* 基础星光 - 保持稳定微光 */
                            radial-gradient(circle at ${Math.random()*100 + starsKey}% ${Math.random()*100 + starsKey}%, rgba(255, 255, 255, 0.6) 0%, transparent ${(Math.random() * 2 + 1)}px),
                            radial-gradient(circle at ${Math.random()*100 - starsKey}% ${Math.random()*100 - starsKey}%, rgba(255, 255, 255, 0.5) 0%, transparent ${(Math.random() * 2 + 1)}px),
                            radial-gradient(circle at ${Math.random()*100 + starsKey}% ${Math.random()*100 - starsKey}%, rgba(255, 255, 255, 0.4) 0%, transparent ${(Math.random() * 2 + 1)}px),
                            /* 更大的亮星 */
                            radial-gradient(circle at ${Math.random()*100 - starsKey}% ${Math.random()*100 + starsKey}%, rgba(255, 255, 255, 0.7) 0%, transparent ${(Math.random() * 3 + 1.5)}px)
                        `,
                        backgroundSize: '100% 100%, 100% 100%, 120px 120px, 140px 140px, 160px 160px, 200px 200px',
                        backgroundRepeat: 'repeat'
                    }}
                    onEvents={{ 
                        click: onChartClick,
                        // 节点鼠标进入
                        mouseover: (params) => {
                            if (params.componentType === 'series' && params.dataType === 'node' && chartInstance && params.data) {
                                // 更新鼠标悬停状态
                                setIsHoveringNode(true);
                                if (params.data.isCorrectlyAnswered) {
                                    setHoveredNodeId(params.data.id);
                                } else {
                                    setHoveredNodeId(null);
                                }
                                
                                // 显示悬停提示
                                const chartDom = chartInstance.getDom();
                                const chartRect = chartDom.getBoundingClientRect();
                                const point = chartInstance.convertToPixel({ seriesIndex: 0 }, [params.data.x, params.data.y]);
                                
                                if (point) {
                                    setTooltipPosition({
                                        x: chartRect.left + point[0] + window.pageXOffset,
                                        y: chartRect.top + point[1] + window.pageYOffset
                                    });
                                    setTooltipNode(params.data);
                                    setShowTooltip(true);
                                }
                            }
                        },
                        // 节点鼠标离开
                        mouseout: (params) => {
                            if (params.componentType === 'series' && params.dataType === 'node') {
                                // 重置鼠标悬停状态
                                setIsHoveringNode(false);
                                setHoveredNodeId(null);
                                // 隐藏悬停提示
                                setShowTooltip(false);
                                setTooltipNode(null);
                            }
                        }
                    }}
                    onChartReady={onChartReady}
                />
                
                {hoveredNodeId && (
                    <button
                        onClick={() => restoreSingleNodeStyle(hoveredNodeId)}
                        style={{
                            ...getRestoreButtonPosition(),
                            padding: '6px 12px',
                            backgroundColor: 'rgba(214, 192, 238, 0.9)',
                            color: '#1A1E3B',
                            border: '2px solid rgba(192, 174, 214, 0.8)',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            fontSize: '14px',
                            fontWeight: '600',
                            boxShadow: '0 0 20px rgba(214, 192, 238, 0.7)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            transition: 'all 0.3s ease',
                            zIndex: 1000
                        }}
                        title="还原节点颜色"
                        onMouseEnter={(e) => {
                            e.target.style.backgroundColor = 'rgba(214, 192, 238, 1)';
                            e.target.style.boxShadow = '0 0 30px rgba(214, 192, 238, 0.9)';
                            e.target.style.transform = 'scale(1.1)';
                        }}
                        onMouseLeave={(e) => {
                            e.target.style.backgroundColor = 'rgba(214, 192, 238, 0.9)';
                            e.target.style.boxShadow = '0 0 20px rgba(214, 192, 238, 0.7)';
                            e.target.style.transform = 'scale(1)';
                        }}
                    >
                        还原
                    </button>
                )}
                
                {/* 悬停提示 */}
                {showTooltip && tooltipNode && (
                    <div
                        className="node-tooltip"
                        style={{
                            position: 'fixed',
                            left: `${tooltipPosition.x + 15}px`,
                            top: `${tooltipPosition.y - 25}px`,
                            backgroundColor: 'rgba(30, 41, 59, 0.95)',
                            color: '#e2e8f0',
                            padding: '8px 12px',
                            borderRadius: '6px',
                            border: '1px solid rgba(6, 182, 212, 0.3)',
                            fontSize: '14px',
                            fontWeight: '500',
                            boxShadow: '0 4px 16px rgba(0, 0, 0, 0.3)',
                            zIndex: 1500,
                            pointerEvents: 'none',
                            animation: 'fadeIn 0.2s ease'
                        }}
                    >
                        点击查看更多操作
                    </div>
                )}
                
                {/* 知识节点操作菜单 */}
                {menuVisible && (
                    <div
                        ref={menuRef}
                        className="knowledge-node-menu"
                        style={{
                            position: 'fixed',
                            left: `${menuPosition.x}px`,
                            top: `${menuPosition.y}px`,
                            zIndex: 9999,
                            background: 'rgba(30, 41, 59, 0.98)',
                            backdropFilter: 'blur(15px)',
                            borderRadius: '16px',
                            border: '1px solid rgba(6, 182, 212, 0.4)',
                            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.6)',
                            padding: '0',
                            minWidth: '220px',
                            overflow: 'hidden',
                            animation: 'fadeIn 0.2s ease-out'
                        }}
                    >
                        <div className="menu-header" style={{
                            padding: '15px 20px',
                            borderBottom: '1px solid rgba(6, 182, 212, 0.3)',
                            background: 'rgba(6, 182, 212, 0.1)',
                            position: 'relative'
                        }}>
                            <h4 style={{ 
                                margin: 0, 
                                color: '#06b6d4',
                                fontSize: '16px',
                                fontWeight: '600',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap'
                            }}>
                                {selectedNode?.name || '知识点'}
                            </h4>
                            <button
                                onClick={closeMenu}
                                style={{ 
                                    position: 'absolute', 
                                    right: '10px', 
                                    top: '10px',
                                    background: 'none',
                                    border: 'none',
                                    color: '#94a3b8',
                                    fontSize: '18px',
                                    cursor: 'pointer',
                                    width: '24px',
                                    height: '24px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    borderRadius: '50%',
                                    transition: 'all 0.3s ease'
                                }}
                                onMouseEnter={(e) => {
                                    e.target.style.backgroundColor = 'rgba(239, 68, 68, 0.2)';
                                    e.target.style.color = '#ef4444';
                                }}
                                onMouseLeave={(e) => {
                                    e.target.style.backgroundColor = 'transparent';
                                    e.target.style.color = '#94a3b8';
                                }}
                            >
                                ×
                            </button>
                        </div>
                        
                        <div className="menu-options" style={{ padding: '10px 0' }}>
                            <button
                                onClick={() => handleMenuItemClick('edit')}
                                style={{
                                    width: '100%',
                                    padding: '12px 20px',
                                    backgroundColor: 'transparent',
                                    color: '#93c5fd',
                                    border: 'none',
                                    borderBottom: '1px solid rgba(59, 130, 246, 0.1)',
                                    cursor: 'pointer',
                                    fontSize: '14px',
                                    fontWeight: '600',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'flex-start',
                                    transition: 'all 0.3s ease',
                                    gap: '10px'
                                }}
                                onMouseEnter={(e) => {
                                    e.target.style.backgroundColor = 'rgba(59, 130, 246, 0.2)';
                                    e.target.style.paddingLeft = '25px';
                                }}
                                onMouseLeave={(e) => {
                                    e.target.style.backgroundColor = 'transparent';
                                    e.target.style.paddingLeft = '20px';
                                }}
                            >
                                <span style={{ fontSize: '16px' }}>✏️</span>
                                <span>编辑知识点</span>
                            </button>
                            
                            <button
                                onClick={() => handleMenuItemClick('test')}
                                style={{
                                    width: '100%',
                                    padding: '12px 20px',
                                    backgroundColor: 'transparent',
                                    color: '#fcd34d',
                                    border: 'none',
                                    borderBottom: '1px solid rgba(245, 158, 11, 0.1)',
                                    cursor: 'pointer',
                                    fontSize: '14px',
                                    fontWeight: '600',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'flex-start',
                                    transition: 'all 0.3s ease',
                                    gap: '10px'
                                }}
                                onMouseEnter={(e) => {
                                    e.target.style.backgroundColor = 'rgba(245, 158, 11, 0.2)';
                                    e.target.style.paddingLeft = '25px';
                                }}
                                onMouseLeave={(e) => {
                                    e.target.style.backgroundColor = 'transparent';
                                    e.target.style.paddingLeft = '20px';
                                }}
                            >
                                <span style={{ fontSize: '16px' }}>📝</span>
                                <span>开始测评</span>
                            </button>
                            
                            <button
                                onClick={() => handleMenuItemClick('restore')}
                                style={{
                                    width: '100%',
                                    padding: '12px 20px',
                                    backgroundColor: 'transparent',
                                    color: '#86efac',
                                    border: 'none',
                                    cursor: 'pointer',
                                    fontSize: '14px',
                                    fontWeight: '600',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'flex-start',
                                    transition: 'all 0.3s ease',
                                    gap: '10px'
                                }}
                                onMouseEnter={(e) => {
                                    e.target.style.backgroundColor = 'rgba(74, 222, 128, 0.2)';
                                    e.target.style.paddingLeft = '25px';
                                }}
                                onMouseLeave={(e) => {
                                    e.target.style.backgroundColor = 'transparent';
                                    e.target.style.paddingLeft = '20px';
                                }}
                            >
                                <span style={{ fontSize: '16px' }}>↶</span>
                                <span>移出已复习</span>
                            </button>
                        </div>
                    </div>
                )}
            </div>
            
            {/* 调试信息 */}
            <div style={{
                position: 'fixed',
                bottom: '10px',
                right: '10px',
                zIndex: 9999,
                background: 'rgba(0, 0, 0, 0.7)',
                color: 'white',
                padding: '10px',
                borderRadius: '5px',
                fontSize: '12px'
            }}>
                <div>菜单状态: {menuVisible ? '显示' : '隐藏'}</div>
                <div>选中节点: {selectedNode?.name || '无'}</div>
                <div>菜单位置: ({menuPosition.x}, {menuPosition.y})</div>
            </div>
        </div>
    );
}

export default GraphPage;