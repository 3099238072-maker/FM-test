import React, { createContext, useState, useEffect, useContext } from 'react';
import { useAuth } from './auth-context'; // 保留认证上下文依赖
import { fetchUserProfile } from '../services/apiClient';

// 仅创建一次用户设置Context（解决重复定义问题）
const UserSettingsContext = createContext(null);

// 字体大小配置映射（使用rem单位，更适配响应式布局）
const fontSizeMap = {
  small: '0.875rem',
  medium: '1rem',
  large: '1.125rem',
  xlarge: '1.25rem'
};

// 统一的Provider组件（整合认证判断、错误处理、参数验证）
export const UserSettingsProvider = ({ children }) => {
  const { user, isAuthenticated } = useAuth(); // 从认证上下文获取状态
  const [settings, setSettings] = useState({
    fontSize: 'medium' // 默认字体大小
  });
  const [isLoading, setIsLoading] = useState(false); // 统一loading命名
  const [error, setError] = useState(null); // 新增错误状态

  // 从服务器加载用户设置（带认证判断）
  const loadUserSettings = async () => {
    // 未认证时直接返回，避免无效请求
    if (!isAuthenticated) return;

    setIsLoading(true);
    setError(null);
    try {
      const userProfile = await fetchUserProfile();
      if (userProfile && userProfile.settings) {
        setSettings(userProfile.settings);
      }
    } catch (err) {
      console.error('加载用户设置失败:', err);
      setError('加载用户设置失败，请稍后重试');
    } finally {
      setIsLoading(false);
    }
  };

  // 更新字体大小（带参数验证 + 事务回滚）
  const updateFontSize = async (newFontSize) => {
    // 未认证时阻止操作
    if (!isAuthenticated) {
      throw new Error('请先登录后再修改设置');
    }

    // 验证字体大小的有效性
    const validFontSizes = Object.keys(fontSizeMap);
    if (!validFontSizes.includes(newFontSize)) {
      throw new Error(`无效的字体大小值，可选值：${validFontSizes.join(', ')}`);
    }

    // 先缓存旧值，用于失败回滚
    const oldFontSize = settings.fontSize;
    // 先更新本地状态（提升用户体验）
    setSettings(prev => ({ ...prev, fontSize: newFontSize }));

    try {
      // 从localStorage获取token（也可从auth-context中获取，更推荐）
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('用户令牌不存在，请重新登录');
      }

      await fetch('/api/users/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ fontSize: newFontSize })
      });
    } catch (err) {
      console.error('更新字体大小失败:', err);
      // 服务器更新失败，回滚本地状态
      setSettings(prev => ({ ...prev, fontSize: oldFontSize }));
      setError('更新字体大小失败，请稍后重试');
      throw err; // 抛出错误，让组件层可以捕获处理
    }
  };

  // 依赖认证状态和用户ID变化时重新加载设置
  useEffect(() => {
    loadUserSettings();
  }, [isAuthenticated, user?.id]); // 当用户切换或认证状态变化时重新加载

  // 统一的Context值
  const contextValue = {
    settings,
    isLoading,
    error,
    fontSizeMap,
    updateFontSize,
    loadUserSettings // 暴露重新加载方法，方便组件手动触发
  };

  return (
    <UserSettingsContext.Provider value={contextValue}>
      {children}
    </UserSettingsContext.Provider>
  );
};

// 【关键补充】添加useUserSettings自定义Hook的导出（之前缺失的部分）
export const useUserSettings = () => {
  const context = useContext(UserSettingsContext);
  if (!context) {
    throw new Error('useUserSettings必须在UserSettingsProvider组件内部使用');
  }
  return context;
};