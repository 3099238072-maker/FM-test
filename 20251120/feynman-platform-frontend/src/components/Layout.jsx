import { Link, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/auth-context';
import { useUserSettings } from '/src/context/user-settings-context.jsx';

function Layout() {
  const { user, logout, isAuthenticated } = useAuth();
  const { settings, updateFontSize, fontSizeMap } = useUserSettings();
  const navigate = useNavigate();

  // 处理登出逻辑
  const handleLogout = () => {
    logout();
    navigate('/login'); // 登出后跳转到登录页
  };

  // 处理字体大小变化
  const handleFontSizeChange = (e) => {
    updateFontSize(e.target.value);
  };

  return (
    <div className="app-layout">
      <nav style={{ 
        background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)', 
        padding: '1rem 2rem',
        borderBottom: '2px solid rgba(0, 255, 255, 0.2)',
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.3)'
      }}>
        <Link 
          to="/" 
          style={{ 
            marginRight: '2rem',
            color: '#06b6d4',
            textDecoration: 'none',
            fontSize: '1.2rem',
            fontWeight: 'bold',
            textShadow: '0 0 10px rgba(6, 182, 212, 0.5)',
            transition: 'all 0.3s ease'
          }}
          onMouseEnter={(e) => e.target.style.color = '#22d3ee'}
          onMouseLeave={(e) => e.target.style.color = '#06b6d4'}
        >
          主页
        </Link>
        {isAuthenticated && (
          <Link 
            to="/agent" 
            style={{ 
              marginRight: '2rem',
              color: '#06b6d4',
              textDecoration: 'none',
              fontSize: '1.1rem',
              transition: 'all 0.3s ease'
            }}
            onMouseEnter={(e) => e.target.style.color = '#22d3ee'}
            onMouseLeave={(e) => e.target.style.color = '#06b6d4'}
          >
            AI助手
          </Link> // 新增导航链接
        )}
        {isAuthenticated && (
          <Link 
            to="/graph" 
            style={{ 
              marginRight: '2rem',
              color: '#06b6d4',
              textDecoration: 'none',
              fontSize: '1.1rem',
              transition: 'all 0.3s ease'
            }}
            onMouseEnter={(e) => e.target.style.color = '#22d3ee'}
            onMouseLeave={(e) => e.target.style.color = '#06b6d4'}
          >
            知识图谱
          </Link> // 新增导航链接
        )}
        
        {/* 字体大小调整控件 */}
        {isAuthenticated && (
          <select 
            value={settings.fontSize} 
            onChange={handleFontSizeChange}
            style={{ 
              marginRight: '2rem',
              padding: '0.5rem 1rem',
              borderRadius: '8px',
              border: '2px solid rgba(0, 255, 255, 0.3)',
              backgroundColor: '#1e293b',
              color: '#e2e8f0',
              fontSize: '1rem',
              cursor: 'pointer',
              transition: 'all 0.3s ease',
              outline: 'none'
            }}
            onFocus={(e) => e.target.style.boxShadow = '0 0 15px rgba(6, 182, 212, 0.5)'}
            onBlur={(e) => e.target.style.boxShadow = 'none'}
          >
            <option value="small" style={{ backgroundColor: '#1e293b', color: '#e2e8f0' }}>小号</option>
            <option value="medium" style={{ backgroundColor: '#1e293b', color: '#e2e8f0' }}>中号</option>
            <option value="large" style={{ backgroundColor: '#1e293b', color: '#e2e8f0' }}>大号</option>
            <option value="xlarge" style={{ backgroundColor: '#1e293b', color: '#e2e8f0' }}>特大号</option>
          </select>
        )}
        
        {/* 根据登录状态显示不同导航项 */}
        {isAuthenticated ? (
          <>
            <span style={{ 
              marginRight: '2rem',
              color: '#94a3b8',
              fontSize: '1rem'
            }}>
              欢迎，{user?.username || user?.name || user?.email}
            </span>
            <button 
              onClick={handleLogout} 
              style={{ 
                border: '2px solid rgba(239, 68, 68, 0.5)',
                background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.1) 0%, rgba(220, 38, 38, 0.1) 100%)',
                color: '#ef4444',
                padding: '0.5rem 1.5rem',
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '1rem',
                fontWeight: 'bold',
                transition: 'all 0.3s ease',
                outline: 'none'
              }}
              onMouseEnter={(e) => {
                e.target.style.boxShadow = '0 0 15px rgba(239, 68, 68, 0.5)';
                e.target.style.color = '#fca5a5';
              }}
              onMouseLeave={(e) => {
                e.target.style.boxShadow = 'none';
                e.target.style.color = '#ef4444';
              }}
            >
              退出登录
            </button>
          </>
        ) : (
          <>
            <Link 
              to="/login" 
              style={{ 
                marginRight: '2rem',
                color: '#06b6d4',
                textDecoration: 'none',
                fontSize: '1.1rem',
                transition: 'all 0.3s ease'
              }}
              onMouseEnter={(e) => e.target.style.color = '#22d3ee'}
              onMouseLeave={(e) => e.target.style.color = '#06b6d4'}
            >
              登录
            </Link>
            <Link 
              to="/register" 
              style={{ 
                color: '#06b6d4',
                textDecoration: 'none',
                fontSize: '1.1rem',
                transition: 'all 0.3s ease'
              }}
              onMouseEnter={(e) => e.target.style.color = '#22d3ee'}
              onMouseLeave={(e) => e.target.style.color = '#06b6d4'}
            >
              注册
            </Link>
          </>
        )}
      </nav>
      
      {/* 应用字体大小设置到main元素 */}
      <main style={{ 
        padding: '2rem',
        fontSize: fontSizeMap[settings.fontSize] || fontSizeMap.medium,
        minHeight: 'calc(100vh - 80px)'
      }}>
        <Outlet />
      </main>
    </div>
  );
}

export default Layout;