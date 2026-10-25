import { seedUsers } from '../data/seed'
import {
  checkSchemaVersion,
  delay,
  generateId,
  readCollection,
  storageKeys,
  writeCollection,
} from './storage'

function ensureSeeded() {
  checkSchemaVersion()
  if (readCollection(storageKeys.users) === null) {
    writeCollection(storageKeys.users, seedUsers)
  }
}

function toSafeUser(user) {
  const { password, ...safe } = user
  return safe
}

function persistSession(user, remember) {
  const raw = JSON.stringify(user)
  sessionStorage.removeItem(storageKeys.session)
  localStorage.removeItem(storageKeys.session)
  if (remember) {
    localStorage.setItem(storageKeys.session, raw)
  } else {
    sessionStorage.setItem(storageKeys.session, raw)
  }
}

// Re-writes the session in whichever storage currently holds it, so profile
// updates survive without forcing a new "remember me" choice.
function rewriteSession(user) {
  const raw = JSON.stringify(user)
  if (localStorage.getItem(storageKeys.session)) {
    localStorage.setItem(storageKeys.session, raw)
  } else if (sessionStorage.getItem(storageKeys.session)) {
    sessionStorage.setItem(storageKeys.session, raw)
  } else {
    localStorage.setItem(storageKeys.session, raw)
  }
}

export async function login({ email, password, role, remember = true }) {
  await delay()
  ensureSeeded()

  const normalizedEmail = String(email).trim().toLowerCase()
  const users = readCollection(storageKeys.users) ?? []
  const user = users.find((u) => u.email.toLowerCase() === normalizedEmail)

  if (!user || user.password !== password) {
    throw new Error('Invalid email or password. Please try again.')
  }

  if (role && user.role !== role) {
    throw new Error(
      role === 'admin'
        ? 'This account does not have administrator access.'
        : 'This is an administrator account. Please use the Admin Login portal.'
    )
  }

  const safeUser = toSafeUser(user)
  persistSession(safeUser, remember)
  return safeUser
}

export async function signup({ fullName, employeeId, department, email, password }) {
  await delay()
  ensureSeeded()

  const users = readCollection(storageKeys.users) ?? []
  const normalizedEmail = String(email).trim().toLowerCase()

  if (users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
    throw new Error('An account with this email already exists.')
  }

  const user = {
    id: generateId('usr'),
    fullName: String(fullName).trim(),
    employeeId: String(employeeId).trim(),
    department,
    email: normalizedEmail,
    password,
    role: 'teacher',
    avatar: '',
    createdAt: new Date().toISOString(),
  }

  writeCollection(storageKeys.users, [...users, user])

  const safeUser = toSafeUser(user)
  persistSession(safeUser, true)
  return safeUser
}

export async function updateProfile(userId, { fullName, department, email, employeeId }) {
  await delay()
  ensureSeeded()

  const users = readCollection(storageKeys.users) ?? []
  const user = users.find((u) => u.id === userId)
  if (!user) throw new Error('Account not found.')

  const normalizedEmail = String(email).trim().toLowerCase()
  if (users.some((u) => u.id !== userId && u.email.toLowerCase() === normalizedEmail)) {
    throw new Error('Another account already uses this email address.')
  }

  user.fullName = String(fullName).trim()
  user.department = department
  user.email = normalizedEmail
  user.employeeId = String(employeeId).trim()
  user.updatedAt = new Date().toISOString()

  writeCollection(
    storageKeys.users,
    users.map((u) => (u.id === userId ? user : u))
  )

  const safeUser = toSafeUser(user)
  rewriteSession(safeUser)
  return safeUser
}

export async function updateAvatar(userId, avatar) {
  await delay(200)
  ensureSeeded()

  const users = readCollection(storageKeys.users) ?? []
  const user = users.find((u) => u.id === userId)
  if (!user) throw new Error('Account not found.')

  user.avatar = String(avatar ?? '')
  user.updatedAt = new Date().toISOString()

  writeCollection(
    storageKeys.users,
    users.map((u) => (u.id === userId ? user : u))
  )

  const safeUser = toSafeUser(user)
  rewriteSession(safeUser)
  return safeUser
}

export async function getTeachers() {
  await delay(250)
  ensureSeeded()
  return (readCollection(storageKeys.users) ?? [])
    .filter((u) => u.role === 'teacher')
    .map(toSafeUser)
    .sort((a, b) => a.fullName.localeCompare(b.fullName))
}

export async function changePassword(userId, { currentPassword, newPassword }) {
  await delay()
  ensureSeeded()

  const users = readCollection(storageKeys.users) ?? []
  const user = users.find((u) => u.id === userId)
  if (!user) throw new Error('Account not found.')

  if (user.password !== currentPassword) {
    throw new Error('Your current password is incorrect.')
  }
  if (currentPassword === newPassword) {
    throw new Error('The new password must be different from the current one.')
  }
  if (
    newPassword.length < 8 ||
    !/[A-Za-z]/.test(newPassword) ||
    !/\d/.test(newPassword)
  ) {
    throw new Error('New password must be at least 8 characters and contain letters and numbers.')
  }

  user.password = newPassword
  user.updatedAt = new Date().toISOString()
  writeCollection(
    storageKeys.users,
    users.map((u) => (u.id === userId ? user : u))
  )
  return true
}

export function getStoredUser() {
  checkSchemaVersion()
  const raw =
    localStorage.getItem(storageKeys.session) ??
    sessionStorage.getItem(storageKeys.session)
  if (!raw) return null
  try {
    return JSON.parse(raw)
  } catch {
    return null
  }
}

export function logout() {
  localStorage.removeItem(storageKeys.session)
  sessionStorage.removeItem(storageKeys.session)
}
