import { Outlet } from 'react-router-dom'
import DashboardLayout from '../../components/DashboardLayout'
import {
  Activity,
  Box,
  ClipboardList,
  FileText,
  History,
  LayoutDashboard,
  ScanLine,
  Sliders,
  Users,
} from '../../components/icons'

const LINKS = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/requests', label: 'Item Requests', icon: ClipboardList },
  { to: '/admin/scan', label: 'Scan & Release', icon: ScanLine },
  { to: '/admin/inventory', label: 'Inventory', icon: Box },
  { to: '/admin/history', label: 'Accepted Requests History', icon: History },
  { to: '/admin/transactions', label: 'Transactions', icon: Activity },
  { to: '/admin/teachers', label: 'Teachers', icon: Users },
  { to: '/admin/reports', label: 'Reports', icon: FileText },
  { to: '/admin/settings', label: 'Account Settings', icon: Sliders },
]

export default function AdminLayout() {
  return (
    <DashboardLayout links={LINKS}>
      <Outlet />
    </DashboardLayout>
  )
}
