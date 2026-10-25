import { seedItems } from '../data/seed'
import {
  checkSchemaVersion,
  delay,
  nextSequentialId,
  readCollection,
  storageKeys,
  writeCollection,
} from './storage'
import { logTransaction } from './transactionService'

function ensureSeeded() {
  checkSchemaVersion()
  if (readCollection(storageKeys.items) === null) {
    writeCollection(storageKeys.items, seedItems)
  }
}

export async function getItems() {
  await delay(250)
  ensureSeeded()
  return [...(readCollection(storageKeys.items) ?? [])].sort((a, b) =>
    a.name.localeCompare(b.name)
  )
}

export async function getItemById(id) {
  await delay(150)
  ensureSeeded()
  return (readCollection(storageKeys.items) ?? []).find((i) => i.id === id) ?? null
}

export async function getItemByBarcode(barcode) {
  await delay(150)
  ensureSeeded()
  const normalized = String(barcode).trim()
  return (
    (readCollection(storageKeys.items) ?? []).find(
      (i) => i.barcode === normalized
    ) ?? null
  )
}

export async function getLowStockItems() {
  const items = await getItems()
  return items.filter((i) => i.quantity <= i.minStock)
}

export async function createItem(data) {
  await delay()
  ensureSeeded()

  const items = readCollection(storageKeys.items) ?? []
  const barcode = String(data.barcode).trim()

  if (!barcode) throw new Error('Barcode is required.')
  if (items.some((i) => i.barcode === barcode)) {
    throw new Error('An item with this barcode already exists.')
  }

  const quantity = Number(data.quantity)
  if (!Number.isInteger(quantity) || quantity < 0) {
    throw new Error('Quantity must be a whole number of 0 or more.')
  }

  const now = new Date().toISOString()
  const item = {
    id: nextSequentialId('ITM', items.map((i) => i.id)),
    name: String(data.name).trim(),
    category: data.category,
    barcode,
    quantity,
    unit: data.unit,
    minStock: Number(data.minStock) || 0,
    description: String(data.description ?? '').trim(),
    image: String(data.image ?? '').trim(),
    createdAt: now,
    updatedAt: now,
  }

  writeCollection(storageKeys.items, [...items, item])

  if (data.actor) {
    await logTransaction({
      type: 'ITEM_CREATED',
      itemId: item.id,
      itemName: item.name,
      barcode: item.barcode,
      quantity,
      unit: item.unit,
      actorId: data.actor.id,
      actorName: data.actor.fullName,
      referenceId: null,
      remarks: quantity > 0 ? `Item created with ${quantity} ${item.unit}(s) opening stock.` : 'Item created with zero stock.',
    })
  }

  return item
}

// Generates a unique EAN-13 barcode (480 = Philippines GS1 prefix).
export function generateBarcode() {
  ensureSeeded()
  const items = readCollection(storageKeys.items) ?? []
  const used = new Set(items.map((i) => i.barcode))
  const checkDigit = (base12) => {
    const sum = base12
      .split('')
      .reduce((acc, digit, i) => acc + Number(digit) * (i % 2 === 0 ? 1 : 3), 0)
    return base12 + ((10 - (sum % 10)) % 10)
  }
  for (let attempt = 0; attempt < 100; attempt += 1) {
    let base = '480'
    for (let i = 0; i < 9; i += 1) base += Math.floor(Math.random() * 10)
    const barcode = checkDigit(base)
    if (!used.has(barcode)) return barcode
  }
  throw new Error('Could not generate a unique barcode. Please type one manually.')
}

export async function updateItem(id, updates) {
  await delay()
  ensureSeeded()

  const items = readCollection(storageKeys.items) ?? []
  const item = items.find((i) => i.id === id)
  if (!item) throw new Error('Item not found.')

  if (updates.barcode !== undefined) {
    const barcode = String(updates.barcode).trim()
    if (items.some((i) => i.barcode === barcode && i.id !== id)) {
      throw new Error('An item with this barcode already exists.')
    }
    item.barcode = barcode
  }

  const previousQuantity = item.quantity
  if (updates.quantity !== undefined) {
    const quantity = Number(updates.quantity)
    if (!Number.isInteger(quantity) || quantity < 0) {
      throw new Error('Quantity must be a whole number of 0 or more.')
    }
    item.quantity = quantity
  }

  if (updates.name !== undefined) item.name = String(updates.name).trim()
  if (updates.category !== undefined) item.category = updates.category
  if (updates.unit !== undefined) item.unit = updates.unit
  if (updates.minStock !== undefined) item.minStock = Number(updates.minStock) || 0
  if (updates.description !== undefined) {
    item.description = String(updates.description ?? '').trim()
  }
  if (updates.image !== undefined) item.image = String(updates.image ?? '').trim()
  item.updatedAt = new Date().toISOString()

  writeCollection(
    storageKeys.items,
    items.map((i) => (i.id === id ? item : i))
  )

  const delta = item.quantity - previousQuantity
  if (updates.actor) {
    await logTransaction({
      type: 'ITEM_UPDATED',
      itemId: item.id,
      itemName: item.name,
      barcode: item.barcode,
      quantity: item.quantity,
      unit: item.unit,
      actorId: updates.actor.id,
      actorName: updates.actor.fullName,
      referenceId: null,
      remarks:
        delta !== 0
          ? `Details edited; stock ${delta > 0 ? 'increased' : 'decreased'} from ${previousQuantity} to ${item.quantity}.`
          : 'Item details edited.',
    })
  }
  return item
}

export async function deleteItem(id, { actor } = {}) {
  await delay()
  ensureSeeded()

  const items = readCollection(storageKeys.items) ?? []
  const item = items.find((i) => i.id === id)
  if (!item) throw new Error('Item not found.')

  writeCollection(storageKeys.items, items.filter((i) => i.id !== id))

  if (actor) {
    await logTransaction({
      type: 'ITEM_DELETED',
      itemId: item.id,
      itemName: item.name,
      barcode: item.barcode,
      quantity: item.quantity,
      unit: item.unit,
      actorId: actor.id,
      actorName: actor.fullName,
      referenceId: null,
      remarks: 'Item deleted from the inventory.',
    })
  }
  return item
}

export async function adjustStock(itemId, { change, actor, remarks = '' }) {
  await delay()
  ensureSeeded()

  const items = readCollection(storageKeys.items) ?? []
  const item = items.find((i) => i.id === itemId)
  if (!item) throw new Error('Item not found.')

  const delta = Number(change)
  if (!Number.isInteger(delta) || delta === 0) {
    throw new Error('Adjustment must be a non-zero whole number.')
  }

  const newQuantity = item.quantity + delta
  if (newQuantity < 0) {
    throw new Error(
      `Adjustment would result in negative stock (current: ${item.quantity}).`
    )
  }

  item.quantity = newQuantity
  item.updatedAt = new Date().toISOString()
  writeCollection(
    storageKeys.items,
    items.map((i) => (i.id === itemId ? item : i))
  )

  await logTransaction({
    type: delta > 0 ? 'STOCK_IN' : 'STOCK_OUT',
    itemId: item.id,
    itemName: item.name,
    barcode: item.barcode,
    quantity: Math.abs(delta),
    unit: item.unit,
    actorId: actor?.id ?? null,
    actorName: actor?.fullName ?? 'System',
    referenceId: null,
    remarks,
  })

  return item
}
