import { seedTransactions } from '../data/seed'
import {
  checkSchemaVersion,
  delay,
  nextSequentialId,
  readCollection,
  storageKeys,
  writeCollection,
} from './storage'

function ensureSeeded() {
  checkSchemaVersion()
  if (readCollection(storageKeys.transactions) === null) {
    writeCollection(storageKeys.transactions, seedTransactions)
  }
}

// Used internally by the other services. Not delayed: it runs as part of an
// operation that is already awaiting its own delay().
export async function logTransaction(entry) {
  ensureSeeded()
  const transactions = readCollection(storageKeys.transactions) ?? []

  const record = {
    id: nextSequentialId('TXN', transactions.map((t) => t.id)),
    type: entry.type,
    itemId: entry.itemId ?? null,
    itemName: entry.itemName ?? null,
    barcode: entry.barcode ?? null,
    quantity: entry.quantity ?? null,
    unit: entry.unit ?? null,
    actorId: entry.actorId ?? null,
    actorName: entry.actorName ?? 'System',
    referenceId: entry.referenceId ?? null,
    remarks: entry.remarks ?? '',
    timestamp: new Date().toISOString(),
  }

  writeCollection(storageKeys.transactions, [...transactions, record])
  return record
}

export async function getTransactions() {
  await delay(250)
  ensureSeeded()
  return [...(readCollection(storageKeys.transactions) ?? [])].sort(
    (a, b) => new Date(b.timestamp) - new Date(a.timestamp)
  )
}

export async function getTransactionsByItem(itemId) {
  await delay(250)
  ensureSeeded()
  return (readCollection(storageKeys.transactions) ?? []).filter(
    (t) => t.itemId === itemId
  )
}

export async function getTransactionsByActor(actorId) {
  await delay(250)
  ensureSeeded()
  return (readCollection(storageKeys.transactions) ?? []).filter(
    (t) => t.actorId === actorId
  )
}
