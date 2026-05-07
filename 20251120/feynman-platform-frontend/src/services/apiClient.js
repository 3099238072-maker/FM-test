// src/services/apiClient.js
import axios from 'axios';

// 创建一个配置好的 axios 实例
const apiClient = axios.create({
  // 设置基础的 API 地址，通常来自环境变量，开发阶段可能是本地后端端口
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api',
  timeout: 10000, // 请求超时时间
  headers: {
    'Content-Type': 'application/json',
  },
});

// 可选：添加请求拦截器，用于在发送请求前做一些处理（如注入 token）
apiClient.interceptors.request.use(
  (config) => {
    // 从本地存储或 AuthContext 中获取 token
    const token = localStorage.getItem('token'); // 统一使用'token'键名
    if (token) {
      config.headers['x-auth-token'] = token; // 与页面组件使用相同的header格式
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// 可选：添加响应拦截器，用于统一处理响应和错误
apiClient.interceptors.response.use(
  (response) => {
    // 对响应数据做点什么
    return response;
  },
  (error) => {
    // 处理响应错误（如 401 未授权，跳转到登录页）
    if (error.response?.status === 401) {
      // 例如：清除本地 token 并重定向到登录页
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// 用户相关API
export const fetchUserProfile = async () => {
  try {
    const response = await apiClient.get('/users/me');
    return response.data.user;
  } catch (error) {
    console.error('获取用户资料失败:', error);
    throw error;
  }
};

export default apiClient;