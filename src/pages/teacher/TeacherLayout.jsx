import { Outlet } from 'react-router-dom'
import DashboardLayout from '../../components/DashboardLayout'
import { Box, History, Home, Sliders } from '../../components/icons'

const LINKS = [
  { to: '/teacher/home', label: 'Home', icon: Home },
  { to: '/teacher/items', label: 'Items', icon: Box },
  { to: '/teacher/requests', label: 'Request History', icon: History },
  { to: '/teacher/settings', label: 'Account Settings', icon: Sliders },
]

export default function TeacherLayout() {
  return (
    <DashboardLayout links={LINKS}>
      <Outlet />
    </DashboardLayout>
  )
}
