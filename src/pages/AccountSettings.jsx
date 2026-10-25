import { useRef, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../components/Toast'
import Avatar from '../components/Avatar'
import Badge from '../components/Badge'
import Button from '../components/Button'
import Input from '../components/Input'
import PageHeader from '../components/PageHeader'
import { Camera, Trash } from '../components/icons'
import * as authService from '../services/authService'
import { formatDate } from '../utils/format'
import { fileToAvatarDataUrl } from '../utils/image'

const DEPARTMENTS = [
  'Mathematics',
  'Science',
  'English',
  'Filipino',
  'Araling Panlipunan',
  'Edukasyon sa Pagpapakatao (ESP)',
  'MAPEH',
  'TLE',
  'ICT',
  'Administration',
]

const MAX_AVATAR_BYTES = 5 * 1024 * 1024
const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp']

export default function AccountSettings() {
  const { user, updateUser } = useAuth()
  const toast = useToast()
  const fileInputRef = useRef(null)

  const [profile, setProfile] = useState({
    fullName: user.fullName ?? '',
    employeeId: user.employeeId ?? '',
    department: user.department ?? '',
    email: user.email ?? '',
  })
  const [profileErrors, setProfileErrors] = useState({})
  const [savingProfile, setSavingProfile] = useState(false)

  const [savingAvatar, setSavingAvatar] = useState(false)
  const [avatarError, setAvatarError] = useState('')

  const [passwords, setPasswords] = useState({
    current: '',
    next: '',
    confirm: '',
  })
  const [passwordErrors, setPasswordErrors] = useState({})
  const [savingPassword, setSavingPassword] = useState(false)

  function handleProfileChange(e) {
    const { name, value } = e.target
    setProfile((p) => ({ ...p, [name]: value }))
    setProfileErrors((prev) => ({ ...prev, [name]: undefined }))
  }

  function handlePasswordChange(e) {
    const { name, value } = e.target
    setPasswords((p) => ({ ...p, [name]: value }))
    setPasswordErrors((prev) => ({ ...prev, [name]: undefined }))
  }

  async function handleAvatarChange(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    if (!AVATAR_TYPES.includes(file.type)) {
      setAvatarError('Choose a JPG, PNG, or WebP image.')
      return
    }
    if (file.size > MAX_AVATAR_BYTES) {
      setAvatarError('That photo is larger than 5 MB. Choose a smaller file.')
      return
    }

    setAvatarError('')
    setSavingAvatar(true)
    try {
      const dataUrl = await fileToAvatarDataUrl(file)
      const updated = await authService.updateAvatar(user.id, dataUrl)
      updateUser(updated)
      toast({
        type: 'success',
        title: 'Profile photo updated',
        message: 'Your new photo now appears across the dashboard.',
      })
    } catch (error) {
      setAvatarError(error.message)
    } finally {
      setSavingAvatar(false)
    }
  }

  async function handleAvatarRemove() {
    setAvatarError('')
    setSavingAvatar(true)
    try {
      const updated = await authService.updateAvatar(user.id, '')
      updateUser(updated)
      toast({
        type: 'info',
        title: 'Profile photo removed',
        message: 'Your initials are shown instead.',
      })
    } catch (error) {
      setAvatarError(error.message)
    } finally {
      setSavingAvatar(false)
    }
  }

  function validateProfile() {
    const errors = {}
    if (!profile.fullName.trim()) errors.fullName = 'Full name is required.'
    if (!profile.employeeId.trim()) errors.employeeId = 'Employee ID is required.'
    if (!profile.department) errors.department = 'Please select your department.'
    if (!profile.email.trim()) errors.email = 'Email is required.'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email.trim())) {
      errors.email = 'Enter a valid email address.'
    }
    setProfileErrors(errors)
    return Object.keys(errors).length === 0
  }

  async function handleProfileSubmit(e) {
    e.preventDefault()
    if (!validateProfile()) return
    setSavingProfile(true)
    try {
      const updated = await authService.updateProfile(user.id, {
        fullName: profile.fullName,
        employeeId: profile.employeeId,
        department: profile.department,
        email: profile.email,
      })
      updateUser(updated)
      toast({
        type: 'success',
        title: 'Profile updated',
        message: 'Your account details have been saved.',
      })
    } catch (error) {
      if (String(error.message).toLowerCase().includes('email')) {
        setProfileErrors({ email: error.message })
      } else {
        toast({ type: 'error', title: 'Could not save profile', message: error.message })
      }
    } finally {
      setSavingProfile(false)
    }
  }

  function validatePassword() {
    const errors = {}
    if (!passwords.current) errors.current = 'Enter your current password.'
    if (!passwords.next) {
      errors.next = 'Enter a new password.'
    } else if (
      passwords.next.length < 8 ||
      !/[a-zA-Z]/.test(passwords.next) ||
      !/[0-9]/.test(passwords.next)
    ) {
      errors.next = 'Must be at least 8 characters with letters and numbers.'
    } else if (passwords.next === passwords.current) {
      errors.next = 'New password must differ from the current one.'
    }
    if (passwords.confirm !== passwords.next) {
      errors.confirm = 'Passwords do not match.'
    }
    setPasswordErrors(errors)
    return Object.keys(errors).length === 0
  }

  async function handlePasswordSubmit(e) {
    e.preventDefault()
    if (!validatePassword()) return
    setSavingPassword(true)
    try {
      await authService.changePassword(user.id, {
        currentPassword: passwords.current,
        newPassword: passwords.next,
      })
      toast({
        type: 'success',
        title: 'Password updated',
        message: 'Use your new password the next time you sign in.',
      })
      setPasswords({ current: '', next: '', confirm: '' })
    } catch (error) {
      const message = String(error.message).toLowerCase()
      if (message.includes('current')) {
        setPasswordErrors({ current: error.message })
      } else {
        setPasswordErrors({ next: error.message })
      }
    } finally {
      setSavingPassword(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={user.role === 'admin' ? 'Administrator account' : 'Teacher account'}
        title="Account Settings"
        description="Update your profile photo, personal details, and sign-in password."
      />

      <div className="grid items-start gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <form
            onSubmit={handleProfileSubmit}
            noValidate
            className="rounded-2xl border border-line bg-surface p-5 shadow-sm sm:p-6"
          >
            <h2 className="text-base font-bold text-ink">Profile</h2>
            <p className="mt-1 text-sm text-ink-3">
              This information identifies you across the system.
            </p>

            <div className="mt-5 flex flex-col gap-5 rounded-xl border border-line bg-surface-2 p-4 sm:flex-row sm:items-center">
              <Avatar src={user.avatar} name={user.fullName} size="xl" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-ink">Profile photo</p>
                <p className="mt-0.5 text-xs text-ink-3">
                  JPG, PNG, or WebP up to 5 MB. Photos are cropped square and resized for a fast
                  dashboard.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    icon={Camera}
                    loading={savingAvatar}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {user.avatar ? 'Change photo' : 'Upload photo'}
                  </Button>
                  {user.avatar && (
                    <Button
                      size="sm"
                      variant="outline"
                      icon={Trash}
                      disabled={savingAvatar}
                      onClick={handleAvatarRemove}
                    >
                      Remove
                    </Button>
                  )}
                </div>
                {avatarError && (
                  <p className="mt-2 text-xs font-medium text-red-600 dark:text-red-400">
                    {avatarError}
                  </p>
                )}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept={AVATAR_TYPES.join(',')}
                className="hidden"
                onChange={handleAvatarChange}
              />
            </div>

            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <Input
                name="fullName"
                label="Full Name"
                value={profile.fullName}
                onChange={handleProfileChange}
                error={profileErrors.fullName}
              />
              <Input
                name="employeeId"
                label="Employee ID"
                value={profile.employeeId}
                onChange={handleProfileChange}
                error={profileErrors.employeeId}
              />
              <Input
                as="select"
                name="department"
                label="Department"
                value={profile.department}
                onChange={handleProfileChange}
                error={profileErrors.department}
              >
                <option value="" disabled>
                  Select department…
                </option>
                {DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </Input>
              <Input
                type="email"
                name="email"
                label="Email"
                value={profile.email}
                onChange={handleProfileChange}
                error={profileErrors.email}
              />
            </div>

            <div className="mt-6 flex justify-end border-t border-line-soft pt-5">
              <Button type="submit" loading={savingProfile}>
                Save Changes
              </Button>
            </div>
          </form>

          <form
            onSubmit={handlePasswordSubmit}
            noValidate
            className="rounded-2xl border border-line bg-surface p-5 shadow-sm sm:p-6"
          >
            <h2 className="text-base font-bold text-ink">Change Password</h2>
            <p className="mt-1 text-sm text-ink-3">
              Choose a strong password you do not use elsewhere.
            </p>

            <div className="mt-5 grid gap-5">
              <Input
                type="password"
                name="current"
                label="Current Password"
                value={passwords.current}
                onChange={handlePasswordChange}
                error={passwordErrors.current}
                autoComplete="current-password"
              />
              <div className="grid gap-5 sm:grid-cols-2">
                <Input
                  type="password"
                  name="next"
                  label="New Password"
                  value={passwords.next}
                  onChange={handlePasswordChange}
                  error={passwordErrors.next}
                  hint="At least 8 characters with letters and numbers."
                  autoComplete="new-password"
                />
                <Input
                  type="password"
                  name="confirm"
                  label="Confirm New Password"
                  value={passwords.confirm}
                  onChange={handlePasswordChange}
                  error={passwordErrors.confirm}
                  autoComplete="new-password"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end border-t border-line-soft pt-5">
              <Button type="submit" variant="secondary" loading={savingPassword}>
                Update Password
              </Button>
            </div>
          </form>
        </div>

        <aside className="rounded-2xl border border-line bg-surface p-5 shadow-sm sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-ink">Account</h2>
            <Badge variant="info" className="capitalize">
              {user.role}
            </Badge>
          </div>

          <dl className="mt-5 space-y-4">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-ink-4">Email</dt>
              <dd className="mt-0.5 truncate text-sm text-ink-2">{user.email}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-ink-4">
                Employee ID
              </dt>
              <dd className="mt-0.5 text-sm text-ink-2">{user.employeeId}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-ink-4">
                Department
              </dt>
              <dd className="mt-0.5 text-sm text-ink-2">{user.department}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-ink-4">
                Member since
              </dt>
              <dd className="mt-0.5 text-sm text-ink-2">{formatDate(user.createdAt)}</dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  )
}
