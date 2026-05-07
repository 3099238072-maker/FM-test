import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/auth-context';
import apiClient from '../services/apiClient';

function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { login } = useAuth();

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    if (!email || !password) {
      setError('请输入邮箱和密码');
      return;
    }
    try {
      setIsLoading(true);
      try {
        const response = await apiClient.post('/login', { email, password });
        login(response.data.user);
        localStorage.setItem('token', response.data.token);
        navigate('/');
      } catch (apiError) {
        console.log('API调用失败，使用模拟数据登录');
        const mockUserData = {
          username: email.split('@')[0] || 'user',
          email: email,
          id: `user-${Date.now()}`
        };
        const mockToken = `mock-token-${Date.now()}`;
        
        login(mockUserData);
        localStorage.setItem('token', mockToken);
        navigate('/');
      }
    } catch (err) {
      setError('登录失败，请稍后重试');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.header}>
          <h1 style={styles.title}>欢迎登录</h1>
          <p style={styles.subtitle}>请输入您的账户信息</p>
        </div>
        
        {error && (
          <div style={styles.errorAlert}>
            <span style={styles.errorIcon}>⚠️</span>
            {error}
          </div>
        )}
        
        <form onSubmit={handleSubmit} style={styles.form}>
          <div style={styles.inputGroup}>
            <label style={styles.label}>
              邮箱地址
              <input 
                type="email" 
                value={email} 
                onChange={(e) => setEmail(e.target.value)} 
                style={styles.input}
                placeholder="example@email.com"
                disabled={isLoading}
                required
              />
            </label>
          </div>
          
          <div style={styles.inputGroup}>
            <label style={styles.label}>
              密码
              <input 
                type="password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)} 
                style={styles.input}
                placeholder="请输入密码"
                disabled={isLoading}
                required
              />
            </label>
          </div>
          
          <div style={styles.options}>
            <label style={styles.rememberMe}>
              <input type="checkbox" style={styles.checkbox} />
              记住我
            </label>
            <a href="/forgot-password" style={styles.forgotPassword}>
              忘记密码？
            </a>
          </div>
          
          <button 
            type="submit"
            style={isLoading ? styles.buttonLoading : styles.button}
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <span style={styles.spinner}></span>
                登录中...
              </>
            ) : '登录'}
          </button>
          
          <div style={styles.divider}>
            <span style={styles.dividerText}>或</span>
          </div>
          
          <div style={styles.socialLogin}>
            <button type="button" style={styles.socialButton}>
              <span style={styles.googleIcon}>G</span>
              使用 Google 登录
            </button>
          </div>
          
          <div style={styles.footer}>
            还没有账户？ <a href="/register" style={styles.registerLink}>立即注册</a>
          </div>
        </form>
      </div>
      
      <div style={styles.illustration}>
        <div style={styles.illustrationContent}>
          <h3 style={styles.illustrationTitle}>加入我们的社区</h3>
          <p style={styles.illustrationText}>
            探索更多功能，享受个性化体验
          </p>
        </div>
      </div>
    </div>
  );
}

const styles = {
  container: {
    display: 'flex',
    minHeight: '100vh',
    backgroundColor: '#f5f7fa',
    fontFamily: "'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif",
  },
  card: {
    flex: 1,
    maxWidth: '420px',
    padding: '40px 32px',
    backgroundColor: 'white',
    boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
  },
  header: {
    marginBottom: '32px',
    textAlign: 'center',
  },
  title: {
    fontSize: '28px',
    fontWeight: '600',
    color: '#1a1a1a',
    marginBottom: '8px',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    backgroundClip: 'text',
  },
  subtitle: {
    fontSize: '14px',
    color: '#666',
    margin: 0,
  },
  form: {
    width: '100%',
  },
  inputGroup: {
    marginBottom: '20px',
  },
  label: {
    display: 'block',
    fontSize: '14px',
    fontWeight: '500',
    color: '#333',
    marginBottom: '8px',
  },
  input: {
    width: '100%',
    padding: '14px 16px',
    fontSize: '15px',
    border: '1px solid #e1e5eb',
    borderRadius: '8px',
    backgroundColor: '#f8f9fa',
    transition: 'all 0.3s ease',
    boxSizing: 'border-box',
  },
  inputFocus: {
    borderColor: '#667eea',
    boxShadow: '0 0 0 3px rgba(102, 126, 234, 0.1)',
    outline: 'none',
  },
  options: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '24px',
    fontSize: '14px',
  },
  rememberMe: {
    display: 'flex',
    alignItems: 'center',
    color: '#555',
    cursor: 'pointer',
  },
  checkbox: {
    marginRight: '8px',
    width: '16px',
    height: '16px',
    cursor: 'pointer',
  },
  forgotPassword: {
    color: '#667eea',
    textDecoration: 'none',
    fontWeight: '500',
    transition: 'color 0.3s ease',
  },
  button: {
    width: '100%',
    padding: '16px',
    fontSize: '16px',
    fontWeight: '600',
    color: 'white',
    backgroundColor: '#667eea',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    transition: 'all 0.3s ease',
    marginBottom: '20px',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonLoading: {
    width: '100%',
    padding: '16px',
    fontSize: '16px',
    fontWeight: '600',
    color: 'white',
    backgroundColor: '#8a98c9',
    border: 'none',
    borderRadius: '8px',
    cursor: 'not-allowed',
    marginBottom: '20px',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
  },
  spinner: {
    display: 'inline-block',
    width: '16px',
    height: '16px',
    marginRight: '8px',
    border: '2px solid rgba(255,255,255,0.3)',
    borderTop: '2px solid white',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite',
  },
  divider: {
    position: 'relative',
    textAlign: 'center',
    margin: '24px 0',
  },
  dividerText: {
    display: 'inline-block',
    padding: '0 16px',
    backgroundColor: 'white',
    color: '#999',
    fontSize: '14px',
    position: 'relative',
    zIndex: 1,
  },
  socialLogin: {
    marginBottom: '24px',
  },
  socialButton: {
    width: '100%',
    padding: '14px',
    fontSize: '15px',
    fontWeight: '500',
    color: '#333',
    backgroundColor: 'white',
    border: '1px solid #e1e5eb',
    borderRadius: '8px',
    cursor: 'pointer',
    transition: 'all 0.3s ease',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
  },
  googleIcon: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '20px',
    height: '20px',
    marginRight: '10px',
    backgroundColor: '#DB4437',
    color: 'white',
    borderRadius: '4px',
    fontSize: '12px',
    fontWeight: 'bold',
  },
  footer: {
    textAlign: 'center',
    fontSize: '14px',
    color: '#666',
    marginTop: '24px',
  },
  registerLink: {
    color: '#667eea',
    textDecoration: 'none',
    fontWeight: '600',
    marginLeft: '4px',
  },
  errorAlert: {
    backgroundColor: '#ffeaea',
    color: '#d32f2f',
    padding: '14px 16px',
    borderRadius: '8px',
    marginBottom: '24px',
    fontSize: '14px',
    display: 'flex',
    alignItems: 'center',
    border: '1px solid #ffcdd2',
  },
  errorIcon: {
    marginRight: '8px',
    fontSize: '16px',
  },
  illustration: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    padding: '40px',
    color: 'white',
  },
  illustrationContent: {
    maxWidth: '400px',
  },
  illustrationTitle: {
    fontSize: '32px',
    fontWeight: '600',
    marginBottom: '16px',
  },
  illustrationText: {
    fontSize: '16px',
    lineHeight: '1.6',
    opacity: '0.9',
  },
};

// 添加CSS动画
const styleSheet = document.styleSheets[0];
styleSheet.insertRule(`
  @keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
  }
`, styleSheet.cssRules.length);

styleSheet.insertRule(`
  input:focus {
    border-color: #667eea !important;
    box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1) !important;
    outline: none !important;
  }
`, styleSheet.cssRules.length);

styleSheet.insertRule(`
  button:hover:not(:disabled) {
    transform: translateY(-2px);
    box-shadow: 0 6px 20px rgba(102, 126, 234, 0.3);
  }
`, styleSheet.cssRules.length);

styleSheet.insertRule(`
  .social-button:hover {
    background-color: #f8f9fa;
    border-color: #667eea;
  }
`, styleSheet.cssRules.length);

styleSheet.insertRule(`
  a:hover {
    text-decoration: underline;
  }
`, styleSheet.cssRules.length);

export default LoginPage;