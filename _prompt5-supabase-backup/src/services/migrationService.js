import { supabase } from '../lib/supabase'
import { readCollection, storageKeys } from './storage'

// Optional one-time import of the app's previous localStorage demo data.
// Scope is deliberately limited to INVENTORY ITEMS:
//   • Users — passwords were plain text locally and are hashed in Supabase
//     Auth; each person must simply sign up once with the same email.
//   • Requests / transactions — clients are not allowed to insert into those
//     tables (enforced by RLS + revoked grants), and fabricating historical
//     audit records with old timestamps would corrupt the log.
// The import never overwrites: barcodes that already exist in Supabase are
// skipped, and invalid rows are reported instead of inserted.

export function inspectLegacyData() {
  const users = readCollection(storageKeys.users) ?? []
  const items = readCollection(storageKeys.items) ?? []
  const requests = readCollection(storageKeys.requests) ?? []
  const transactions = readCollection(storageKeys.transactions) ?? []
  return {
    hasData: items.length > 0 || requests.length > 0 || users.length > 0,
    users: users.length,
    items: items.length,
    requests: requests.length,
    transactions: transactions.length,
  }
}

export function importInventoryItems() {
  const legacy = readCollection(storageKeys.items) ?? []

  const valid = []
  const invalid = []
  const seenBarcodes = new Set()
  for (const item of legacy) {
    const barcode = String(item.barcode ?? '').trim()
    const quantity = Number(item.quantity)
    const minStock = Number(item.minStock)
    if (!String(item.name ?? '').trim() || !barcode) {
      invalid.push({ name: item.name ?? '(unnamed)', reason: 'Missing name or barcode.' })
      continue
    }
    if (!Number.isInteger(quantity) || quantity < 0) {
      invalid.push({ name: item.name, reason: 'Quantity is not a whole number of 0 or more.' })
      continue
    }
    if (seenBarcodes.has(barcode)) {
      invalid.push({ name: item.name, reason: `Duplicate barcode ${barcode} within the local data.` })
      continue
    }
    seenBarcodes.add(barcode)
    valid.push({
      name: String(item.name).trim(),
      category: String(item.category ?? 'General').trim() || 'General',
      barcode,
      quantity,
      unit: String(item.unit ?? 'piece').trim() || 'piece',
      minimum_stock: Number.isInteger(minStock) && minStock >= 0 ? minStock : 0,
      description: String(item.description ?? '').trim(),
    })
  }

  if (valid.length === 0) {
    return Promise.resolve({ total: legacy.length, inserted: 0, skippedDuplicates: 0, invalid })
  }

  return supabase
    .from('inventory_items')
    .select('barcode')
    .in('barcode', [...seenBarcodes])
    .then(({ data: existing, error: fetchError }) => {
      if (fetchError) throw new Error(fetchError.message)

      const existingBarcodes = new Set((existing ?? []).map((row) => row.barcode))
      const toInsert = valid.filter((row) => !existingBarcodes.has(row.barcode))
      const skippedDuplicates = valid.length - toInsert.length

      if (toInsert.length === 0) {
        return { total: legacy.length, inserted: 0, skippedDuplicates, invalid }
      }

      return supabase
        .from('inventory_items')
        .insert(toInsert)
        .then(({ error: insertError }) => {
          if (insertError) {
            if (insertError.code === '42501' || /row-level security/i.test(String(insertError.message))) {
              throw new Error('Only administrators can import inventory data.')
            }
            throw new Error(insertError.message)
          }
          return { total: legacy.length, inserted: toInsert.length, skippedDuplicates, invalid }
        })
    })
}
