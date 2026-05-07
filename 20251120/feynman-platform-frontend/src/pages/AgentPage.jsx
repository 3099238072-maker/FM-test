import { useState, useRef, useEffect } from 'react';
import apiClient from '../api/axios';
import './AgentPage.css';

function AgentPage() {
    // 聊天记录状态
    const [messages, setMessages] = useState([
        { 
            sender: 'bot', 
            text: '你好！我是你的专属知识库AI助手。有什么可以帮你的吗？', 
            timestamp: new Date().toLocaleTimeString(),
            id: Date.now(),
            thinking: false
        }
    ]);
    // 输入框内容状态
    const [inputValue, setInputValue] = useState('');
    // 加载状态
    const [isLoading, setIsLoading] = useState(false);
    // 深度思考模式
    const [deepThinkingMode, setDeepThinkingMode] = useState(false);
    // 显示思考过程
    const [showThinking, setShowThinking] = useState(false);
    // 思考步骤
    const [thinkingSteps, setThinkingSteps] = useState([]);
    // 引用的来源
    const [citationSources, setCitationSources] = useState([]);
    // 打字机效果
    const [isTyping, setIsTyping] = useState(false);
    // 用于自动滚动到最新消息
    const messagesEndRef = useRef(null);
    // 输入框引用
    const inputRef = useRef(null);

    // 自动滚动到最新消息
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, showThinking, thinkingSteps]);

    // 模拟深度思考过程
    const simulateDeepThinking = async () => {
        setShowThinking(true);
        const steps = deepThinkingMode ? 
            [
                { text: "🔍 解析问题意图...", duration: 800 },
                { text: "📚 检索相关知识点...", duration: 1200 },
                { text: "🧩 建立知识关联...", duration: 1000 },
                { text: "💡 生成深度洞察...", duration: 1500 },
                { text: "✍️ 优化表达方式...", duration: 900 }
            ] : [
                { text: "正在思考中...", duration: 600 },
                { text: "生成回答...", duration: 800 }
            ];
        
        const newSteps = [];
        for (let i = 0; i < steps.length; i++) {
            await new Promise(resolve => setTimeout(resolve, steps[i].duration));
            newSteps.push(steps[i].text);
            setThinkingSteps([...newSteps]);
        }
        
        return newSteps;
    };

    // 模拟打字机效果显示消息
    const displayMessageWithTyping = (messageText, messageId) => {
        setIsTyping(true);
        let displayedText = '';
        let index = 0;
        
        const typeWriter = () => {
            if (index < messageText.length) {
                displayedText += messageText.charAt(index);
                setMessages(prev => prev.map(msg => 
                    msg.id === messageId ? { ...msg, text: displayedText } : msg
                ));
                index++;
                setTimeout(typeWriter, 20); // 控制打字速度
            } else {
                setIsTyping(false);
            }
        };
        
        typeWriter();
    };

    // 发送消息处理函数
    const handleSendMessage = async (e) => {
        e.preventDefault();
        if (!inputValue.trim() || isLoading) return;

        // 添加用户消息到聊天记录
        const userMessageId = Date.now();
        const userMessage = { 
            sender: 'user', 
            text: inputValue, 
            timestamp: new Date().toLocaleTimeString(),
            id: userMessageId
        };
        setMessages(prev => [...prev, userMessage]);
        setInputValue('');
        setIsLoading(true);
        setThinkingSteps([]);
        setCitationSources([]);

        try {
            // 显示思考过程
            const steps = await simulateDeepThinking();
            
            // 调用后端 RAG 问答 API
            const response = await apiClient.post('/ai/rag-qa', { question: inputValue });
            
            // 添加机器人回复到聊天记录
            const botMessageId = Date.now();
            const botMessage = { 
                sender: 'bot', 
                text: '', // 初始为空，通过打字机效果显示
                timestamp: new Date().toLocaleTimeString(),
                id: botMessageId,
                thinking: false
            };
            setMessages(prev => [...prev, botMessage]);
            
            // 隐藏思考过程
            setShowThinking(false);
            setThinkingSteps([]);
            
            // 模拟生成引用来源
            const mockSources = [
                { title: "机器学习基础概念", relevance: 95, url: "#" },
                { title: "深度学习应用指南", relevance: 87, url: "#" },
                { title: "AI知识库文档", relevance: 76, url: "#" }
            ];
            setCitationSources(mockSources);
            
            // 使用打字机效果显示回答
            setTimeout(() => {
                displayMessageWithTyping(response.data.answer, botMessageId);
            }, 300);
            
        } catch (error) {
            console.error('Error fetching AI response:', error);
            const errorMessage = { 
                sender: 'bot', 
                text: '抱歉，我遇到了一些问题，请稍后再试。',
                timestamp: new Date().toLocaleTimeString(),
                id: Date.now()
            };
            setMessages(prev => [...prev, errorMessage]);
            setShowThinking(false);
        } finally {
            setIsLoading(false);
        }
    };

    // 处理键盘快捷键
    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSendMessage(e);
        }
    };

    // 快捷问题建议
    const quickQuestions = [
        "什么是费曼学习法？",
        "如何构建知识图谱？",
        "深度学习的基本原理是什么？",
        "解释一下机器学习中的过拟合",
        "推荐一些学习资源"
    ];

    // 处理快捷问题点击
    const handleQuickQuestion = (question) => {
        setInputValue(question);
        inputRef.current.focus();
    };

    // 清空对话
    const handleClearChat = () => {
        setMessages([
            { 
                sender: 'bot', 
                text: '你好！我是你的专属知识库AI助手。有什么可以帮你的吗？', 
                timestamp: new Date().toLocaleTimeString(),
                id: Date.now()
            }
        ]);
    };

    // 复制消息到剪贴板
    const copyToClipboard = (text) => {
        navigator.clipboard.writeText(text).then(() => {
            alert('已复制到剪贴板！');
        });
    };

    return (
        <div className="ai-assistant-container">
            {/* 头部区域 */}
            <div className="ai-header">
                <div className="ai-header-content">
                    <div className="ai-brand">
                        <div className="ai-icon">
                            <div className="ai-icon-inner">
                                <span className="ai-icon-text">AI</span>
                                <div className="ai-icon-pulse"></div>
                            </div>
                        </div>
                        <div className="ai-title">
                            <h1>AI 知识库助手</h1>
                            <p>智能问答 · 知识检索 · 深度思考</p>
                        </div>
                    </div>
                    <div className="ai-controls">
                        <div className="mode-toggle">
                            <span className="mode-label">深度思考</span>
                            <label className="toggle-switch">
                                <input 
                                    type="checkbox" 
                                    checked={deepThinkingMode}
                                    onChange={() => setDeepThinkingMode(!deepThinkingMode)}
                                />
                                <span className="toggle-slider"></span>
                            </label>
                        </div>
                        <button 
                            className="clear-chat-btn"
                            onClick={handleClearChat}
                            title="清空对话"
                        >
                            🗑️ 清空
                        </button>
                        <div className="ai-status">
                            <div className="status-dot active"></div>
                            <span>在线</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* 聊天区域 */}
            <div className="chat-area">
                {/* 快捷问题建议 */}
                {messages.length <= 1 && (
                    <div className="quick-questions-container">
                        <h3>💡 试试问我这些问题：</h3>
                        <div className="quick-questions-grid">
                            {quickQuestions.map((question, index) => (
                                <button
                                    key={index}
                                    className="quick-question-btn"
                                    onClick={() => handleQuickQuestion(question)}
                                >
                                    {question}
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {/* 聊天消息列表 */}
                <div className="chat-messages">
                    {messages.map((msg) => (
                        <div key={msg.id} className={`message-item ${msg.sender}`}>
                            <div className="message-avatar">
                                {msg.sender === 'bot' ? 
                                    <div className="bot-avatar">
                                        <span className="avatar-icon">🤖</span>
                                    </div> : 
                                    <div className="user-avatar">
                                        <span className="avatar-icon">👤</span>
                                    </div>
                                }
                            </div>
                            <div className="message-content-wrapper">
                                <div className="message-sender">
                                    {msg.sender === 'bot' ? 'AI助手' : '您'}
                                </div>
                                <div className={`message-bubble ${msg.sender}`}>
                                    <div className="message-text">{msg.text}</div>
                                    <div className="message-footer">
                                        <div className="message-time">{msg.timestamp}</div>
                                        <div className="message-actions">
                                            {msg.sender === 'bot' && (
                                                <>
                                                    <button 
                                                        className="message-action-btn"
                                                        onClick={() => copyToClipboard(msg.text)}
                                                        title="复制"
                                                    >
                                                        📋
                                                    </button>
                                                    <button 
                                                        className="message-action-btn"
                                                        title="点赞"
                                                    >
                                                        👍
                                                    </button>
                                                    <button 
                                                        className="message-action-btn"
                                                        title="点踩"
                                                    >
                                                        👎
                                                    </button>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}

                    {/* 思考过程展示 */}
                    {showThinking && (
                        <div className="thinking-container">
                            <div className="thinking-header">
                                <div className="thinking-icon">🧠</div>
                                <span className="thinking-title">
                                    {deepThinkingMode ? '深度思考中...' : '思考中...'}
                                </span>
                            </div>
                            <div className="thinking-steps">
                                {thinkingSteps.map((step, index) => (
                                    <div key={index} className="thinking-step">
                                        <div className="step-indicator">
                                            <div className="step-dot"></div>
                                            {index < thinkingSteps.length - 1 && <div className="step-line"></div>}
                                        </div>
                                        <div className="step-content">
                                            <span className="step-text">{step}</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <div className="thinking-progress">
                                <div className="progress-bar">
                                    <div 
                                        className="progress-fill"
                                        style={{
                                            width: `${(thinkingSteps.length / (deepThinkingMode ? 5 : 2)) * 100}%`
                                        }}
                                    ></div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* 打字机效果指示器 */}
                    {isTyping && (
                        <div className="typing-indicator-container">
                            <div className="typing-indicator">
                                <span></span>
                                <span></span>
                                <span></span>
                            </div>
                            <span className="typing-text">AI助手正在输入...</span>
                        </div>
                    )}

                    {/* 引用来源展示 */}
                    {citationSources.length > 0 && (
                        <div className="citations-container">
                            <div className="citations-header">
                                <span className="citations-icon">📚</span>
                                <span className="citations-title">参考来源</span>
                            </div>
                            <div className="citations-list">
                                {citationSources.map((source, index) => (
                                    <a 
                                        key={index} 
                                        href={source.url} 
                                        className="citation-item"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                    >
                                        <div className="citation-content">
                                            <span className="citation-title">{source.title}</span>
                                            <div className="citation-relevance">
                                                <div className="relevance-bar">
                                                    <div 
                                                        className="relevance-fill"
                                                        style={{ width: `${source.relevance}%` }}
                                                    ></div>
                                                </div>
                                                <span className="relevance-text">{source.relevance}% 相关</span>
                                            </div>
                                        </div>
                                    </a>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* 自动滚动锚点 */}
                    <div ref={messagesEndRef} className="scroll-anchor" />
                </div>
            </div>

            {/* 输入区域 */}
            <div className="input-area">
                <div className="input-tools">
                    <div className="input-mode-indicator">
                        {deepThinkingMode ? (
                            <span className="deep-thinking-indicator">
                                🧠 深度思考模式已开启
                            </span>
                        ) : (
                            <span className="normal-mode-indicator">
                                ⚡ 快速响应模式
                            </span>
                        )}
                    </div>
                    <div className="word-count">
                        字数: {inputValue.length}
                    </div>
                </div>
                
                <form className="message-form" onSubmit={handleSendMessage}>
                    <div className="input-wrapper">
                        <textarea
                            ref={inputRef}
                            className="message-input"
                            placeholder="输入您的问题... (Enter 发送，Shift+Enter 换行)"
                            value={inputValue}
                            onChange={(e) => setInputValue(e.target.value)}
                            onKeyDown={handleKeyDown}
                            disabled={isLoading}
                            rows={3}
                        />
                        <div className="input-actions">
                            <button 
                                type="button"
                                className="emoji-btn"
                                title="表情"
                            >
                                😊
                            </button>
                            <button 
                                type="button"
                                className="file-btn"
                                title="上传文件"
                            >
                                📎
                            </button>
                        </div>
                    </div>
                    <button 
                        type="submit" 
                        className="send-button"
                        disabled={isLoading || !inputValue.trim()}
                        aria-label="发送消息"
                    >
                        {isLoading ? (
                            <div className="sending-animation">
                                <div className="sending-dots">
                                    <div className="dot"></div>
                                    <div className="dot"></div>
                                    <div className="dot"></div>
                                </div>
                                <span>发送中...</span>
                            </div>
                        ) : (
                            <>
                                <svg className="send-icon" viewBox="0 0 24 24" fill="currentColor">
                                    <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/>
                                </svg>
                                <span>发送</span>
                            </>
                        )}
                    </button>
                </form>
                
                <div className="input-hint">
                    💡 提示：{deepThinkingMode ? 
                        '深度思考模式会进行更全面的分析，但响应时间稍长' : 
                        '快速响应模式适合简单问题，响应速度更快'}
                </div>
            </div>
        </div>
    );
}

export default AgentPage;