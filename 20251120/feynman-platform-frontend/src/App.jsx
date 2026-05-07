import { Routes, Route } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import ProtectedRoute from './components/ProtectedRoute';
import KnowledgePointFormPage from './pages/KnowledgePointFormPage';
import MermaidTestPage from './pages/MermaidTestPage';
import SimpleMermaidTest from './components/SimpleMermaidTest';
import FeynmanRecordPage from './pages/FeynmanRecordPage';
import QuizPage from './pages/QuizPage';
import AgentPage from './pages/AgentPage'; // 新增导入
import GraphPage from './pages/GraphPage'; // 新增导入

function App() {
  return (
    <>
      <ToastContainer />
      <Routes>
        <Route element={<Layout />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/mermaid-test" element={<MermaidTestPage />} />
          <Route path="/simple-mermaid-test" element={<SimpleMermaidTest />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/kp/new" element={<KnowledgePointFormPage />} />
            <Route path="/kp/edit/:id" element={<KnowledgePointFormPage />} />
            <Route path="/feynman/:id" element={<FeynmanRecordPage />} />
            <Route path="/quiz/:id" element={<QuizPage />} />
            <Route path="/agent" element={<AgentPage />} /> {/* 新增路由 */}
            <Route path="/graph" element={<GraphPage />} /> {/* 新增路由 */}
          </Route>
        </Route>
      </Routes>
    </>
  );
}

export default App;