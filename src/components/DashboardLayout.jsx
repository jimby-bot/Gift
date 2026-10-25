import { useEffect, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useToast } from './Toast'
import Sidebar from './Sidebar'
import Navbar from './Navbar'
import Button from './Button'
import Modal from './Modal'

export default function DashboardLayout({ links, children }) {
  const { user, logout } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [confirming, setConfirming] = useState(false)

  useEffect(() => {
    setMenuOpen(false)
  }, [location.pathname])

  const handleLogout = () => {
    setConfirming(false)
    logout()
    toast({ type: 'info', title: 'Signed out', message: 'You have been logged out securely.' })
    navigate('/', { replace: true })
  }

  const title = links.find((link) => link.to === location.pathname)?.label ?? 'Dashboard'

  return (
    <div className="min-h-screen bg-canvas">
      <Sidebar links={links} open={menuOpen} onClose={() => setMenuOpen(false)} onLogout={() => setConfirming(true)} />

      <div className="lg:pl-64">
        <Navbar variant="dashboard" title={title} onMenuClick={() => setMenuOpen(true)} onLogout={() => setConfirming(true)} />
        <main className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">{children ?? <Outlet />}</main>
      </div>

      <Modal
        open={confirming}
        onClose={() => setConfirming(false)}
        title="Log out?"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setConfirming(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleLogout}>
              Log Out
            </Button>
          </>
        }
      >
        <p className="text-sm text-ink-2">
          You will be returned to the school website. Sign in again to access your dashboard.
        </p>
      </Modal>
    </div>
  )
}
