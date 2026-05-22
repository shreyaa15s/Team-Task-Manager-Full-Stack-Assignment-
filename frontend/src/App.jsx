import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute, AdminRoute, GuestRoute } from './components/layout/ProtectedRoute';
import AppLayout from './components/layout/AppLayout';

import LoginPage       from './pages/LoginPage';
import RegisterPage    from './pages/RegisterPage';
import DashboardPage   from './pages/DashboardPage';
import ProjectsPage    from './pages/ProjectsPage';
import ProjectDetailPage from './pages/ProjectDetailPage';
import TasksPage       from './pages/TasksPage';
import TaskFormPage    from './pages/TaskFormPage';
import TaskDetailPage  from './pages/TaskDetailPage';
import MyTasksPage     from './pages/MyTasksPage';
import UsersPage       from './pages/UsersPage';
import ProfilePage     from './pages/ProfilePage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3500,
            style: { fontSize: '14px', borderRadius: '10px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' },
            success: { iconTheme: { primary: '#6366f1', secondary: '#fff' } },
          }}
        />
        <Routes>
          {/* Guest only */}
          <Route element={<GuestRoute />}>
            <Route path="/login"    element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </Route>

          {/* Protected — all logged-in users */}
          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route path="/dashboard"          element={<DashboardPage />} />
              <Route path="/projects"           element={<ProjectsPage />} />
              <Route path="/projects/:id"       element={<ProjectDetailPage />} />
              <Route path="/tasks"              element={<TasksPage />} />
              <Route path="/tasks/new"          element={<TaskFormPage />} />
              <Route path="/tasks/:id"          element={<TaskDetailPage />} />
              <Route path="/tasks/:id/edit"     element={<TaskFormPage />} />
              <Route path="/my-tasks"           element={<MyTasksPage />} />
              <Route path="/profile"            element={<ProfilePage />} />

              {/* Admin only */}
              <Route element={<AdminRoute />}>
                <Route path="/users" element={<UsersPage />} />
              </Route>
            </Route>
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
