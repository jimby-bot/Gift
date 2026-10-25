import { Navigate, Route, Routes } from 'react-router-dom'
import ProtectedRoute from './routes/ProtectedRoute'
import Landing from './pages/Landing'
import Login from './pages/Login'
import Signup from './pages/Signup'
import AdminLogin from './pages/AdminLogin'
import NotFound from './pages/NotFound'
import AccountSettings from './pages/AccountSettings'
import TeacherLayout from './pages/teacher/TeacherLayout'
import TeacherHome from './pages/teacher/TeacherHome'
import TeacherItems from './pages/teacher/TeacherItems'
import TeacherRequests from './pages/teacher/TeacherRequests'
import AdminLayout from './pages/admin/AdminLayout'
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminRequests from './pages/admin/AdminRequests'
import AdminScanRelease from './pages/admin/AdminScanRelease'
import AdminInventory from './pages/admin/AdminInventory'
import AdminHistory from './pages/admin/AdminHistory'
import AdminTransactions from './pages/admin/AdminTransactions'
import AdminTeachers from './pages/admin/AdminTeachers'
import AdminReports from './pages/admin/AdminReports'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/admin/login" element={<AdminLogin />} />

      {/* Teacher portal */}
      <Route
        element={
          <ProtectedRoute allowedRoles={['teacher']}>
            <TeacherLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/teacher" element={<Navigate to="/teacher/home" replace />} />
        <Route path="/teacher/home" element={<TeacherHome />} />
        <Route path="/teacher/items" element={<TeacherItems />} />
        <Route path="/teacher/requests" element={<TeacherRequests />} />
        <Route path="/teacher/settings" element={<AccountSettings />} />
      </Route>

      {/* Admin portal */}
      <Route
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
        <Route path="/admin/requests" element={<AdminRequests />} />
        <Route path="/admin/scan" element={<AdminScanRelease />} />
        <Route path="/admin/inventory" element={<AdminInventory />} />
        <Route path="/admin/history" element={<AdminHistory />} />
        <Route path="/admin/transactions" element={<AdminTransactions />} />
        <Route path="/admin/teachers" element={<AdminTeachers />} />
        <Route path="/admin/reports" element={<AdminReports />} />
        <Route path="/admin/settings" element={<AccountSettings />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
