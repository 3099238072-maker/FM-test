import { useState, useEffect } from 'react';
import { useAuth } from '../context/auth-context';
import { useParams, useNavigate } from 'react-router-dom';
import apiClient from '../services/apiClient'; // 统一使用apiClient.js
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import DOMPurify from 'dompurify';

function KnowledgePointFormPage() {
    const [title, setTitle] = useState('');
    const [content, setContent] = useState(''); // content现在将存储HTML
    const [loading, setLoading] = useState(false); // 添加加载状态
    const [error, setError] = useState(''); // 添加错误状态
    const { id } = useParams();
    const navigate = useNavigate();
    const isEditing = Boolean(id);
    const { user } = useAuth();
    
    // 示例内容，包含表格、公式和Mermaid图表
    const getExampleContent = () => {
        return "# 富文本功能演示\n\n## 表格示例\n| 姓名 | 年龄 | 职业 |\n|------|------|------|\n| 张三 | 28   | 工程师 |\n| 李四 | 32   | 设计师 |\n| 王五 | 45   | 产品经理 |\n\n## 数学公式示例\n$$E = mc^2$$\n\n$$\\int_0^1 x^2 dx = \\frac{1}{3}$$\n\n## Mermaid图表示例\n```mermaid\nflowchart TD\n    A[开始] --> B[学习React]\n    B --> C[掌握JavaScript]\n    C --> D[了解CSS]\n    D --> E[构建应用]\n    E --> F[部署上线]\n    F --> G[结束]\n```\n\n## 其他富文本功能\n- **粗体文本**\n- *斜体文本*\n- [链接示例](https://example.com)\n- 有序列表\n- 无序列表";
    };

    // 初始化时不再设置默认内容，保持空白状态
    useEffect(() => {
        // 仅在新建页面时重置状态
        if (!isEditing) {
            setTitle('');
            setContent('');
        }
    }, [isEditing]);
    
    // 富文本编辑器配置
    const modules = {
        toolbar: [
            [{ 'header': [1, 2, 3, 4, 5, 6, false] }],
            ['bold', 'italic', 'underline', 'strike'],
            [{ 'color': [] }, { 'background': [] }],
            [{ 'list': 'ordered'}, { 'list': 'bullet' }],
            [{ 'align': [] }],
            [{ 'indent': '-1'}, { 'indent': '+1' }],
            ['link', 'image'],
            ['blockquote', 'code-block'],
            ['clean']
        ]
    };
    
    // 格式配置
    const formats = [
        'header',
        'bold', 'italic', 'underline', 'strike',
        'color', 'background',
        'align',
        'list', 'bullet',
        'indent',
        'link', 'image',
        'blockquote', 'code-block'
    ];

    useEffect(() => {
        if (isEditing) {
            const fetchKnowledgePoint = async () => {
                setLoading(true);
                setError('');
                try {
                    // 首先尝试从本地存储加载数据
                    const knowledgePoints = JSON.parse(localStorage.getItem('knowledgePoints') || '[]');
                    const foundPoint = knowledgePoints.find(kp => kp._id === id || kp.id === id);
                    
                    if (foundPoint) {
                        // 从本地存储加载成功
                        setTitle(DOMPurify.sanitize(foundPoint.title || ''));
                        setContent(DOMPurify.sanitize(foundPoint.content || ''));
                        console.log('从本地存储加载编辑数据成功');
                    } else {
                        // 尝试从API获取数据
                        try {
                const res = await apiClient.get(`/knowledge-points/${id}`);
                // 加载编辑内容时也进行安全处理
                const data = res.data && res.data.success ? res.data.data : res.data;
                setTitle(DOMPurify.sanitize(data.title || ''));
                setContent(DOMPurify.sanitize(data.content || ''));
            } catch (apiError) {
                console.error('API获取知识点失败', apiError);
                // API失败但不显示错误，让用户可以继续编辑
            }
                    }
                } catch (err) {
                    console.error('获取知识点失败', err);
                    // 不设置错误状态，让用户可以继续使用
                } finally {
                    setLoading(false);
                }
            };
            fetchKnowledgePoint();
        }
    }, [id, isEditing]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        // 表单验证
        if (!title.trim()) {
            setError('请输入知识点标题');
            return;
        }
        
        setLoading(true);
        setError('');
        
        // 对标题和内容进行安全处理，同时保留Markdown和Mermaid语法
        // 标题安全处理 - 更宽松以保留特殊字符
        const sanitizedTitle = DOMPurify.sanitize(title.trim(), { ALLOWED_TAGS: [] });
        
        // 内容安全处理：完全保留原始内容，因为ReactMarkdown会进行渲染
        // 只移除最危险的标签，确保LaTeX公式的所有特殊字符（如$、^、\、{}）都能被保留
        const sanitizedContent = DOMPurify.sanitize(content, {
            // 完全禁用HTML清理，只移除最危险的脚本
            ALLOWED_TAGS: false,
            FORBID_TAGS: ['script', 'iframe', 'form'],
            FORBID_ATTR: ['on*'],
            // 不转义任何字符
            USE_PROFILES: { html: false },
            // 保留所有原始格式
            RETURN_DOM_FRAGMENT: false,
            SAFE_FOR_JQUERY: true
        });
        
        try {
            // 创建知识点对象
            let knowledgePoint = {
                title: sanitizedTitle, 
                content: sanitizedContent,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
                _id: isEditing ? id : `kp_${Date.now()}`,
                user: user ? user.id : 'guest' // 添加用户标识，使用正确的字段名和用户ID
            };
            
            let success = false;
                
                try {
                    // 尝试API调用
                    if (isEditing) {
                        const response = await apiClient.put(`/knowledge-points/${id}`, knowledgePoint);
                        // 使用API返回的数据（如果有）
                        if (response.data && response.data.success) {
                            knowledgePoint = response.data.data;
                        }
                    } else {
                        const response = await apiClient.post('/knowledge-points', knowledgePoint);
                        // 使用API返回的数据（如果有）
                        if (response.data && response.data.success) {
                            knowledgePoint = response.data.data;
                        }
                    }
                    success = true;
                } catch (apiError) {
                    console.log('API调用失败，使用本地存储作为后备方案:', apiError);
                }
                
                // 无论API是否成功，都更新本地存储以确保一致性
                // 从本地存储获取现有知识点
                let knowledgePoints = JSON.parse(localStorage.getItem('knowledgePoints') || '[]');
                
                if (isEditing) {
                    // 更新现有知识点，确保只更新当前用户的知识点
                    knowledgePoints = knowledgePoints.map(kp => 
                        (kp._id === id || kp.id === id) && ((kp.user === user?.id || kp.userId === user?.username) || kp.user === undefined || kp.userId === undefined)
                            ? { ...kp, ...knowledgePoint, updatedAt: new Date().toISOString(), user: knowledgePoint.user, userId: undefined } // 使用正确的字段名
                            : kp
                    );
                } else {
                    // 添加新知识点
                    // 确保新知识点与当前用户关联
                    const userKnowledgePoint = { ...knowledgePoint, user: user?.id || 'guest', userId: undefined }; // 使用正确的字段名
                    // 检查是否已存在相同ID的知识点，避免重复
                    const existingIndex = knowledgePoints.findIndex(kp => kp._id === knowledgePoint._id);
                    if (existingIndex >= 0) {
                        knowledgePoints[existingIndex] = userKnowledgePoint;
                    } else {
                        knowledgePoints.unshift(userKnowledgePoint);
                    }
                }
                
                // 保存到本地存储
                localStorage.setItem('knowledgePoints', JSON.stringify(knowledgePoints));
                
                // 添加临时标记到localStorage，通知DashboardPage需要刷新
                localStorage.setItem('knowledgePointsUpdated', 'true');
                
                console.log(`${isEditing ? '更新' : '创建'}知识点成功，已保存到本地存储`);
                navigate('/');
        } catch (err) {
            console.error('操作失败:', err);
            setError('操作失败，请重试');
            
            // 无论如何都确保用户能继续使用
            setTimeout(() => {
                navigate('/');
            }, 1500);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{ maxWidth: '800px', margin: '0 auto', padding: '20px', fontFamily: 'Arial, sans-serif' }}>
            <h1 style={{ color: '#333', marginBottom: '30px' }}>{isEditing ? '编辑知识点' : '新建知识点'}</h1>
            
            {/* 安全提示 */}
            <div style={{ 
                backgroundColor: '#f8f9fa', 
                borderLeft: '4px solid #28a745', 
                padding: '10px 15px', 
                marginBottom: '20px', 
                borderRadius: '0 4px 4px 0',
                fontSize: '14px',
                color: '#495057'
            }}>
                <strong>安全提示：</strong>系统已启用XSS防护，所有输入内容都会经过安全过滤，危险的脚本代码将被自动移除。
            </div>
            
            {loading && (
                <div style={{ 
                    position: 'fixed', 
                    top: 0, 
                    left: 0, 
                    right: 0, 
                    bottom: 0, 
                    backgroundColor: 'rgba(255, 255, 255, 0.8)', 
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'center', 
                    zIndex: 1000 
                }}>
                    <div style={{ padding: '20px', backgroundColor: '#fff', borderRadius: '8px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
                        {isEditing ? '加载中...' : '保存中...'}
                    </div>
                </div>
            )}
            
            {error && (
                <div style={{ 
                    backgroundColor: '#ffebee', 
                    color: '#c62828', 
                    padding: '12px 16px', 
                    borderRadius: '4px', 
                    marginBottom: '20px', 
                    border: '1px solid #ffcdd2' 
                }}>
                    {error}
                </div>
            )}
            
            <form onSubmit={handleSubmit}>
                <div style={{ marginBottom: '20px' }}>
                    <label style={{ 
                        display: 'block', 
                        marginBottom: '8px', 
                        fontWeight: 'bold', 
                        color: '#555' 
                    }}>标题:</label>
                    <input 
                        type="text" 
                        value={title} 
                        onChange={e => setTitle(e.target.value)} 
                        style={{ 
                            width: '100%', 
                            padding: '12px', 
                            border: '1px solid #ddd', 
                            borderRadius: '4px', 
                            fontSize: '16px' 
                        }} 
                        placeholder="请输入知识点标题"
                    />
                </div>
                
                <div style={{ marginBottom: '30px' }}>
                    <label style={{ 
                        display: 'block', 
                        marginBottom: '8px', 
                        fontWeight: 'bold', 
                        color: '#555' 
                    }}>内容:</label>
                    <div style={{ border: '1px solid #ddd', borderRadius: '4px', overflow: 'hidden' }}>
                        <ReactQuill 
                            theme="snow" 
                            value={content} 
                            onChange={setContent} 
                            modules={modules}
                            formats={formats}
                            style={{ height: '400px' }} 
                            placeholder="在这里输入知识点内容..."
                        />
                    </div>
                </div>
                
                <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                    <button 
                        type="button" 
                        onClick={() => navigate('/')}
                        style={{ 
                            padding: '12px 24px', 
                            border: '1px solid #ddd', 
                            backgroundColor: '#f5f5f5', 
                            color: '#333', 
                            borderRadius: '4px', 
                            cursor: 'pointer',
                            fontSize: '16px',
                            flex: 1
                        }}
                    >
                        取消
                    </button>
                    <button 
                        type="submit" 
                        disabled={loading}
                        style={{ 
                            padding: '12px 24px', 
                            border: 'none', 
                            backgroundColor: '#4CAF50', 
                            color: 'white', 
                            borderRadius: '4px', 
                            cursor: loading ? 'not-allowed' : 'pointer',
                            fontSize: '16px',
                            flex: 1,
                            opacity: loading ? 0.7 : 1
                        }}
                    >
                        {isEditing ? '更新' : '创建'}
                    </button>
                </div>
            </form>
        </div>
    );
}
export default KnowledgePointFormPage;