import { Route, Routes } from "react-router-dom";

import ProtectedRoute from "./ProtectedRoute.tsx";

import Login from "../pages/login/Login.tsx";
import Register from "../pages/register/Register.tsx";
import Logging from "../components/logging/Logging.tsx";
import Dashboard from "../pages/dashboard/Dashboard.tsx";
import LandingPage from "../pages/landingPage/LandingPage.tsx";
import ForgotPassword from "../pages/forgotPassword/ForgetPasswrod.tsx";
import TextSummarizer from "../components/text_summarizer/TextSummarizer.tsx";
import BlogGenerator from "../components/blog_generator/BlogGenerator.tsx";
import ChatInterface from "../components/groq_powered_chat/ChatInterface.tsx";
import LinuxScriptGenerator from "../pages/linux_generator/LinuxScriptGenerator.tsx";
import TemplateManager from "../components/linux_script_generator/TemplateManager.tsx";

const routes = [
  { path: "/", component: <LandingPage />, protected: false },
  { path: "/login", component: <Login />, protected: false },
  { path: "/logging", component: <Logging />, protected: true},
  { path: "/dashboard", component: <Dashboard />, protected: true}, 
  { path: "/register", component: <Register />, protected: false },
  { path: "/forgot-password", component: <ForgotPassword />, protected: false },
  { path: "/ai/text-summarizer", component: <TextSummarizer />, protected: true },
  { path: "/ai/blog-generator", component: <BlogGenerator />, protected: true },
  { path: "/ai/groq-powered-chat", component: <ChatInterface/>, protected: true },
  { path: "/ai/linux-script-generator/", component: <LinuxScriptGenerator />, protected: true},
  { path: "/ai/linux-script-generator/template-manager", component: <TemplateManager />, protected: true}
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