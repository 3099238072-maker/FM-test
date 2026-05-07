import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/auth-context';
import apiClient from '../services/apiClient';
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import 'katex/dist/katex.min.css';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import KaTeXRenderer from '../components/KaTeXRenderer';
import MermaidRenderer from '../components/MermaidRenderer';

// Formula渲染组件
const FormulaRenderer = ({ formula, displayMode = false }) => {
  if (!displayMode) {
    return (
      <span className="inline-formula">
        <KaTeXRenderer formula={formula} displayMode={false} />
      </span>
    );
  }
  
  return (
    <div className="formula-container block-formula">
      <div className="block-formula-content">
        <div className="formula">
          <KaTeXRenderer formula={formula} displayMode={true} />
        </div>
      </div>
    </div>
  );
};

// 从文本中提取并渲染Mermaid图表的工具函数
const extractAndRenderMermaid = (content) => {
  const contentStr = typeof content === 'string' ? content : String(content || '');
  
  const standardMermaidPattern = /```\s*mermaid\s*([\s\S]*?)\s*```/;
  const standardMatch = standardMermaidPattern.exec(contentStr);
  
  if (standardMatch && standardMatch[1]) {
    return {
      textBefore: contentStr.substring(0, standardMatch.index),
      mermaidCode: standardMatch[1].trim(),
      textAfter: contentStr.substring(standardMatch.index + standardMatch[0].length),
      hasMermaid: true
    };
  }
  
  const mermaidPattern = /"""mermaidgraph\s*TD;\s*([\s\S]*?)("""|$)/;
  const match = mermaidPattern.exec(contentStr);
  
  if (match && match[1]) {
    return {
      textBefore: contentStr.substring(0, match.index),
      mermaidCode: `graph TD; ${match[1].trim()}`,
      textAfter: contentStr.substring(match.index + match[0].length),
      hasMermaid: true
    };
  }
  
  const altPattern = /mermaidgraph\s*TD;\s*([\s\S]*?)("""|$)/;
  const altMatch = altPattern.exec(contentStr);
  
  if (altMatch && altMatch[1]) {
    return {
      textBefore: contentStr.substring(0, altMatch.index),
      mermaidCode: `graph TD; ${altMatch[1].trim()}`,
      textAfter: contentStr.substring(altMatch.index + altMatch[0].length),
      hasMermaid: true
    };
  }
  
  if (contentStr.includes('-->') || contentStr.includes('graph TD') || contentStr.includes('flowchart')) {
    const possibleCode = contentStr.replace(/^[^\n]*\n/, '').trim();
    if (possibleCode.includes('-->')) {
      return {
        textBefore: '',
        mermaidCode: possibleCode,
        textAfter: '',
        hasMermaid: true
      };
    }
  }
  
  return {
    textBefore: contentStr,
    mermaidCode: '',
    textAfter: '',
    hasMermaid: false
  };
};

// 调试函数
const debugCode = (code) => {
  console.log('传递给MermaidRenderer的code类型:', typeof code);
  console.log('code内容:', code);
  return typeof code === 'string' ? code : '';
};

// 直接从文本中提取并渲染Mermaid图表的组件
const MermaidContentProcessor = ({ content }) => {
  const result = extractAndRenderMermaid(content);
  
  if (result.hasMermaid) {
    const displayCode = debugCode(result.mermaidCode);
    return (
      <>
        {result.textBefore && <>{result.textBefore}</>}
        <MermaidRenderer code={displayCode} id={Math.random()} />
        {result.textAfter && <>{result.textAfter}</>}
      </>
    );
  }
  
  return <>{content}</>;
};

// 自定义代码块组件
const CodeBlock = ({ inline, className, children, ...props }) => {
  if (inline) {
    return <code className={className} {...props}>{children}</code>;
  }
  
  const match = /language-(\w+)/.exec(className || '');
  
  if (match && match[1] === 'mermaid') {
    try {
      const codeStr = typeof children === 'string' ? children : String(children || '');
      const trimmedCode = codeStr.trim();
      
      console.log('渲染Mermaid代码块:', trimmedCode);
      
      const mermaidId = `mermaid-code-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      
      return <MermaidRenderer code={trimmedCode} id={mermaidId} />;
    } catch (err) {
      console.error('处理Mermaid代码块出错:', err);
      return <div style={{ color: 'red' }}>Mermaid代码块处理错误</div>;
    }
  }
  
  const childrenStr = typeof children === 'string' ? children : String(children || '');
  const codeString = childrenStr.replace(/\n$/, '').trim();

  return (
    <SyntaxHighlighter
      style={vscDarkPlus}
      language={match ? match[1] : 'text'}
      PreTag="div"
      {...props}
    >
      {codeString}
    </SyntaxHighlighter>
  );
};

// 专门用于渲染LaTeX公式的函数
const renderLatex = (content) => {
  if (content === null || content === undefined) {
    return '';
  }
  
  if (typeof content !== 'string' && typeof content === 'object') {
    return content;
  }
  
  const contentStr = String(content || '');
  
  if (!contentStr.trim()) {
    return contentStr;
  }
  
  if (contentStr.startsWith('$$') && contentStr.endsWith('$$')) {
    const mathContent = contentStr.slice(2, -2).trim();
    if (mathContent) {
      try {
        return <KaTeXRenderer formula={mathContent} displayMode={true} key="block-math" />;
      } catch (error) {
        console.warn('LaTeX块级公式渲染错误:', error);
        return contentStr;
      }
    }
    return contentStr;
  }
  
  if (!contentStr.includes('$')) {
    return contentStr;
  }
  
  const parts = [];
  let currentText = '';
  let inFormula = false;
  let formulaStart = -1;
  
  for (let i = 0; i < contentStr.length; i++) {
    const char = contentStr[i];
    const nextChar = contentStr[i + 1];
    
    if (char === '$' && nextChar !== '$' && nextChar !== ' ') {
      if (i > 0 && contentStr[i - 1] === '$') {
        currentText += char;
        continue;
      }
      
      if (!inFormula) {
        inFormula = true;
        formulaStart = i;
        parts.push(currentText);
        currentText = '';
      } else {
        inFormula = false;
        const formulaContent = currentText.trim();
        if (formulaContent) {
          try {
            parts.push(
              <KaTeXRenderer 
                key={`inline-math-${formulaStart}`} 
                formula={formulaContent} 
                displayMode={false}
              />
            );
          } catch (error) {
            console.warn('LaTeX行内公式渲染错误:', error);
            parts.push(`$${formulaContent}$`);
          }
        }
        currentText = '';
      }
    } else {
      currentText += char;
    }
  }
  
  if (currentText) {
    parts.push(currentText);
  }
  
  if (parts.length === 1 && typeof parts[0] === 'string') {
    return contentStr;
  }
  
  if (parts.length === 1) {
    return parts[0];
  }
  
  return <>{parts}</>;
};

// 通用文本组件
const TextComponent = ({ node, children, ...props }) => {
  let Element;
  
  if (node && node.type && ['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'li', 'blockquote'].includes(node.type)) {
    Element = node.type;
  } else {
    Element = 'span';
  }
  
  let textContent = '';
  if (typeof children === 'string') {
    textContent = children;
  } else if (Array.isArray(children)) {
    textContent = children.map(child => 
      typeof child === 'string' ? child : ''
    ).join('');
  }
  
  if (textContent.includes('mermaidgraph') || textContent.includes('```mermaid') || 
      textContent.includes('-->') || textContent.includes('graph TD')) {
    const result = extractAndRenderMermaid(textContent);
    if (result.hasMermaid) {
      return (
        <Element {...props}>
          <MermaidContentProcessor content={textContent} />
        </Element>
      );
    }
  }
  
  if (Array.isArray(children)) {
    return (
      <Element {...props}>
        {children.map((child, index) => 
          typeof child === 'string' ? renderLatex(child) : child
        )}
      </Element>
    );
  }
  
  if (typeof children === 'object' && children !== null) {
    return <Element {...props}>{children}</Element>;
  }
  
  return (
    <Element {...props}>
      {renderLatex(String(children || ''))}
    </Element>
  );
};

// 主组件（仅保留一份定义）
const DashboardPage = () => {
  const { user } = useAuth();
  const [knowledgePoints, setKnowledgePoints] = useState([]);
  const [filteredPoints, setFilteredPoints] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedPoint, setSelectedPoint] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResultsFound, setSearchResultsFound] = useState(true);

  // 获取知识点数据
  const fetchKnowledgePoints = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      console.log('开始获取知识点数据...');
      
      let localKnowledgePoints = [];
      
      // 如果用户已登录，尝试从后端API获取知识点
      if (user) {
        try {
          const response = await apiClient.get('/knowledge-points');
          if (response.data && response.data.success) {
            localKnowledgePoints = response.data.data.knowledgePoints;
            console.log('从后端API获取了', localKnowledgePoints.length, '个知识点');
            // 更新本地存储
            localStorage.setItem('knowledgePoints', JSON.stringify(localKnowledgePoints));
          }
        } catch (apiError) {
          console.error('从后端API获取知识点失败，使用本地存储数据:', apiError);
          // 从本地存储加载数据
          let localData = localStorage.getItem('knowledgePoints');
          if (localData) {
            try {
              localKnowledgePoints = JSON.parse(localData);
              console.log('从本地存储加载了', localKnowledgePoints.length, '个知识点');
            } catch (parseError) {
              console.error('本地数据解析失败，重置为空数组:', parseError);
              localKnowledgePoints = [];
            }
          }
        }
      } else {
        // 未登录用户，从本地存储加载数据
        let localData = localStorage.getItem('knowledgePoints');
        if (localData) {
          try {
            localKnowledgePoints = JSON.parse(localData);
            console.log('从本地存储加载了', localKnowledgePoints.length, '个知识点');
          } catch (parseError) {
            console.error('本地数据解析失败，重置为空数组:', parseError);
            localKnowledgePoints = [];
          }
        }
      }
      
      // 如果本地存储为空，初始化空数组
      if (localKnowledgePoints.length === 0) {
        localKnowledgePoints = [];
        
        // 如果用户已登录，添加演示知识点
        if (user) {
          console.log('本地存储为空，为当前用户创建演示知识点');
          // 演示知识点的user字段使用用户ID（user.id）
          const mermaidTestPoint = {
            _id: `kp_mermaid_test_${Date.now()}`,
            title: 'Mermaid图表测试',
            content: `这是一个标准Mermaid语法的流程图测试：\n\`\`\`mermaid\ngraph TD;\n    A[开始] --> B(处理);\n    B --> C{判断};\n    C -->|是| D[结束];\n    C -->|否| B;\n\`\`\`\n\n这是一个带有mermaidgraph前缀的流程图：\n\n"""mermaidgraph TD;\n    A[开始] --> B(处理);\n    B --> C{判断};\n    C -->|是| D[结束];\n    C -->|否| B;\n"""\n\n你也可以使用数学公式：$E=mc^2$\n\n$\sum_{i=1}^{n} i = \frac{n(n+1)}{2}$\n`,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            user: user.id // 使用正确的user字段名
          };
          // 将演示知识点添加到localKnowledgePoints数组
          localKnowledgePoints.push(mermaidTestPoint);
          // 保存到本地存储
          localStorage.setItem('knowledgePoints', JSON.stringify(localKnowledgePoints));
          console.log('已为用户创建演示知识点');
        }
      }
      
      // 过滤条件：使用正确的user字段匹配用户ID
      const userPoints = user 
        ? localKnowledgePoints.filter(kp => {
            const isMatch = kp.user === user.id;
            // 打印每个知识点的匹配情况，方便调试
            console.log('知识点ID:', kp._id, 'kp.user:', kp.user, 'user.id:', user.id, '匹配:', isMatch);
            return isMatch;
          }) 
        : [];
      
      // 按更新时间降序排序
      userPoints.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
      
      setKnowledgePoints(userPoints);
      setFilteredPoints(userPoints); // 初始化过滤后的知识点列表
      setSearchResultsFound(true); // 默认有结果
      console.log('知识点数据加载完成，共', userPoints.length, '个知识点');
      
      // 如果有知识点且没有选中的，默认选中第一个
      if (userPoints.length > 0 && !selectedPoint) {
        setSelectedPoint(userPoints[0]);
      }
    } catch (err) {
      console.error('获取知识点失败:', err);
      setError('获取知识点失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  }, [user]); // 移除selectedPoint依赖，避免无限循环

  // 组件加载时获取知识点数据
  useEffect(() => {
    fetchKnowledgePoints();
  }, [fetchKnowledgePoints]);

  // 监听localStorage变化，实现跨组件数据更新
  useEffect(() => {
    const handleStorageChange = () => {
      const needRefresh = localStorage.getItem('knowledgePointsUpdated');
      if (needRefresh === 'true') {
        localStorage.removeItem('knowledgePointsUpdated');
        fetchKnowledgePoints();
      }
    };

    window.addEventListener('storage', handleStorageChange);
    
    const checkLocalStorage = () => {
      const needRefresh = localStorage.getItem('knowledgePointsUpdated');
      if (needRefresh === 'true') {
        localStorage.removeItem('knowledgePointsUpdated');
        fetchKnowledgePoints();
      }
    };

    const intervalId = setInterval(checkLocalStorage, 1000);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      clearInterval(intervalId);
    };
  }, [fetchKnowledgePoints]);

  // 删除知识点
  const handleDelete = async (id) => {
    if (window.confirm('确定要删除这个知识点吗？')) {
      try {
        let allPoints = JSON.parse(localStorage.getItem('knowledgePoints') || '[]');
        
        const pointToDelete = allPoints.find(kp => kp._id === id);
        if (pointToDelete && (!user || pointToDelete.user !== user.id)) {
          toast.error('无权删除他人的知识点');
          return;
        }
        
        // 如果用户已登录，先调用后端API删除服务器上的知识点
        if (user) {
          try {
            await apiClient.delete(`/knowledge-points/${id}`);
            console.log('从后端API删除知识点成功');
          } catch (apiError) {
            console.error('从后端API删除知识点失败:', apiError);
            toast.error('删除失败，请稍后重试');
            return;
          }
        }
        
        // 更新本地存储和状态
        const updatedPoints = allPoints.filter(kp => kp._id !== id);
        localStorage.setItem('knowledgePoints', JSON.stringify(updatedPoints));
        
        setKnowledgePoints(prev => prev.filter(kp => kp._id !== id));
        toast.success('知识点已删除');
        
        if (selectedPoint && selectedPoint._id === id) {
          setSelectedPoint(null);
        }
      } catch (err) {
        console.error('删除知识点失败:', err);
        toast.error('删除失败，请稍后重试');
      }
    }
  };

  // 重新加载数据
  const handleRefresh = () => {
    fetchKnowledgePoints();
  };

  // 格式化日期
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  // 处理搜索输入
  const handleSearch = (e) => {
    const query = e.target.value.toLowerCase().trim();
    setSearchQuery(query);
    
    if (!query) {
      setFilteredPoints(knowledgePoints);
      setSearchResultsFound(true);
      return;
    }
    
    // 搜索标题和内容
    const filtered = knowledgePoints.filter(kp => 
      kp.title.toLowerCase().includes(query) || 
      kp.content.toLowerCase().includes(query)
    );
    
    setFilteredPoints(filtered);
    setSearchResultsFound(filtered.length > 0);
  };

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <h1>我的知识点</h1>
        <div className="dashboard-search">
          <input
            type="text"
            placeholder="搜索知识点标题或内容..."
            value={searchQuery}
            onChange={handleSearch}
            className="search-input"
            style={{
              width: '300px',
              padding: '12px 20px',
              borderRadius: '25px',
              border: '2px solid rgba(0, 255, 255, 0.3)',
              backgroundColor: 'rgba(30, 41, 59, 0.9)',
              color: '#e2e8f0',
              fontSize: '16px',
              outline: 'none',
              transition: 'all 0.3s ease',
              boxShadow: '0 4px 15px rgba(0, 0, 0, 0.2)'
            }}
            onFocus={(e) => {
              e.target.style.boxShadow = '0 0 20px rgba(6, 182, 212, 0.5)';
              e.target.style.borderColor = '#06b6d4';
            }}
            onBlur={(e) => {
              e.target.style.boxShadow = '0 4px 15px rgba(0, 0, 0, 0.2)';
              e.target.style.borderColor = 'rgba(0, 255, 255, 0.3)';
            }}
          />
        </div>
        <div className="dashboard-actions">
          <button onClick={handleRefresh} className="refresh-button">
            刷新列表
          </button>
          <a href="/kp/new" className="create-button">
            创建知识点
          </a>
        </div>
      </div>

      {loading ? (
        <div className="loading">加载中...</div>
      ) : error ? (
        <div className="error-message">{error}</div>
      ) : (
        <div className="knowledge-points-container">
          <div className="knowledge-points-list">
            {knowledgePoints.length === 0 ? (
              <div className="empty-state">
                <p>还没有知识点，点击"创建知识点"开始添加</p>
              </div>
            ) : !searchResultsFound ? (
              <div className="empty-state">
                <p>没有找到匹配的知识点，请尝试其他关键词</p>
              </div>
            ) : (
              filteredPoints.map((kp) => (
                <div 
                  key={kp._id} 
                  className={`knowledge-point-item ${selectedPoint && selectedPoint._id === kp._id ? 'selected' : ''}`}
                  onClick={() => setSelectedPoint(kp)}
                >
                  <h3>{kp.title}</h3>
                  <div className="knowledge-meta">
                    <span className="update-time">更新于: {formatDate(kp.updatedAt)}</span>
                  </div>
                  <div className="knowledge-actions">
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(kp._id);
                      }}
                      className="delete-button"
                    >
                      删除
                    </button>
                    <a 
                      href={`/kp/edit/${kp._id}`}
                      onClick={(e) => e.stopPropagation()}
                      className="edit-button"
                    >
                      编辑
                    </a>
                    <a 
                      href={`/feynman/${kp._id}`}
                      onClick={(e) => e.stopPropagation()}
                      className="feynman-button"
                      style={{ 
                        padding: '8px 16px',
                        backgroundColor: '#9c27b0',
                        color: 'white',
                        textDecoration: 'none',
                        border: 'none',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        fontSize: '14px',
                        marginLeft: '8px'
                      }}
                    >
                      开始复述
                    </a>
                    <a 
                      href={`/quiz/${kp._id}`}
                      onClick={(e) => e.stopPropagation()}
                      className="quiz-button"
                      style={{ 
                        padding: '8px 16px',
                        backgroundColor: '#2196F3',
                        color: 'white',
                        textDecoration: 'none',
                        border: 'none',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        fontSize: '14px',
                        marginLeft: '8px'
                      }}
                    >
                      开始测评
                    </a>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="knowledge-point-detail">
            {selectedPoint ? (
              <div className="detail-content">
                <h2>{selectedPoint.title}</h2>
                <div className="detail-meta">
                  <p>创建时间: {formatDate(selectedPoint.createdAt)}</p>
                  <p>更新时间: {formatDate(selectedPoint.updatedAt)}</p>
                </div>
                <div className="markdown-content">
                  <ReactMarkdown
                    remarkPlugins={[remarkMath]}
                    rehypePlugins={[rehypeKatex]}
                    components={{
                      code: CodeBlock,
                      p: TextComponent,
                      h1: TextComponent,
                      h2: TextComponent,
                      h3: TextComponent,
                      h4: TextComponent,
                      h5: TextComponent,
                      h6: TextComponent,
                      li: TextComponent,
                      blockquote: TextComponent,
                    }}
                  >
                    {selectedPoint.content}
                  </ReactMarkdown>
                </div>
              </div>
            ) : (
              <div className="no-selection">
                <p>选择一个知识点查看详情</p>
                <div className="formula-section">
                   <h3>公式</h3>
                   <p>创建时间: 2025/11/06 16:27</p>
                   <p>更新时间: 2025/11/06 16:27</p>
                   <p>这是一个行内公式: <FormulaRenderer formula={"E=mc^2"} />。</p>
                   <div className="block-formula-wrapper">
                     <p>这是一个块级公式:</p>
                     <FormulaRenderer formula={"\\sum_{i=1}^{n} i = \\frac{n(n+1)}{2}"} displayMode={true} />
                   </div>
                 </div>
              </div>
            )}
          </div>
        </div>
      )}

      <style dangerouslySetInnerHTML={{ __html: `
        body {
          background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
          color: #e2e8f0;
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
        }
        
        .dashboard-container {
          max-width: 1400px;
          margin: 0 auto;
          padding: 30px;
          min-height: 100vh;
        }
        
        .dashboard-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 30px;
          padding-bottom: 15px;
          border-bottom: 2px solid rgba(0, 255, 255, 0.2);
        }
        
        .dashboard-search {
          display: flex;
          align-items: center;
          margin: 0 20px;
        }
        
        .search-input {
          width: 300px;
          padding: 12px 20px;
          border-radius: 25px;
          border: 2px solid rgba(0, 255, 255, 0.3);
          background-color: rgba(30, 41, 59, 0.9);
          color: #e2e8f0;
          font-size: 16px;
          outline: none;
          transition: all 0.3s ease;
          box-shadow: 0 4px 15px rgba(0, 0, 0, 0.2);
        }
        
        .search-input::placeholder {
          color: #94a3b8;
        }
        
        .search-input:focus {
          box-shadow: 0 0 20px rgba(6, 182, 212, 0.5);
          border-color: #06b6d4;
        }
        
        .dashboard-header h1 {
          color: #06b6d4;
          font-size: 32px;
          text-shadow: 0 0 10px rgba(6, 182, 212, 0.5);
          margin: 0;
        }
        
        .dashboard-actions {
          display: flex;
          gap: 15px;
        }
        
        .refresh-button, .create-button, .delete-button, .edit-button {
          padding: 12px 24px;
          border: 2px solid transparent;
          border-radius: 8px;
          cursor: pointer;
          font-size: 16px;
          font-weight: 600;
          transition: all 0.3s ease;
          position: relative;
          overflow: hidden;
          text-decoration: none;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }
        
        .refresh-button::before, .create-button::before, .delete-button::before, .edit-button::before {
          content: '';
          position: absolute;
          top: 0;
          left: -100%;
          width: 100%;
          height: 100%;
          background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.1), transparent);
          transition: left 0.5s;
        }
        
        .refresh-button:hover::before, .create-button:hover::before, .delete-button:hover::before, .edit-button:hover::before {
          left: 100%;
        }
        
        .create-button {
          background: linear-gradient(135deg, #22c55e 0%, #16a34a 100%);
          color: white;
          box-shadow: 0 4px 15px rgba(34, 197, 94, 0.3);
        }
        
        .create-button:hover {
          transform: translateY(-2px);
          box-shadow: 0 6px 20px rgba(34, 197, 94, 0.5);
        }
        
        .refresh-button {
          background: linear-gradient(135deg, #06b6d4 0%, #0891b2 100%);
          color: white;
          box-shadow: 0 4px 15px rgba(6, 182, 212, 0.3);
        }
        
        .refresh-button:hover {
          transform: translateY(-2px);
          box-shadow: 0 6px 20px rgba(6, 182, 212, 0.5);
        }
        
        .delete-button {
          background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
          color: white;
          box-shadow: 0 4px 15px rgba(239, 68, 68, 0.3);
        }
        
        .delete-button:hover {
          transform: translateY(-2px);
          box-shadow: 0 6px 20px rgba(239, 68, 68, 0.5);
        }
        
        .edit-button {
          background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
          color: white;
          box-shadow: 0 4px 15px rgba(245, 158, 11, 0.3);
        }
        
        .edit-button:hover {
          transform: translateY(-2px);
          box-shadow: 0 6px 20px rgba(245, 158, 11, 0.5);
        }
        
        .knowledge-points-container {
          display: flex;
          gap: 25px;
          height: calc(100vh - 200px);
        }
        
        .knowledge-points-list {
          flex: 1;
          overflow-y: auto;
          background-color: rgba(30, 41, 59, 0.8);
          border: 1px solid rgba(0, 255, 255, 0.2);
          border-radius: 12px;
          padding: 20px;
          backdrop-filter: blur(10px);
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.2);
        }
        
        .knowledge-points-list::-webkit-scrollbar {
          width: 8px;
        }
        
        .knowledge-points-list::-webkit-scrollbar-track {
          background: rgba(30, 41, 59, 0.8);
          border-radius: 10px;
        }
        
        .knowledge-points-list::-webkit-scrollbar-thumb {
          background: linear-gradient(135deg, #06b6d4 0%, #0891b2 100%);
          border-radius: 10px;
        }
        
        .knowledge-point-detail {
          flex: 2;
          overflow-y: auto;
          background-color: rgba(30, 41, 59, 0.8);
          border: 1px solid rgba(0, 255, 255, 0.2);
          border-radius: 12px;
          padding: 30px;
          backdrop-filter: blur(10px);
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.2);
        }
        
        .knowledge-point-detail::-webkit-scrollbar {
          width: 8px;
        }
        
        .knowledge-point-detail::-webkit-scrollbar-track {
          background: rgba(30, 41, 59, 0.8);
          border-radius: 10px;
        }
        
        .knowledge-point-detail::-webkit-scrollbar-thumb {
          background: linear-gradient(135deg, #06b6d4 0%, #0891b2 100%);
          border-radius: 10px;
        }
        
        .knowledge-point-item {
          padding: 20px;
          border: 2px solid rgba(0, 255, 255, 0.1);
          border-radius: 10px;
          margin-bottom: 15px;
          cursor: pointer;
          transition: all 0.3s ease;
          background-color: rgba(30, 41, 59, 0.6);
        }
        
        .knowledge-point-item:hover {
          background-color: rgba(30, 41, 59, 0.9);
          border-color: rgba(0, 255, 255, 0.3);
          transform: translateX(5px);
          box-shadow: 0 4px 15px rgba(0, 255, 255, 0.2);
        }
        
        .knowledge-point-item.selected {
          background: linear-gradient(135deg, rgba(6, 182, 212, 0.1) 0%, rgba(6, 182, 212, 0.05) 100%);
          border-color: #06b6d4;
          box-shadow: 0 0 20px rgba(6, 182, 212, 0.3);
        }
        
        .knowledge-point-item h3 {
          color: #06b6d4;
          margin: 0 0 10px 0;
          font-size: 20px;
        }
        
        .knowledge-meta {
          font-size: 14px;
          color: #94a3b8;
          margin: 10px 0;
        }
        
        .knowledge-actions {
          display: flex;
          gap: 10px;
          margin-top: 15px;
        }
        
        .knowledge-actions button, .knowledge-actions a {
          padding: 8px 16px;
          font-size: 14px;
        }
        
        .detail-content h2 {
          color: #06b6d4;
          margin: 0 0 20px 0;
          font-size: 28px;
          text-shadow: 0 0 10px rgba(6, 182, 212, 0.3);
        }
        
        .detail-meta {
          font-size: 14px;
          color: #94a3b8;
          margin-bottom: 25px;
          padding-bottom: 15px;
          border-bottom: 1px solid rgba(0, 255, 255, 0.2);
        }
        
        .detail-meta p {
          margin: 5px 0;
        }
        
        .markdown-content {
          margin-top: 20px;
          color: #e2e8f0;
        }
        
        .markdown-content h1, .markdown-content h2, .markdown-content h3, .markdown-content h4, .markdown-content h5, .markdown-content h6 {
          color: #06b6d4;
          margin-top: 25px;
          margin-bottom: 15px;
        }
        
        .markdown-content p, .markdown-content li {
          line-height: 1.8;
          color: #cbd5e1;
        }
        
        .markdown-content a {
          color: #06b6d4;
          text-decoration: none;
          border-bottom: 1px solid rgba(6, 182, 212, 0.5);
          transition: all 0.3s ease;
        }
        
        .markdown-content a:hover {
          color: #22d3ee;
          border-bottom-color: #22d3ee;
        }
        
        .empty-state, .no-selection {
          text-align: center;
          color: #94a3b8;
          padding: 60px 20px;
          background-color: rgba(30, 41, 59, 0.6);
          border-radius: 12px;
          border: 2px dashed rgba(0, 255, 255, 0.2);
        }
        
        .empty-state p, .no-selection p {
          font-size: 18px;
          margin: 0;
        }
        
        .formula-section {
          margin-top: 30px;
          padding: 25px;
          background-color: rgba(30, 41, 59, 0.8);
          border-radius: 10px;
          border: 1px solid rgba(0, 255, 255, 0.2);
        }
        
        .formula-section h3 {
          color: #06b6d4;
          margin-bottom: 15px;
        }
        
        .block-formula-wrapper {
          margin: 20px 0;
          padding: 20px;
          background-color: rgba(0, 0, 0, 0.2);
          border-radius: 8px;
        }
        
        .mermaid-container {
          margin: 25px 0;
          padding: 20px;
          background-color: rgba(0, 0, 0, 0.2);
          border-radius: 10px;
          border: 1px solid rgba(0, 255, 255, 0.2);
        }
        
        .mermaid-loading {
          text-align: center;
          padding: 30px;
          color: #94a3b8;
          font-size: 16px;
        }
        
        .mermaid-error {
          color: #ef4444;
          padding: 15px;
          background-color: rgba(239, 68, 68, 0.1);
          border-radius: 8px;
          border: 1px solid rgba(239, 68, 68, 0.3);
        }
        
        /* 按钮基础样式统一 */
        button, a {
          font-family: inherit;
        }
        
        /* 修复按钮样式冲突 */
        .feynman-button, .quiz-button {
          padding: 8px 16px !important;
          border: none !important;
          border-radius: 6px !important;
          cursor: pointer !important;
          font-size: 14px !important;
          text-decoration: none !important;
          transition: all 0.3s ease !important;
        }
        
        .feynman-button {
          background: linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%) !important;
          color: white !important;
          box-shadow: 0 2px 10px rgba(139, 92, 246, 0.3) !important;
        }
        
        .feynman-button:hover {
          transform: translateY(-2px) !important;
          box-shadow: 0 4px 15px rgba(139, 92, 246, 0.5) !important;
        }
        
        .quiz-button {
          background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%) !important;
          color: white !important;
          box-shadow: 0 2px 10px rgba(59, 130, 246, 0.3) !important;
        }
        
        .quiz-button:hover {
          transform: translateY(-2px) !important;
          box-shadow: 0 4px 15px rgba(59, 130, 246, 0.5) !important;
        }
      ` }} />
    </div>
  );
};

// 模块顶层导出（确保在模块最外层）
export default DashboardPage;