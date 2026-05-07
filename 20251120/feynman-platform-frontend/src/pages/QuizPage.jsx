// src/pages/QuizPage.jsx
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import apiClient from '../api/axios';
import { useAuth } from '../context/auth-context';
import DOMPurify from 'dompurify';
import 'katex/dist/katex.min.css';
import KaTeXRenderer from '../components/KaTeXRenderer';

function QuizPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    
    const [knowledgePoint, setKnowledgePoint] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [difficulty, setDifficulty] = useState('medium');
    const [questionType, setQuestionType] = useState('single_choice');
    const [question, setQuestion] = useState(null);
    const [userAnswer, setUserAnswer] = useState('');
    const [submitted, setSubmitted] = useState(false);
    const [result, setResult] = useState(null);
    const [activeTab, setActiveTab] = useState('difficulty');

    // 渲染包含数学公式的文本内容
    const renderMathContent = (content) => {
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
        
        if (inFormula) {
            currentText = '$' + currentText;
        }
        
        if (currentText) {
            parts.push(currentText);
        }
        
        return parts;
    };

    // 加载知识点
    useEffect(() => {
        const fetchKnowledgePoint = async () => {
            setLoading(true);
            setError('');
            try {
                const knowledgePoints = JSON.parse(localStorage.getItem('knowledgePoints') || '[]');
                const foundPoint = knowledgePoints.find(kp => kp._id === id || kp.id === id);
                if (foundPoint) {
                    setKnowledgePoint(foundPoint);
                } else {
                    const res = await apiClient.get(`/knowledge-points/${id}`);
                    if (res.data && res.data.success) {
                        setKnowledgePoint(res.data.data);
                    }
                }
            } catch (err) {
                console.error('获取知识点失败', err);
            } finally {
                setLoading(false);
            }
        };
        fetchKnowledgePoint();
    }, [id]);

    // 生成题目
    const generateQuestion = async () => {
        setLoading(true);
        setError('');
        try {
            const difficultyMap = {
                'easy': '基础',
                'medium': '中等',
                'hard': '困难'
            };
            
            const res = await apiClient.post('/questions/generate', {
                knowledgePointContent: knowledgePoint?.content || knowledgePoint?.title || 'JavaScript基础知识',
                difficulty: difficultyMap[difficulty] || '基础',
                questionType: questionType
            });
            setQuestion(res.data.question);
        } catch (err) {
            console.error('生成题目失败，使用模拟数据', err);
            if (questionType === 'single_choice') {
                setQuestion({
                    id: 'mock-question-1',
                    content: `关于"${knowledgePoint?.title || '这个知识点'}"的选择题。`,
                    options: [
                        '选项A',
                        '选项B',
                        '选项C',
                        '选项D'
                    ],
                    correctAnswer: 'C',
                    difficulty: difficulty,
                    explanation: '这是一道关于该知识点的模拟选择题。'
                });
            } else {
                setQuestion({
                    id: 'mock-question-1',
                    content: `请解释"${knowledgePoint?.title || '这个知识点'}"的核心概念。`,
                    options: [],
                    correctAnswer: `这是关于"${knowledgePoint?.title || '这个知识点'}"的主观题答案示例。`,
                    difficulty: difficulty,
                    explanation: '这是一道关于该知识点的模拟简答题。'
                });
            }
        } finally {
            setLoading(false);
            setSubmitted(false);
            setUserAnswer('');
            setResult(null);
        }
    };

    // 提交答案的处理函数
    const submitAnswer = async () => {
        console.log('submitAnswer函数被调用');
        console.log('当前状态:', { userAnswer, question, loading, submitted });
        setLoading(true);
        setError('');
        
        if (!question) {
            console.error('题目信息不存在');
            setError('题目信息不存在');
            setLoading(false);
            return;
        }
        
        if (!userAnswer) {
            console.error('用户未提供答案');
            setError('请先提供答案');
            setLoading(false);
            return;
        }
        
        try {
            console.log('准备调用API');
            const res = await apiClient.post('/questions/evaluate', {
                questionType: question.type || questionType,
                question: question.content,
                userAnswer: userAnswer,
                correctAnswer: question.correctAnswer || question.answer
            });
            console.log('API调用成功', res.data);
            
            const evaluation = res.data.evaluation;
            setResult({
                score: evaluation.score || (evaluation.correctness === '正确' ? 100 : 0),
                feedback: `你的回答：${userAnswer}`,
                correctAnswer: question.correctAnswer || question.answer,
                evaluation: evaluation.explanation || evaluation,
                explanation: question.explanation || "",
                multidimensional: {
                    correctness: evaluation.correctness,
                    accuracy: evaluation.accuracy,
                    completeness: evaluation.completeness,
                    logic: evaluation.logic
                }
            });
        } catch (err) {
            console.error('评估答案失败，使用模拟数据', err);
            const isMultipleChoice = question.options && question.options.length > 0;
            const isCorrect = isMultipleChoice ? userAnswer === question.correctAnswer : false;
            const randomScore = Math.random() * 100;
            
            setResult({
                score: isMultipleChoice ? (isCorrect ? 100 : 0) : randomScore,
                feedback: `你的回答：${userAnswer}`,
                correctAnswer: question.correctAnswer || question.answer,
                evaluation: isMultipleChoice ? (isCorrect ? "回答正确！" : "回答错误。") : "这是一个基于AI的评估反馈示例。",
                explanation: question.explanation || "",
                multidimensional: {
                    correctness: isMultipleChoice ? (isCorrect ? "正确" : "错误") : "部分正确",
                    accuracy: Math.floor(Math.random() * 100),
                    completeness: Math.floor(Math.random() * 100),
                    logic: Math.floor(Math.random() * 100)
                }
            });
        } finally {
            console.log('更新状态：loading=false, submitted=true');
            setLoading(false);
            setSubmitted(true);
        }
    };

    // 确认加入已复习，更新知识图谱颜色
    const confirmReview = () => {
        try {
            const reviewedPoints = JSON.parse(localStorage.getItem('reviewedKnowledgePoints') || '[]');
            
            const pointId = knowledgePoint?._id || knowledgePoint?.id;
            if (pointId && !reviewedPoints.includes(pointId)) {
                reviewedPoints.push(pointId);
                localStorage.setItem('reviewedKnowledgePoints', JSON.stringify(reviewedPoints));
                alert('已成功将该知识点标记为已复习，知识图谱中对应节点将显示为橙色。');
            } else {
                alert('该知识点已经在已复习列表中。');
            }
        } catch (err) {
            console.error('更新已复习状态失败', err);
            alert('操作失败，请重试。');
        }
    };

    if (loading && !question) {
        return (
            <div style={{ 
                display: 'flex', 
                flexDirection: 'column',
                justifyContent: 'center', 
                alignItems: 'center', 
                height: '100vh',
                background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
                color: '#D6C0EE'
            }}>
                <div style={{ 
                    width: '60px', 
                    height: '60px', 
                    border: '3px solid rgba(192, 174, 214, 0.3)',
                    borderTop: '3px solid #C0AED6',
                    borderRadius: '50%',
                    animation: 'spin 1s linear infinite',
                    marginBottom: '20px'
                }}></div>
                正在加载...
            </div>
        );
    }

    return (
        <div style={{
            width: '100vw',
            minHeight: '100vh',
            backgroundColor: '#0f172a',
            color: '#e2e8f0',
            padding: '20px',
            overflow: 'auto',
            position: 'relative'
        }}>
            {/* 添加关键CSS样式 */}
            <style>{`
                @keyframes spin {
                    0% { transform: rotate(0deg); }
                    100% { transform: rotate(360deg); }
                }
                
                @keyframes twinkle {
                    0% { opacity: 0.5; }
                    50% { opacity: 1; }
                    100% { opacity: 0.5; }
                }
                
                /* 确保文本输入框可以正常交互 */
                textarea, input {
                    pointer-events: auto !important;
                    user-select: text !important;
                }
                
                /* 移除所有可能影响点击的全局样式 */
                .quiz-container * {
                    box-sizing: border-box;
                }
                
                /* 特别确保答案输入框可以点击 */
                .answer-input:not(:disabled) {
                    cursor: text !important;
                }
                
                /* 确保焦点状态正常工作 */
                .answer-input:focus {
                    outline: 2px solid #3b82f6 !important;
                    outline-offset: 2px !important;
                }
            `}</style>
            
            {error && (
                <div style={{
                    backgroundColor: 'rgba(239, 68, 68, 0.1)',
                    color: '#ef4444',
                    padding: '15px',
                    borderRadius: '8px',
                    marginBottom: '20px',
                    border: '1px solid rgba(239, 68, 68, 0.3)'
                }}>
                    {error}
                </div>
            )}
            
            {!question ? (
                // 界面一：选择题型界面
                <div style={{
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    alignItems: 'center',
                    minHeight: '100vh',
                    width: '100%',
                    padding: '20px',
                    boxSizing: 'border-box'
                }}>
                    <div style={{
                        width: '90%',
                        maxWidth: '800px',
                        minHeight: '60vh',
                        background: 'rgba(20, 25, 40, 0.9)',
                        borderRadius: '24px',
                        boxShadow: '0 0 30px rgba(6, 182, 212, 0.2), 0 15px 50px rgba(0, 0, 0, 0.5)',
                        border: '1px solid rgba(6, 182, 212, 0.3)',
                        backdropFilter: 'blur(15px)',
                        display: 'flex',
                        flexDirection: 'column',
                        padding: '40px',
                        position: 'relative'
                    }}>
                        <h1 style={{
                            fontSize: '36px',
                            fontWeight: 'bold',
                            background: 'linear-gradient(135deg, #06b6d4, #3b82f6)',
                            WebkitBackgroundClip: 'text',
                            WebkitTextFillColor: 'transparent',
                            backgroundClip: 'text',
                            marginBottom: '20px',
                            textAlign: 'center'
                        }}>
                            选择测评设置
                        </h1>
                        
                        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
                            <h2 style={{
                                fontSize: '28px',
                                fontWeight: 'bold',
                                color: '#e2e8f0',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '10px'
                            }}>
                                {knowledgePoint?.title || '知识点'} 💡
                            </h2>
                        </div>
                        
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '40px', marginBottom: '40px' }}>
                            <div>
                                <h3 style={{ color: '#e2e8f0', fontSize: '24px', marginBottom: '20px', textAlign: 'center' }}>📊 难度选择</h3>
                                <div style={{ display: 'flex', justifyContent: 'space-around', gap: '20px', margin: '20px 0', flexWrap: 'wrap' }}>
                                    {['easy', 'medium', 'hard'].map((level) => (
                                        <label key={level} style={{
                                            flex: 1,
                                            minWidth: '200px',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            padding: '25px 20px',
                                            border: difficulty === level ? '2px solid #3b82f6' : '2px solid rgba(0, 191, 255, 0.2)',
                                            borderRadius: '16px',
                                            backgroundColor: difficulty === level ? 'rgba(59, 130, 246, 0.2)' : 'rgba(30, 41, 59, 0.8)',
                                            color: '#e2e8f0',
                                            cursor: 'pointer',
                                            fontSize: '20px',
                                            fontWeight: '500',
                                            transition: 'all 0.3s ease'
                                        }}>
                                            <input 
                                                type="radio" 
                                                name="difficulty" 
                                                value={level}
                                                checked={difficulty === level}
                                                onChange={() => setDifficulty(level)}
                                                style={{ marginRight: '15px', accentColor: '#00bfff', width: '20px', height: '20px' }}
                                            />
                                            <span>{level === 'easy' ? '简单' : level === 'medium' ? '中等' : '困难'}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>
                            
                            <div>
                                <h3 style={{ color: '#e2e8f0', fontSize: '24px', marginBottom: '20px', textAlign: 'center' }}>📝 题目类型</h3>
                                <div style={{ display: 'flex', justifyContent: 'space-around', gap: '20px', margin: '20px 0', flexWrap: 'wrap' }}>
                                    {['single_choice', 'short_answer'].map((type) => (
                                        <label key={type} style={{
                                            flex: 1,
                                            minWidth: '200px',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            padding: '25px 20px',
                                            border: questionType === type ? '2px solid #ff9800' : '2px solid rgba(255, 152, 0, 0.2)',
                                            borderRadius: '16px',
                                            backgroundColor: questionType === type ? 'rgba(255, 152, 0, 0.2)' : 'rgba(30, 41, 59, 0.8)',
                                            color: '#e2e8f0',
                                            cursor: 'pointer',
                                            fontSize: '20px',
                                            fontWeight: '500',
                                            transition: 'all 0.3s ease'
                                        }}>
                                            <input 
                                                type="radio" 
                                                name="questionType" 
                                                value={type}
                                                checked={questionType === type}
                                                onChange={() => setQuestionType(type)}
                                                style={{ marginRight: '15px', accentColor: '#ff9800', width: '20px', height: '20px' }}
                                            />
                                            <span>{type === 'single_choice' ? '单选题' : '简答题'}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>
                        </div>
                        
                        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 'auto', paddingTop: '20px' }}>
                            <button 
                                onClick={generateQuestion}
                                disabled={loading}
                                style={{
                                    width: '200px',
                                    height: '50px',
                                    border: 'none',
                                    borderRadius: '25px',
                                    background: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)',
                                    color: 'white',
                                    cursor: loading ? 'not-allowed' : 'pointer',
                                    fontSize: '16px',
                                    fontWeight: '600',
                                    transition: 'all 0.3s ease',
                                    boxShadow: '0 4px 15px rgba(34, 197, 94, 0.3)',
                                    opacity: loading ? 0.7 : 1
                                }}
                            >
                                {loading ? '生成中...' : '🚀 开始测评'}
                            </button>
                        </div>
                    </div>
                </div>
            ) : (
                // 界面二：做题界面
                <div style={{ 
                    display: 'flex', 
                    width: '100%', 
                    minHeight: '100vh',
                    backgroundColor: '#0f172a', 
                    color: '#e2e8f0',
                    gap: '20px'
                }}>
                    {/* 左侧40% - 题目和选项 */}
                    <div style={{ 
                        flex: '0 0 40%',
                        padding: '40px', 
                        backgroundColor: 'rgba(30, 41, 59, 0.95)', 
                        borderRadius: '12px', 
                        border: '1px solid rgba(0, 255, 255, 0.3)',
                        display: 'flex',
                        flexDirection: 'column'
                    }}>
                        <div style={{ marginBottom: '30px' }}>
                            <h1 style={{ fontSize: '32px', fontWeight: 'bold', color: '#06b6d4' }}>题目</h1>
                        </div>
                        
                        <div style={{ marginBottom: '25px' }}>
                            <div style={{ fontSize: '24px', lineHeight: '1.8', color: '#f1f5f9', marginBottom: '20px' }}>
                                {renderMathContent(question.content)}
                            </div>
                        </div>
                        
                        <div style={{ marginBottom: '25px', flex: 1 }}>
                            <h2 style={{ fontSize: '20px', color: '#e2e8f0', marginBottom: '20px' }}>你的答案</h2>
                            
                            {question.options && question.options.length > 0 ? (
                                // 选择题选项
                                <div style={{ margin: '25px 0' }}>
                                    {question.options.map((option, index) => {
                                        const optionLetter = String.fromCharCode(65 + index);
                                        const isCorrect = submitted && optionLetter === (question.correctAnswer || question.answer);
                                        const isSelected = userAnswer === optionLetter;
                                        
                                        return (
                                            <div 
                                                key={index}
                                                onClick={() => {
                                                    if (!submitted) {
                                                        console.log('选择了选项:', optionLetter);
                                                        setUserAnswer(optionLetter);
                                                    }
                                                }}
                                                style={{
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    padding: '18px 25px',
                                                    border: isSelected ? '2px solid #3b82f6' : '2px solid rgba(33, 150, 243, 0.3)',
                                                    borderRadius: '10px',
                                                    marginBottom: '15px',
                                                    cursor: !submitted ? 'pointer' : 'default',
                                                    backgroundColor: isSelected ? 'rgba(59, 130, 246, 0.2)' : 'rgba(30, 41, 59, 0.9)',
                                                    transition: 'all 0.3s ease'
                                                }}
                                            >
                                                <div style={{ marginRight: '15px', fontSize: '20px', fontWeight: 'bold' }}>
                                                    {submitted ? (isCorrect ? '✅' : (isSelected ? '❌' : optionLetter)) : optionLetter}
                                                </div>
                                                <div style={{ fontSize: '16px', color: '#e2e8f0' }}>
                                                    {renderMathContent(option)}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            ) : (
                                // 简答题输入框 - 修复这里
                                <textarea
                                    value={userAnswer}
                                    onChange={(e) => {
                                        console.log('textarea onChange:', e.target.value);
                                        setUserAnswer(e.target.value);
                                    }}
                                    onFocus={(e) => {
                                        console.log('textarea focused');
                                        e.target.style.borderColor = '#3b82f6';
                                        e.target.style.boxShadow = '0 0 0 2px rgba(59, 130, 246, 0.2)';
                                    }}
                                    onBlur={(e) => {
                                        e.target.style.borderColor = '#475569';
                                        e.target.style.boxShadow = 'none';
                                    }}
                                    placeholder="请输入你的答案..."
                                    rows={8}
                                    disabled={submitted}
                                    style={{
                                        width: '100%',
                                        padding: '15px',
                                        borderRadius: '8px',
                                        backgroundColor: '#1e293b',
                                        color: 'white',
                                        border: '2px solid #475569',
                                        fontSize: '16px',
                                        resize: 'vertical',
                                        minHeight: '200px',
                                        outline: 'none',
                                        transition: 'all 0.3s ease',
                                        fontFamily: 'inherit',
                                        lineHeight: '1.5',
                                        pointerEvents: submitted ? 'none' : 'auto',
                                        opacity: submitted ? 0.7 : 1
                                    }}
                                />
                            )}
                            
                            {!submitted && (
                                <button 
                                    onClick={submitAnswer}
                                    disabled={loading || !userAnswer.trim()}
                                    style={{
                                        padding: '14px 32px',
                                        backgroundColor: loading || !userAnswer.trim() ? '#64748b' : '#3b82f6',
                                        color: 'white',
                                        border: 'none',
                                        borderRadius: '8px',
                                        cursor: loading || !userAnswer.trim() ? 'not-allowed' : 'pointer',
                                        fontSize: '18px',
                                        fontWeight: 'bold',
                                        marginTop: '20px',
                                        opacity: loading || !userAnswer.trim() ? 0.7 : 1,
                                        transition: 'all 0.3s ease'
                                    }}
                                >
                                    {loading ? '提交中...' : '💡 提交答案'}
                                </button>
                            )}
                        </div>
                        
                        {submitted && (
                            <div style={{ display: 'flex', gap: '20px', marginTop: '25px', flexWrap: 'wrap' }}>
                                <button 
                                    onClick={() => {
                                        setSubmitted(false);
                                        setUserAnswer('');
                                    }}
                                    disabled={loading}
                                    style={{
                                        flex: 1,
                                        minWidth: '200px',
                                        padding: '15px 32px',
                                        background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                                        color: 'white',
                                        border: 'none',
                                        borderRadius: '10px',
                                        cursor: 'pointer',
                                        fontSize: '18px',
                                        fontWeight: '600',
                                        transition: 'all 0.3s ease'
                                    }}
                                >
                                    重新做这道题
                                </button>
                                <button 
                                    onClick={() => {
                                        setQuestion(null);
                                        setUserAnswer('');
                                        setSubmitted(false);
                                        setResult(null);
                                    }}
                                    style={{
                                        flex: 1,
                                        minWidth: '200px',
                                        padding: '15px 32px',
                                        background: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)',
                                        color: 'white',
                                        border: 'none',
                                        borderRadius: '10px',
                                        cursor: 'pointer',
                                        fontSize: '18px',
                                        fontWeight: '600',
                                        transition: 'all 0.3s ease'
                                    }}
                                >
                                    🆕 生成新题目
                                </button>
                            </div>
                        )}
                    </div>
                    
                    {/* 右侧60% - 标签页 */}
                    <div style={{
                        flex: '0 0 60%',
                        padding: '40px',
                        backgroundColor: 'rgba(30, 41, 59, 0.95)',
                        borderRadius: '12px',
                        border: '1px solid rgba(0, 255, 255, 0.3)',
                        display: 'flex',
                        flexDirection: 'column'
                    }}>
                        <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
                            {['difficulty', 'answer', 'stats'].map((tab) => (
                                <button 
                                    key={tab}
                                    onClick={() => setActiveTab(tab)}
                                    style={{
                                        padding: '10px 20px',
                                        backgroundColor: activeTab === tab ? '#3b82f6' : '#475569',
                                        color: 'white',
                                        border: 'none',
                                        borderRadius: '6px',
                                        cursor: 'pointer',
                                        fontSize: '16px',
                                        transition: 'all 0.3s ease'
                                    }}
                                >
                                    {tab === 'difficulty' ? '难度控制' : 
                                     tab === 'answer' ? '答案解析' : '学习统计'}
                                </button>
                            ))}
                        </div>
                        
                        <div style={{ 
                            flex: 1,
                            padding: '30px', 
                            backgroundColor: 'rgba(45, 55, 72, 0.9)', 
                            borderRadius: '12px',
                            border: '1px solid rgba(0, 255, 255, 0.2)',
                            overflowY: 'auto'
                        }}>
                            {activeTab === 'difficulty' && (
                                <div>
                                    <h2>调整难度</h2>
                                    <div style={{ margin: '20px 0' }}>
                                        {['easy', 'medium', 'hard'].map((level) => (
                                            <label key={level} style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                padding: '12px 15px',
                                                border: '2px solid rgba(0, 255, 255, 0.2)',
                                                borderRadius: '8px',
                                                marginBottom: '10px',
                                                cursor: 'pointer',
                                                backgroundColor: 'rgba(30, 41, 59, 0.8)',
                                                transition: 'all 0.3s ease'
                                            }}>
                                                <input 
                                                    type="radio" 
                                                    name="difficulty-control" 
                                                    value={level}
                                                    checked={difficulty === level}
                                                    onChange={() => {
                                                        setDifficulty(level);
                                                        setQuestion(null);
                                                        setUserAnswer('');
                                                        setSubmitted(false);
                                                        setResult(null);
                                                    }}
                                                    style={{ marginRight: '15px', accentColor: '#06b6d4' }}
                                                />
                                                <span>{level === 'easy' ? '简单' : level === 'medium' ? '中等' : '困难'}</span>
                                            </label>
                                        ))}
                                    </div>
                                    <p style={{ fontSize: '14px', color: '#94a3b8' }}>切换难度将重新生成题目</p>
                                </div>
                            )}
                            
                            {activeTab === 'answer' && (
                                <div>
                                    {submitted && result ? (
                                        <div>
                                            <h2>测评结果</h2>
                                            <div style={{ fontSize: '36px', fontWeight: 'bold', color: '#22c55e', marginBottom: '15px' }}>
                                                得分: {Math.round(result.score)}分
                                            </div>
                                            
                                            {result.multidimensional && (
                                                <div style={{ 
                                                    backgroundColor: 'rgba(30, 41, 59, 0.9)', 
                                                    padding: '20px', 
                                                    borderRadius: '10px',
                                                    margin: '20px 0',
                                                    border: '1px solid rgba(0, 255, 255, 0.2)'
                                                }}>
                                                    <h3>多维度评分</h3>
                                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '25px', marginTop: '15px' }}>
                                                        {result.multidimensional.correctness && (
                                                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                                <span style={{ fontWeight: 'bold', color: '#cbd5e1' }}>正确性:</span>
                                                                <span style={{ color: '#06b6d4', fontWeight: '600' }}>{result.multidimensional.correctness}</span>
                                                            </div>
                                                        )}
                                                        {result.multidimensional.accuracy !== undefined && (
                                                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                                <span style={{ fontWeight: 'bold', color: '#cbd5e1' }}>准确性:</span>
                                                                <span style={{ color: '#06b6d4', fontWeight: '600' }}>{Math.round(result.multidimensional.accuracy)}分</span>
                                                            </div>
                                                        )}
                                                        {result.multidimensional.completeness !== undefined && (
                                                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                                <span style={{ fontWeight: 'bold', color: '#cbd5e1' }}>完整性:</span>
                                                                <span style={{ color: '#06b6d4', fontWeight: '600' }}>{Math.round(result.multidimensional.completeness)}分</span>
                                                            </div>
                                                        )}
                                                        {result.multidimensional.logic !== undefined && (
                                                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                                <span style={{ fontWeight: 'bold', color: '#cbd5e1' }}>逻辑性:</span>
                                                                <span style={{ color: '#06b6d4', fontWeight: '600' }}>{Math.round(result.multidimensional.logic)}分</span>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            )}
                                            
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '25px' }}>
                                                <div>
                                                    <h3>正确答案</h3>
                                                    <div style={{ 
                                                        backgroundColor: 'rgba(30, 41, 59, 0.8)', 
                                                        padding: '15px 20px', 
                                                        borderRadius: '8px',
                                                        border: '1px solid rgba(0, 255, 255, 0.2)',
                                                        color: '#e2e8f0',
                                                        lineHeight: '1.8'
                                                    }}>
                                                        {question.options && question.options.length > 0 ? (
                                                            <div>{renderMathContent(question.options[question.correctAnswer.charCodeAt(0) - 65])}</div>
                                                        ) : (
                                                            <div>{renderMathContent(result.correctAnswer || question.correctAnswer || question.answer)}</div>
                                                        )}
                                                    </div>
                                                </div>
                                                
                                                <div>
                                                    <h3>你的回答</h3>
                                                    <div style={{ 
                                                        backgroundColor: 'rgba(30, 41, 59, 0.8)', 
                                                        padding: '15px 20px', 
                                                        borderRadius: '8px',
                                                        border: '1px solid rgba(0, 255, 255, 0.2)',
                                                        color: '#e2e8f0',
                                                        lineHeight: '1.8'
                                                    }}>
                                                        {userAnswer}
                                                    </div>
                                                </div>
                                                
                                                <div>
                                                    <h3>评估</h3>
                                                    <div style={{ 
                                                        backgroundColor: 'rgba(30, 41, 59, 0.8)', 
                                                        padding: '15px 20px', 
                                                        borderRadius: '8px',
                                                        border: '1px solid rgba(0, 255, 255, 0.2)',
                                                        color: '#e2e8f0',
                                                        lineHeight: '1.8'
                                                    }}>
                                                        {renderMathContent(result.evaluation)}
                                                    </div>
                                                </div>
                                                
                                                <div>
                                                    <h3>详细解析</h3>
                                                    <div style={{ 
                                                        backgroundColor: 'rgba(30, 41, 59, 0.8)', 
                                                        padding: '15px 20px', 
                                                        borderRadius: '8px',
                                                        border: '1px solid rgba(251, 191, 36, 0.3)',
                                                        color: '#e2e8f0',
                                                        lineHeight: '1.8'
                                                    }}>
                                                        {renderMathContent(result.explanation)}
                                                    </div>
                                                </div>
                                            </div>
                                            
                                            <div style={{ marginTop: '25px' }}>
                                                <button 
                                                    onClick={confirmReview}
                                                    style={{
                                                        padding: '12px 24px',
                                                        background: 'linear-gradient(135deg, #ff7f00 0%, #ff5722 100%)',
                                                        color: 'white',
                                                        border: 'none',
                                                        borderRadius: '10px',
                                                        cursor: 'pointer',
                                                        fontSize: '16px',
                                                        fontWeight: '600',
                                                        transition: 'all 0.3s ease',
                                                        boxShadow: '0 4px 15px rgba(255, 127, 0, 0.3)'
                                                    }}
                                                >
                                                    确认加入已复习
                                                </button>
                                                <p style={{ fontSize: '14px', color: '#94a3b8', marginTop: '8px' }}>
                                                    加入后，知识图谱中对应节点将显示为橙色
                                                </p>
                                            </div>
                                        </div>
                                    ) : (
                                        <div style={{ textAlign: 'center', padding: '60px 0', color: '#94a3b8' }}>
                                            <p>提交答案后查看解析</p>
                                        </div>
                                    )}
                                </div>
                            )}
                            
                            {activeTab === 'stats' && (
                                <div>
                                    <div style={{ marginBottom: '30px' }}>
                                        <h1 style={{ fontSize: '32px', fontWeight: 'bold', color: '#06b6d4' }}>学习统计</h1>
                                    </div>
                                    <div style={{ 
                                        display: 'grid', 
                                        gridTemplateColumns: 'repeat(2, 1fr)', 
                                        gap: '20px', 
                                        marginBottom: '30px' 
                                    }}>
                                        <div style={{ 
                                            background: 'linear-gradient(135deg, rgba(6, 182, 212, 0.1) 0%, rgba(8, 145, 178, 0.1) 100%)',
                                            padding: '30px',
                                            borderRadius: '12px',
                                            border: '1px solid rgba(6, 182, 212, 0.3)',
                                            textAlign: 'center'
                                        }}>
                                            <div style={{ fontSize: '36px', fontWeight: 'bold', color: '#06b6d4' }}>85%</div>
                                            <div style={{ fontSize: '16px', color: '#94a3b8', marginTop: '10px' }}>正确率</div>
                                        </div>
                                        <div style={{ 
                                            background: 'linear-gradient(135deg, rgba(6, 182, 212, 0.1) 0%, rgba(8, 145, 178, 0.1) 100%)',
                                            padding: '30px',
                                            borderRadius: '12px',
                                            border: '1px solid rgba(6, 182, 212, 0.3)',
                                            textAlign: 'center'
                                        }}>
                                            <div style={{ fontSize: '36px', fontWeight: 'bold', color: '#06b6d4' }}>12</div>
                                            <div style={{ fontSize: '16px', color: '#94a3b8', marginTop: '10px' }}>已做题数</div>
                                        </div>
                                        <div style={{ 
                                            background: 'linear-gradient(135deg, rgba(6, 182, 212, 0.1) 0%, rgba(8, 145, 178, 0.1) 100%)',
                                            padding: '30px',
                                            borderRadius: '12px',
                                            border: '1px solid rgba(6, 182, 212, 0.3)',
                                            textAlign: 'center'
                                        }}>
                                            <div style={{ fontSize: '36px', fontWeight: 'bold', color: '#06b6d4' }}>10</div>
                                            <div style={{ fontSize: '16px', color: '#94a3b8', marginTop: '10px' }}>正确题数</div>
                                        </div>
                                        <div style={{ 
                                            background: 'linear-gradient(135deg, rgba(6, 182, 212, 0.1) 0%, rgba(8, 145, 178, 0.1) 100%)',
                                            padding: '30px',
                                            borderRadius: '12px',
                                            border: '1px solid rgba(6, 182, 212, 0.3)',
                                            textAlign: 'center'
                                        }}>
                                            <div style={{ fontSize: '36px', fontWeight: 'bold', color: '#06b6d4' }}>2</div>
                                            <div style={{ fontSize: '16px', color: '#94a3b8', marginTop: '10px' }}>错误题数</div>
                                        </div>
                                    </div>
                                    
                                    <div style={{ marginBottom: '30px' }}>
                                        <h3 style={{ color: '#06b6d4', marginBottom: '20px' }}>知识点掌握进度</h3>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                                            <div>
                                                <div style={{ color: '#cbd5e1', fontWeight: '600', marginBottom: '5px' }}>
                                                    {knowledgePoint?.title || '当前知识点'}
                                                </div>
                                                <div style={{ 
                                                    width: '100%', 
                                                    height: '20px', 
                                                    background: 'rgba(30, 41, 59, 0.8)', 
                                                    borderRadius: '10px',
                                                    overflow: 'hidden',
                                                    border: '1px solid rgba(0, 255, 255, 0.2)'
                                                }}>
                                                    <div style={{ 
                                                        width: '65%', 
                                                        height: '100%', 
                                                        background: 'linear-gradient(90deg, #06b6d4 0%, #0891b2 100%)',
                                                        borderRadius: '10px'
                                                    }}></div>
                                                </div>
                                                <div style={{ fontSize: '14px', color: '#94a3b8', textAlign: 'right', marginTop: '5px' }}>65% 已掌握</div>
                                            </div>
                                        </div>
                                    </div>
                                    
                                    <div>
                                        <h3 style={{ color: '#06b6d4', marginBottom: '20px' }}>知识点掌握情况</h3>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                                            {[
                                                { name: 'React基础', progress: 70, color: '#4CAF50' },
                                                { name: 'Hooks', progress: 50, color: '#FFC107' },
                                                { name: '状态管理', progress: 40, color: '#FF5722' }
                                            ].map((item, index) => (
                                                <div key={index} style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                                                    <div style={{ flex: '0 0 100px', color: '#cbd5e1', fontWeight: '600' }}>{item.name}</div>
                                                    <div style={{ 
                                                        flex: 1, 
                                                        height: '15px', 
                                                        background: 'rgba(30, 41, 59, 0.8)', 
                                                        borderRadius: '10px',
                                                        overflow: 'hidden',
                                                        border: '1px solid rgba(0, 255, 255, 0.2)'
                                                    }}>
                                                        <div style={{ 
                                                            width: `${item.progress}%`, 
                                                            height: '100%', 
                                                            backgroundColor: item.color,
                                                            borderRadius: '10px'
                                                        }}></div>
                                                    </div>
                                                    <div style={{ flex: '0 0 50px', fontSize: '14px', color: '#94a3b8' }}>{item.progress}%</div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default QuizPage;