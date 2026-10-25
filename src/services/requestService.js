import { seedRequests } from '../data/seed'
import {
  checkSchemaVersion,
  delay,
  nextSequentialId,
  readCollection,
  storageKeys,
  writeCollection,
} from './storage'
import { getItemById } from './itemService'
import { logTransaction } from './transactionService'

export const REQUEST_STATUSES = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  RELEASED: 'released',
  CANCELLED: 'cancelled',
}

function ensureSeeded() {
  checkSchemaVersion()
  if (readCollection(storageKeys.requests) === null) {
    writeCollection(storageKeys.requests, seedRequests)
  }
}

export async function getRequests() {
  await delay(250)
  ensureSeeded()
  return [...(readCollection(storageKeys.requests) ?? [])].sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
  )
}

export async function getRequestsByTeacher(teacherId) {
  await delay(250)
  ensureSeeded()
  return (readCollection(storageKeys.requests) ?? [])
    .filter((r) => r.teacherId === teacherId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
}

export async function getRequestById(id) {
  await delay(150)
  ensureSeeded()
  return (
    (readCollection(storageKeys.requests) ?? []).find((r) => r.id === id) ?? null
  )
}

export async function createRequest({ teacher, items, purpose, dateNeeded }) {
  await delay()
  ensureSeeded()

  if (!Array.isArray(items) || items.length === 0) {
    throw new Error('Add at least one item to the request.')
  }
  if (!String(purpose ?? '').trim()) {
    throw new Error('Please state the purpose of this request.')
  }
  if (!dateNeeded) {
    throw new Error('Please choose the date you need these supplies.')
  }

  // Merge duplicate lines, then validate every line against live stock before
  // anything is written — the whole request is rejected on any failure.
  const merged = new Map()
  for (const line of items) {
    const quantity = Number(line.quantity)
    if (!Number.isInteger(quantity) || quantity <= 0) {
      throw new Error('Quantities must be positive whole numbers.')
    }
    merged.set(line.itemId, (merged.get(line.itemId) ?? 0) + quantity)
  }

  const normalizedItems = []
  for (const [itemId, quantity] of merged) {
    const item = await getItemById(itemId)
    if (!item) throw new Error('One of the requested items no longer exists.')
    if (quantity > item.quantity) {
      throw new Error(
        `Only ${item.quantity} ${item.unit}(s) of ${item.name} currently in stock.`
      )
    }
    normalizedItems.push({
      itemId: item.id,
      itemName: item.name,
      barcode: item.barcode,
      image: item.image ?? '',
      quantity,
      unit: item.unit,
    })
  }

  const requests = readCollection(storageKeys.requests) ?? []
  const now = new Date().toISOString()

  const request = {
    id: nextSequentialId('REQ', requests.map((r) => r.id)),
    teacherId: teacher.id,
    teacherName: teacher.fullName,
    teacherDepartment: teacher.department ?? '',
    items: normalizedItems,
    purpose: String(purpose).trim(),
    dateNeeded,
    status: REQUEST_STATUSES.PENDING,
    remarks: '',
    createdAt: now,
    updatedAt: now,
    approvedAt: null,
    rejectedAt: null,
    releasedAt: null,
    cancelledAt: null,
  }

  writeCollection(storageKeys.requests, [...requests, request])

  for (const line of normalizedItems) {
    await logTransaction({
      type: 'REQUEST_CREATED',
      itemId: line.itemId,
      itemName: line.itemName,
      barcode: line.barcode,
      quantity: line.quantity,
      unit: line.unit,
      actorId: teacher.id,
      actorName: teacher.fullName,
      referenceId: request.id,
      remarks: 'Supply request submitted.',
    })
  }

  return request
}

// Admin notes on a request, available at any status.
export async function updateRequestNotes(id, { actor, remarks }) {
  await delay(200)
  ensureSeeded()

  const requests = readCollection(storageKeys.requests) ?? []
  const request = requests.find((r) => r.id === id)
  if (!request) throw new Error('Request not found.')

  request.remarks = String(remarks ?? '').trim()
  request.updatedAt = new Date().toISOString()
  writeCollection(
    storageKeys.requests,
    requests.map((r) => (r.id === id ? request : r))
  )

  await logTransaction({
    type: 'REQUEST_NOTED',
    itemId: null,
    itemName: request.items.map((line) => line.itemName).join(', '),
    barcode: null,
    quantity: null,
    unit: null,
    actorId: actor?.id ?? null,
    actorName: actor?.fullName ?? 'System',
    referenceId: request.id,
    remarks: request.remarks || 'Note saved.',
  })

  return request
}

// action: 'approved' | 'rejected' | 'released' | 'cancelled'
// Stock is deducted at release time, when the item barcode is scanned at the
// stock room and the supplies physically change hands.
export async function updateRequestStatus(id, action, { actor, remarks = '' } = {}) {
  await delay()
  ensureSeeded()

  if (!['approved', 'rejected', 'released', 'cancelled'].includes(action)) {
    throw new Error('Unknown request action.')
  }

  const requests = readCollection(storageKeys.requests) ?? []
  const request = requests.find((r) => r.id === id)
  if (!request) throw new Error('Request not found.')

  const now = new Date().toISOString()

  if (action === 'approved') {
    if (request.status !== REQUEST_STATUSES.PENDING) {
      throw new Error('Only pending requests can be approved.')
    }
    request.status = REQUEST_STATUSES.APPROVED
    request.approvedAt = now
    request.approvedBy = actor?.fullName ?? 'System'
  } else if (action === 'rejected') {
    if (![REQUEST_STATUSES.PENDING, REQUEST_STATUSES.APPROVED].includes(request.status)) {
      throw new Error('This request can no longer be rejected.')
    }
    request.status = REQUEST_STATUSES.REJECTED
    request.rejectedAt = now
  } else if (action === 'cancelled') {
    if (request.status !== REQUEST_STATUSES.PENDING) {
      throw new Error('Only pending requests can be cancelled.')
    }
    request.status = REQUEST_STATUSES.CANCELLED
    request.cancelledAt = now
  } else if (action === 'released') {
    if (request.status !== REQUEST_STATUSES.APPROVED) {
      throw new Error('Only approved requests can be released.')
    }
    const items = readCollection(storageKeys.items) ?? []
    for (const line of request.items) {
      const item = items.find((i) => i.id === line.itemId)
      if (!item) {
        throw new Error(`${line.itemName} no longer exists in the inventory.`)
      }
      if (item.quantity < line.quantity) {
        throw new Error(
          `Insufficient stock for ${line.itemName}: only ${item.quantity} ${item.unit}(s) left.`
        )
      }
    }
    for (const line of request.items) {
      const item = items.find((i) => i.id === line.itemId)
      item.quantity -= line.quantity
      item.updatedAt = now
    }
    writeCollection(storageKeys.items, items)
    request.status = REQUEST_STATUSES.RELEASED
    request.releasedAt = now
    request.releasedBy = actor?.fullName ?? 'System'
  }

  request.remarks = remarks
  request.updatedAt = now
  writeCollection(
    storageKeys.requests,
    requests.map((r) => (r.id === id ? request : r))
  )

  const transactionType =
    action === 'released' ? 'STOCK_RELEASED' : `REQUEST_${action.toUpperCase()}`

  const items = readCollection(storageKeys.items) ?? []
  const barcodeOf = (itemId) => items.find((i) => i.id === itemId)?.barcode ?? null

  for (const line of request.items) {
    await logTransaction({
      type: transactionType,
      itemId: line.itemId,
      itemName: line.itemName,
      barcode: line.barcode ?? barcodeOf(line.itemId),
      quantity: line.quantity,
      unit: line.unit,
      actorId: actor?.id ?? null,
      actorName: actor?.fullName ?? 'System',
      referenceId: request.id,
      remarks: remarks || `Request ${action}.`,
    })
  }

  return request
}
