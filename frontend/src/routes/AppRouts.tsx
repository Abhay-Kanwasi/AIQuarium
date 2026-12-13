import { Route, Routes } from 'react-router-dom';

import ProtectedRoute from './ProtectedRoute';

import Login from '../pages/login/Login';
import Register from '../pages/register/Register';
import ForgotPassword from '../pages/forgotPassword/ForgotPassword';
import LandingPage from '../pages/landingPage/LandingPage';
import Dashboard from '../pages/dashboard/Dashboard';
import TextSummarizer from '../components/text_summarizer/TextSummarizer';
import BlogGenerator from '../components/blog_generator/BlogGenerator';
import ChatInterface from '../components/groq_powered_chat/ChatInterface';
import LinuxScriptGenerator from '../pages/linux_generator/LinuxScriptGenerator';
import TemplateManager from '../components/linux_script_generator/TemplateManager';
import Logging from '../components/logging/Logging';
import LinearRegression from '../pages/ml_projects/LinearRegression';

const routes = [
  { path: '/', component: <LandingPage />, protected: false },
  { path: '/login', component: <Login />, protected: false },
  { path: '/register', component: <Register />, protected: false },
  { path: '/forgot-password', component: <ForgotPassword />, protected: false },
  { path: '/dashboard', component: <Dashboard />, protected: true },
  { path: '/logging', component: <Logging />, protected: true },
  { path: '/ai/text_summarizer/', component: <TextSummarizer />, protected: true },
  { path: '/ai/blog-generator', component: <BlogGenerator />, protected: true },
  { path: '/ai/groq-powered-chat', component: <ChatInterface />, protected: true },
  { path: '/ai/groq-powered-chat/:conversationId', component: <ChatInterface />, protected: true },
  { path: '/ai/linux-script-generator/', component: <LinuxScriptGenerator />, protected: true },
  { path: '/ai/linux-script-generator/template-manager', component: <TemplateManager />, protected: true },
  { path: '/ml/linear-regression', component: <LinearRegression />, protected: true },
];

function AppRoutes() {
  return (
    <Routes>
      {routes.map(({ path, component, protected: isProtected }) => (
        <Route
          key={path}
          path={path}
          element={isProtected ? <ProtectedRoute>{component}</ProtectedRoute> : component}
        />
      ))}
    </Routes>
  );
}

export default AppRoutes;
