import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/auth-context';
import apiClient from '../services/apiClient';

function RegisterPage() {
    // 添加username字段，后端API需要3个必需字段
    const [form, setForm] = useState({ email: '', password: '', username: '' });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const { login } = useAuth();
    const navigate = useNavigate();

    async function handleSubmit(e) {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            console.log('注册表单数据:', form);
            // 先调用注册接口
            await apiClient.post('/register', form);
            console.log('注册成功');
            
            // 注册成功后，自动使用相同的凭据调用登录接口
            const loginRes = await apiClient.post('/login', form);
            console.log('登录成功响应:', loginRes.data);
            
            // 存储token和user信息
            localStorage.setItem('token', loginRes.data.token);
            localStorage.setItem('user', JSON.stringify(loginRes.data.user));
            
            // 调用login函数更新认证状态
            login(loginRes.data.user);
            
            // 使用setTimeout确保状态更新完成后再跳转
            setTimeout(() => {
                navigate('/');
            }, 100);
        } catch (err) {
            console.error('操作失败错误:', err);
            console.error('错误响应数据:', err.response?.data);
            setError(err.response?.data?.message || '操作失败，请重试');
        } finally {
            setLoading(false);
        }
    }

    return (
        <div style={{ maxWidth: 350, margin: '40px auto', padding: 32, background: '#fff', borderRadius: 12 }}>
            <h2 style={{ marginBottom: 18 }}>注册</h2>
            <form onSubmit={handleSubmit}>
                <input
                    type="email"
                    placeholder="邮箱"
                    value={form.email}
                    onChange={e => setForm({ ...form, email: e.target.value })}
                    style={{ width: '100%', padding: 10, marginBottom: 12 }}
                    required
                />
                <input
                    type="password"
                    placeholder="密码"
                    value={form.password}
                    onChange={e => setForm({ ...form, password: e.target.value })}
                    style={{ width: '100%', padding: 10, marginBottom: 12 }}
                    required
                />
                <input
                    type="text"
                    placeholder="用户名"
                    value={form.username}
                    onChange={e => setForm({ ...form, username: e.target.value })}
                    style={{ width: '100%', padding: 10, marginBottom: 12 }}
                    required
                />
                <button type="submit" disabled={loading} style={{ width: '100%', padding: 10 }}>
                    {loading ? '注册中...' : '注册'}
                </button>
            </form>
            {error && <div style={{ color: 'red', marginTop: 12 }}>{error}</div>}
            <div style={{ marginTop: 12 }}>
                已有账号？ <a href="/login">去登录</a>
            </div>
        </div>
    );
}

export default RegisterPage;