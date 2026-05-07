import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/auth-context';
import { UserSettingsProvider } from './context/user-settings-context';
import { initializeMockData } from './mock/data';

// 初始化mock数据
// 只在本地存储为空时初始化，避免覆盖用户数据
if (!localStorage.getItem('knowledgePoints')) {
    initializeMockData();
    console.log('已初始化Mock数据');
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AuthProvider> {/* 用AuthProvider包裹整个应用 */}
      <UserSettingsProvider> {/* 用UserSettingsProvider包裹整个应用，提供用户设置 */}
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </UserSettingsProvider>
    </AuthProvider>
  </React.StrictMode>
);
