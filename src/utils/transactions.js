export const TRANSACTION_TYPE_META = {
  ITEM_CREATED: { label: 'Item Created', variant: 'primary' },
  ITEM_UPDATED: { label: 'Item Edited', variant: 'info' },
  ITEM_DELETED: { label: 'Item Deleted', variant: 'danger' },
  STOCK_IN: { label: 'Stock Added', variant: 'success' },
  STOCK_OUT: { label: 'Stock Deducted', variant: 'warning' },
  REQUEST_CREATED: { label: 'Request', variant: 'info' },
  REQUEST_APPROVED: { label: 'Approved', variant: 'primary' },
  REQUEST_REJECTED: { label: 'Rejected', variant: 'danger' },
  REQUEST_CANCELLED: { label: 'Cancelled', variant: 'gray' },
  STOCK_RELEASED: { label: 'Released', variant: 'success' },
  REQUEST_NOTED: { label: 'Note Added', variant: 'accent' },
}

export function transactionMeta(type) {
  return TRANSACTION_TYPE_META[type] ?? { label: type, variant: 'gray' }
}
