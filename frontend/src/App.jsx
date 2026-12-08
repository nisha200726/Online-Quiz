import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { AdminRoute, GuestRoute, ProtectedRoute } from './components/ProtectedRoute';
import { AuthLayout } from './layouts/AuthLayout';
import { DashboardLayout } from './layouts/DashboardLayout';
import { LoginPage } from './pages/LoginPage';
import { SignupPage } from './pages/SignupPage';
import { UserDashboardPage } from './pages/UserDashboardPage';
import { TestInstructionsPage } from './pages/TestInstructionsPage';
import { ActiveTestPage } from './pages/ActiveTestPage';
import { TestResultPage } from './pages/TestResultPage';
import { TestHistoryPage } from './pages/TestHistoryPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { ManageQuestionsPage } from './pages/ManageQuestionsPage';
import { AddEditQuestionPage } from './pages/AddEditQuestionPage';
import { NotFoundPage } from './pages/NotFoundPage';

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />

            {/* Guest-only Auth Routes */}
            <Route element={<GuestRoute />}>
              <Route element={<AuthLayout />}>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/signup" element={<SignupPage />} />
              </Route>
            </Route>

            {/* Authenticated User Routes */}
            <Route element={<ProtectedRoute />}>
              <Route path="/test/active/:attemptId" element={<ActiveTestPage />} />
              <Route path="/test/active" element={<Navigate to="/test/instructions" replace />} />

              <Route element={<DashboardLayout />}>
                <Route path="/dashboard" element={<UserDashboardPage />} />
                <Route path="/test/instructions" element={<TestInstructionsPage />} />
                <Route path="/test/result/:attemptId" element={<TestResultPage />} />
                <Route path="/history" element={<TestHistoryPage />} />
              </Route>
            </Route>

            {/* Admin-only Routes */}
            <Route element={<AdminRoute />}>
              <Route element={<DashboardLayout />}>
                <Route path="/admin" element={<AdminDashboardPage />} />
                <Route path="/admin/questions" element={<ManageQuestionsPage />} />
                <Route path="/admin/questions/new" element={<AddEditQuestionPage />} />
                <Route path="/admin/questions/edit/:id" element={<AddEditQuestionPage />} />
              </Route>
            </Route>

            {/* 404 Not Found */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
