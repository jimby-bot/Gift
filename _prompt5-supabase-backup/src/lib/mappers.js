// Contract mappers: translate Supabase snake_case rows into the camelCase
// shapes the app's pages were built against, so no page code changes when the
// data layer swapped from localStorage to Supabase.
//
//   item.id            → uuid (used for updates / RPC calls)
//   request.id         → human number "REQ-0002" (display, QR, slips)
//   request.uuid       → actual primary key
//   transaction.id     → human number "TXN-0007"
//   request.items[].scanned → quantity_scanned

export function mapProfile(row) {
  if (!row) return null
  return {
    id: row.id,
    fullName: row.full_name,
    employeeId: row.employee_id,
    department: row.department,
    email: row.email,
    role: row.role,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function mapItem(row) {
  if (!row) return null
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    barcode: row.barcode,
    quantity: row.quantity,
    unit: row.unit,
    minStock: row.minimum_stock,
    description: row.description,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

const mapRequestLine = (line) => ({
  itemId: line.item_id,
  itemName: line.item_name,
  barcode: line.barcode || null,
  quantity: line.quantity_requested,
  unit: line.unit,
  scanned: line.quantity_scanned,
})

export function mapRequest(row) {
  if (!row) return null
  return {
    id: row.request_number,
    uuid: row.id,
    teacherId: row.teacher_id,
    teacherName: row.teacher?.full_name ?? '',
    teacherDepartment: row.teacher?.department ?? '',
    items: (row.request_items ?? []).map(mapRequestLine),
    purpose: row.purpose,
    dateNeeded: row.date_needed,
    status: row.status,
    remarks: row.admin_remarks ?? '',
    approvedBy: row.approver?.full_name ?? null,
    approvedAt: row.date_approved,
    rejectedAt: row.date_rejected,
    releasedBy: row.releaser?.full_name ?? null,
    releasedAt: row.date_released,
    cancelledAt: row.date_cancelled,
    createdAt: row.date_requested ?? row.created_at,
    updatedAt: row.updated_at,
  }
}

export function mapTransaction(row) {
  if (!row) return null
  return {
    id: row.transaction_number,
    type: row.type,
    itemId: row.item_id,
    itemName: row.item_name || null,
    barcode: row.barcode ?? null,
    quantity: row.quantity,
    unit: row.unit,
    actorId: row.user_id,
    actorName: row.user_name || 'System',
    referenceId: row.request?.request_number ?? null,
    remarks: row.description ?? '',
    timestamp: row.created_at,
  }
}
