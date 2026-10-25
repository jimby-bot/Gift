import { useEffect, useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import Badge, { REQUEST_STATUS_LABEL, REQUEST_STATUS_VARIANT } from '../../components/Badge'
import Button from '../../components/Button'
import Input from '../../components/Input'
import EmptyState from '../../components/EmptyState'
import PageHeader from '../../components/PageHeader'
import Skeleton from '../../components/Skeleton'
import { Table, TBody, TH, THead, TR, TD } from '../../components/Table'
import { Activity, Download, Printer } from '../../components/icons'
import { useToast } from '../../components/Toast'
import * as authService from '../../services/authService'
import * as itemService from '../../services/itemService'
import * as requestService from '../../services/requestService'
import * as transactionService from '../../services/transactionService'
import { downloadCSV } from '../../utils/csv'
import { chartAxis, chartTooltip } from '../../utils/chartTheme'
import { formatDate, formatDateTime, todayISO } from '../../utils/format'
import { stockStatus, itemsSummary } from '../teacher/TeacherHome'
import { transactionMeta } from '../../utils/transactions'

const TABS = [
  ['inventory', 'Inventory'],
  ['requests', 'Requests'],
  ['transactions', 'Releases & Transactions'],
  ['lowstock', 'Low Stock'],
]

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => {
    switch (char) {
      case '&':
        return '&amp;'
      case '<':
        return '&lt;'
      case '>':
        return '&gt;'
      case '"':
        return '&quot;'
      default:
        return '&#39;'
    }
  })
}

function SummaryCard({ value, label, variant }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-4 shadow-sm">
      <p className="text-2xl font-bold text-ink">{value}</p>
      <div className="mt-2">
        <Badge variant={variant}>{label}</Badge>
      </div>
    </div>
  )
}

export default function AdminReports() {
  const toast = useToast()
  const [data, setData] = useState(null)
  const [tab, setTab] = useState('inventory')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')

  useEffect(() => {
    let active = true
    Promise.all([
      requestService.getRequests(),
      itemService.getItems(),
      authService.getTeachers(),
      transactionService.getTransactions(),
    ])
      .then(([requests, items, teachers, transactions]) => {
        if (active) setData({ requests, items, teachers, transactions })
      })
      .catch(() => {
        if (active) setData({ requests: [], items: [], teachers: [], transactions: [] })
      })
    return () => {
      active = false
    }
  }, [])

  const periodRequests = useMemo(() => {
    if (!data) return []
    return data.requests.filter((r) => {
      const day = r.createdAt.slice(0, 10)
      if (fromDate && day < fromDate) return false
      if (toDate && day > toDate) return false
      return true
    })
  }, [data, fromDate, toDate])

  const periodTransactions = useMemo(() => {
    if (!data) return []
    return data.transactions.filter((t) => {
      const day = t.timestamp.slice(0, 10)
      if (fromDate && day < fromDate) return false
      if (toDate && day > toDate) return false
      return true
    })
  }, [data, fromDate, toDate])

  const lowStockItems = useMemo(() => {
    if (!data) return []
    return data.items
      .filter((item) => item.quantity <= item.minStock)
      .sort(
        (a, b) =>
          b.minStock - b.quantity - (a.minStock - a.quantity) ||
          a.name.localeCompare(b.name)
      )
  }, [data])

  const statusCounts = useMemo(() => {
    const counts = Object.fromEntries(
      Object.keys(REQUEST_STATUS_LABEL).map((key) => [key, 0])
    )
    periodRequests.forEach((request) => {
      counts[request.status] = (counts[request.status] ?? 0) + 1
    })
    return counts
  }, [periodRequests])

  const txnTypeCounts = useMemo(() => {
    const counts = new Map()
    periodTransactions.forEach((txn) => {
      const label = transactionMeta(txn.type).label
      counts.set(label, (counts.get(label) ?? 0) + 1)
    })
    return [...counts.entries()].sort((a, b) => b[1] - a[1])
  }, [periodTransactions])

  const perCategory = useMemo(() => {
    if (!data) return []
    const map = new Map()
    data.items.forEach((item) => {
      const entry = map.get(item.category) ?? { category: item.category, items: 0, stock: 0, low: 0 }
      entry.items += 1
      entry.stock += item.quantity
      if (item.quantity <= item.minStock) entry.low += 1
      map.set(item.category, entry)
    })
    return [...map.values()].sort((a, b) => b.stock - a.stock)
  }, [data])

  const rangeLabel =
    fromDate || toDate
      ? `${fromDate ? formatDate(fromDate) : 'the beginning'} to ${toDate ? formatDate(toDate) : 'today'}`
      : 'all time'

  function printReport(title, subtitle, headers, rows) {
    const win = window.open('', '_blank', 'width=1020,height=720')
    if (!win) {
      toast({ type: 'warning', title: 'Pop-up blocked', message: 'Allow pop-ups for this site to print.' })
      return
    }
    const head = headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('')
    const body = rows
      .map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join('')}</tr>`)
      .join('')
    win.document.write(`<!doctype html><html><head><title>${escapeHtml(title)}</title>
      <style>
        body { font-family: Arial, sans-serif; padding: 24px; color: #1e293b; }
        h1 { font-size: 18px; margin: 0 0 4px; }
        p.meta { font-size: 12px; color: #64748b; margin: 0 0 16px; }
        table { width: 100%; border-collapse: collapse; font-size: 11px; }
        th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; }
        th { background: #f1f5f9; text-transform: uppercase; font-size: 10px; letter-spacing: 0.04em; }
      </style></head><body>
      <h1>Solano High School — ${escapeHtml(title)}</h1>
      <p class="meta">${escapeHtml(subtitle)}</p>
      <table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></body></html>`)
    win.document.close()
    win.focus()
    win.print()
  }

  // ---- Inventory report ----
  function exportInventory() {
    downloadCSV(
      `report-inventory-${todayISO()}.csv`,
      ['Item', 'Category', 'Barcode', 'Quantity', 'Unit', 'Minimum Stock', 'Status'],
      data.items.map((item) => [
        item.name,
        item.category,
        item.barcode,
        item.quantity,
        item.unit,
        item.minStock,
        stockStatus(item).label,
      ])
    )
  }

  function printInventory() {
    printReport(
      'Inventory Report',
      `Current stock levels for ${data.items.length} item(s) · printed ${formatDateTime(new Date().toISOString())}`,
      ['Item', 'Category', 'Barcode', 'Quantity', 'Unit', 'Min. Stock', 'Status'],
      data.items.map((item) => [
        item.name,
        item.category,
        item.barcode,
        item.quantity,
        item.unit,
        item.minStock,
        stockStatus(item).label,
      ])
    )
  }

  // ---- Requests report ----
  function exportRequests() {
    downloadCSV(
      `report-requests-${todayISO()}.csv`,
      ['Request ID', 'Teacher', 'Department', 'Items', 'Total Units', 'Purpose', 'Date Requested', 'Date Needed', 'Status', 'Remarks'],
      periodRequests.map((request) => [
        request.id,
        request.teacherName,
        request.teacherDepartment,
        request.items.map((l) => `${l.itemName} x${l.quantity} ${l.unit}`).join('; '),
        request.items.reduce((sum, l) => sum + l.quantity, 0),
        request.purpose,
        formatDate(request.createdAt),
        formatDate(request.dateNeeded),
        REQUEST_STATUS_LABEL[request.status],
        request.remarks,
      ])
    )
  }

  function printRequests() {
    printReport(
      'Request Report',
      `Requests from ${rangeLabel} · ${periodRequests.length} request(s) · printed ${formatDateTime(new Date().toISOString())}`,
      ['Request ID', 'Teacher', 'Department', 'Items', 'Date Requested', 'Date Needed', 'Status'],
      periodRequests.map((request) => [
        request.id,
        request.teacherName,
        request.teacherDepartment,
        request.items.map((l) => `${l.itemName} x${l.quantity}`).join('; '),
        formatDate(request.createdAt),
        formatDate(request.dateNeeded),
        REQUEST_STATUS_LABEL[request.status],
      ])
    )
  }

  // ---- Transactions report ----
  function exportTransactions() {
    downloadCSV(
      `report-transactions-${todayISO()}.csv`,
      ['Transaction ID', 'Type', 'Item', 'Barcode', 'Quantity', 'Unit', 'User', 'Reference', 'Date & Time'],
      periodTransactions.map((txn) => [
        txn.id,
        transactionMeta(txn.type).label,
        txn.itemName ?? '',
        txn.barcode ?? '',
        txn.quantity ?? '',
        txn.unit ?? '',
        txn.actorName,
        txn.referenceId ?? '',
        formatDateTime(txn.timestamp),
      ])
    )
  }

  function printTransactions() {
    printReport(
      'Release & Transaction Report',
      `Transactions from ${rangeLabel} · ${periodTransactions.length} record(s) · printed ${formatDateTime(new Date().toISOString())}`,
      ['Transaction ID', 'Type', 'Item', 'Barcode', 'Qty', 'User', 'Reference', 'Date & Time'],
      periodTransactions.map((txn) => [
        txn.id,
        transactionMeta(txn.type).label,
        txn.itemName ?? '—',
        txn.barcode ?? '—',
        txn.quantity != null ? `${txn.quantity} ${txn.unit ?? ''}` : '—',
        txn.actorName,
        txn.referenceId ?? '—',
        formatDateTime(txn.timestamp),
      ])
    )
  }

  // ---- Low stock report ----
  function exportLowStock() {
    downloadCSV(
      `report-low-stock-${todayISO()}.csv`,
      ['Item', 'Category', 'Barcode', 'Current Stock', 'Minimum Stock', 'Shortfall', 'Unit'],
      lowStockItems.map((item) => [
        item.name,
        item.category,
        item.barcode,
        item.quantity,
        item.minStock,
        Math.max(0, item.minStock - item.quantity),
        item.unit,
      ])
    )
  }

  function printLowStock() {
    printReport(
      'Low Stock Report',
      `${lowStockItems.length} item(s) at or below minimum · printed ${formatDateTime(new Date().toISOString())}`,
      ['Item', 'Category', 'Barcode', 'Current Stock', 'Minimum Stock', 'Shortfall', 'Unit'],
      lowStockItems.map((item) => [
        item.name,
        item.category,
        item.barcode,
        item.quantity,
        item.minStock,
        Math.max(0, item.minStock - item.quantity),
        item.unit,
      ])
    )
  }

  if (!data) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-16 rounded-2xl" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    )
  }

  const totalStock = data.items.reduce((sum, item) => sum + item.quantity, 0)
  const outOfStock = data.items.filter((item) => item.quantity <= 0).length

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Administrator"
        title="Reports"
        description="Print or export inventory, request, and transaction summaries."
        actions={
          <div
            className="inline-flex flex-wrap rounded-lg border border-line bg-surface p-1 shadow-sm"
            role="tablist"
            aria-label="Report type"
          >
            {TABS.map(([value, label]) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={tab === value}
                onClick={() => setTab(value)}
                className={`rounded-md px-3.5 py-2 text-sm font-semibold transition ${
                  tab === value
                    ? 'bg-primary-800 text-white shadow-sm dark:bg-primary-600'
                    : 'text-ink-2 hover:text-ink'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        }
      />

      {(tab === 'requests' || tab === 'transactions') && (
        <div className="rounded-2xl border border-line bg-surface p-5 shadow-sm sm:p-6">
          <div className="grid items-end gap-3 md:grid-cols-[auto_auto_1fr_auto]">
            <Input
              type="date"
              label="From"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="md:w-44"
            />
            <Input
              type="date"
              label="To"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="md:w-44"
            />
            <p className="text-xs text-ink-3 md:pb-3">
              {tab === 'requests'
                ? `${periodRequests.length} request(s) from ${rangeLabel}`
                : `${periodTransactions.length} transaction(s) from ${rangeLabel}`}
              {(fromDate || toDate) && (
                <button
                  type="button"
                  className="ml-2 font-semibold text-brand-strong hover:text-brand-strong-hover"
                  onClick={() => {
                    setFromDate('')
                    setToDate('')
                  }}
                >
                  Show all
                </button>
              )}
            </p>
          </div>
        </div>
      )}

      {tab === 'inventory' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">
            <SummaryCard value={data.items.length} label="Total Items" variant="primary" />
            <SummaryCard value={totalStock} label="Total Units in Stock" variant="info" />
            <SummaryCard value={lowStockItems.length} label="Low Stock" variant="warning" />
            <SummaryCard value={outOfStock} label="Out of Stock" variant="danger" />
            <SummaryCard value={perCategory.length} label="Categories" variant="gray" />
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" icon={Printer} onClick={printInventory}>
              Print
            </Button>
            <Button variant="outline" size="sm" icon={Download} onClick={exportInventory}>
              Export CSV
            </Button>
          </div>

          <div className="rounded-2xl border border-line bg-surface p-5 shadow-sm">
            <h3 className="text-base font-bold text-ink">Current Stock Levels</h3>
            <p className="mt-0.5 text-sm text-ink-3">
              All {data.items.length} inventory items as of today.
            </p>
            <div className="mt-4">
              <Table className="shadow-none">
                <THead>
                  <TR>
                    <TH>Item</TH>
                    <TH>Category</TH>
                    <TH>Barcode</TH>
                    <TH>Quantity</TH>
                    <TH>Min. Stock</TH>
                    <TH>Status</TH>
                  </TR>
                </THead>
                <TBody>
                  {data.items.map((item) => {
                    const status = stockStatus(item)
                    return (
                      <TR key={item.id}>
                        <TD className="font-semibold text-ink">{item.name}</TD>
                        <TD>{item.category}</TD>
                        <TD className="font-mono text-xs text-ink-3">{item.barcode}</TD>
                        <TD className="font-semibold">
                          {item.quantity} {item.unit}
                        </TD>
                        <TD>{item.minStock}</TD>
                        <TD>
                          <Badge variant={status.variant}>{status.label}</Badge>
                        </TD>
                      </TR>
                    )
                  })}
                </TBody>
              </Table>
            </div>
          </div>
        </div>
      )}

      {tab === 'requests' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">
            {Object.entries(REQUEST_STATUS_LABEL).map(([key, label]) => (
              <SummaryCard
                key={key}
                value={statusCounts[key] ?? 0}
                label={label}
                variant={REQUEST_STATUS_VARIANT[key]}
              />
            ))}
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" icon={Printer} onClick={printRequests}>
              Print
            </Button>
            <Button variant="outline" size="sm" icon={Download} onClick={exportRequests}>
              Export CSV
            </Button>
          </div>

          <div className="rounded-2xl border border-line bg-surface p-5 shadow-sm">
            <h3 className="text-base font-bold text-ink">Requests per Teacher</h3>
            <p className="mt-0.5 text-sm text-ink-3">
              For the selected period, including teachers with no requests.
            </p>
            <div className="mt-4 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data.teachers.map((teacher) => ({
                    name: teacher.fullName.split(' ')[0],
                    requests: periodRequests.filter((r) => r.teacherId === teacher.id).length,
                  }))}
                  margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-line)" vertical={false} />
                  <XAxis dataKey="name" {...chartAxis} />
                  <YAxis allowDecimals={false} {...chartAxis} />
                  <Tooltip cursor={{ fill: 'var(--color-surface-2)' }} {...chartTooltip} />
                  <Bar dataKey="requests" fill="var(--color-primary-600)" radius={[6, 6, 0, 0]} maxBarSize={48} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-5">
              <Table className="shadow-none">
                <THead>
                  <TR>
                    <TH>Teacher</TH>
                    <TH>Department</TH>
                    <TH>Total</TH>
                    <TH>Pending</TH>
                    <TH>Approved</TH>
                    <TH>Released</TH>
                    <TH>Rejected</TH>
                    <TH>Cancelled</TH>
                  </TR>
                </THead>
                <TBody>
                  {data.teachers.map((teacher) => {
                    const mine = periodRequests.filter((r) => r.teacherId === teacher.id)
                    const count = (status) => mine.filter((r) => r.status === status).length
                    return (
                      <TR key={teacher.id}>
                        <TD className="font-semibold text-ink">{teacher.fullName}</TD>
                        <TD>{teacher.department}</TD>
                        <TD className="font-semibold">{mine.length}</TD>
                        <TD>{count('pending')}</TD>
                        <TD>{count('approved')}</TD>
                        <TD>{count('released')}</TD>
                        <TD>{count('rejected')}</TD>
                        <TD>{count('cancelled')}</TD>
                      </TR>
                    )
                  })}
                </TBody>
              </Table>
            </div>
          </div>

          <div className="rounded-2xl border border-line bg-surface p-5 shadow-sm">
            <h3 className="text-base font-bold text-ink">Request Details</h3>
            <p className="mt-0.5 text-sm text-ink-3">
              Every request in the selected period.
            </p>
            <div className="mt-4">
              <Table className="shadow-none">
                <THead>
                  <TR>
                    <TH>Request ID</TH>
                    <TH>Teacher</TH>
                    <TH>Items</TH>
                    <TH>Date Requested</TH>
                    <TH>Date Needed</TH>
                    <TH>Status</TH>
                  </TR>
                </THead>
                <TBody>
                  {periodRequests.map((request) => (
                    <TR key={request.id}>
                      <TD className="font-mono text-xs font-semibold text-brand-strong">{request.id}</TD>
                      <TD className="whitespace-nowrap">
                        {request.teacherName}
                        {request.teacherDepartment ? (
                          <span className="text-xs text-ink-3"> · {request.teacherDepartment}</span>
                        ) : null}
                      </TD>
                      <TD className="max-w-[220px] truncate" title={itemsSummary(request)}>
                        {itemsSummary(request)}
                      </TD>
                      <TD className="whitespace-nowrap text-xs">{formatDate(request.createdAt)}</TD>
                      <TD className="whitespace-nowrap text-xs">{formatDate(request.dateNeeded)}</TD>
                      <TD>
                        <Badge variant={REQUEST_STATUS_VARIANT[request.status]}>
                          {REQUEST_STATUS_LABEL[request.status]}
                        </Badge>
                      </TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </div>
          </div>
        </div>
      )}

      {tab === 'transactions' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-ink-2">
              {periodTransactions.length} transaction(s):
            </span>
            {txnTypeCounts.map(([label, count]) => (
              <Badge key={label} variant="gray">
                {label} · {count}
              </Badge>
            ))}
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" icon={Printer} onClick={printTransactions}>
              Print
            </Button>
            <Button variant="outline" size="sm" icon={Download} onClick={exportTransactions}>
              Export CSV
            </Button>
          </div>

          <div className="rounded-2xl border border-line bg-surface p-5 shadow-sm">
            <div className="mt-0">
              <Table className="shadow-none">
                <THead>
                  <TR>
                    <TH>Txn ID</TH>
                    <TH>Type</TH>
                    <TH>Item</TH>
                    <TH>Barcode</TH>
                    <TH>Qty</TH>
                    <TH>User</TH>
                    <TH>Reference</TH>
                    <TH>Date &amp; Time</TH>
                  </TR>
                </THead>
                <TBody>
                  {periodTransactions.map((txn) => {
                    const meta = transactionMeta(txn.type)
                    return (
                      <TR key={txn.id}>
                        <TD className="font-mono text-xs text-ink-3">{txn.id}</TD>
                        <TD>
                          <Badge variant={meta.variant}>{meta.label}</Badge>
                        </TD>
                        <TD className="max-w-[170px] truncate font-medium text-ink">
                          {txn.itemName ?? '—'}
                        </TD>
                        <TD className="font-mono text-xs text-ink-3">{txn.barcode ?? '—'}</TD>
                        <TD>{txn.quantity != null ? `${txn.quantity} ${txn.unit ?? ''}` : '—'}</TD>
                        <TD className="whitespace-nowrap">{txn.actorName}</TD>
                        <TD className="whitespace-nowrap font-semibold text-brand-strong">
                          {txn.referenceId ?? '—'}
                        </TD>
                        <TD className="whitespace-nowrap text-xs">{formatDateTime(txn.timestamp)}</TD>
                      </TR>
                    )
                  })}
                </TBody>
              </Table>
            </div>
          </div>
        </div>
      )}

      {tab === 'lowstock' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <SummaryCard value={lowStockItems.length} label="At or Below Minimum" variant="warning" />
            <SummaryCard
              value={lowStockItems.filter((item) => item.quantity <= 0).length}
              label="Out of Stock"
              variant="danger"
            />
            <SummaryCard
              value={lowStockItems.reduce((sum, item) => sum + Math.max(0, item.minStock - item.quantity), 0)}
              label="Total Shortfall (units)"
              variant="primary"
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" icon={Printer} onClick={printLowStock}>
              Print
            </Button>
            <Button variant="outline" size="sm" icon={Download} onClick={exportLowStock}>
              Export CSV
            </Button>
          </div>

          {lowStockItems.length === 0 ? (
            <EmptyState
              icon={Activity}
              title="No low-stock items"
              description="Every item is above its minimum stock level. Restock alerts will appear here."
            />
          ) : (
            <div className="rounded-2xl border border-line bg-surface p-5 shadow-sm">
              <h3 className="text-base font-bold text-ink">Items Needing Restock</h3>
              <p className="mt-0.5 text-sm text-ink-3">
                Sorted by shortfall, so the most urgent items appear first.
              </p>
              <div className="mt-4">
                <Table className="shadow-none">
                  <THead>
                    <TR>
                      <TH>Item</TH>
                      <TH>Category</TH>
                      <TH>Barcode</TH>
                      <TH>Current</TH>
                      <TH>Minimum</TH>
                      <TH>Shortfall</TH>
                    </TR>
                  </THead>
                  <TBody>
                    {lowStockItems.map((item) => (
                      <TR key={item.id}>
                        <TD className="font-semibold text-ink">
                          {item.name}
                          <span className="ml-1 text-xs font-normal text-ink-3">({item.unit})</span>
                        </TD>
                        <TD>{item.category}</TD>
                        <TD className="font-mono text-xs text-ink-3">{item.barcode}</TD>
                        <TD>
                          <Badge variant={item.quantity <= 0 ? 'danger' : 'warning'}>{item.quantity}</Badge>
                        </TD>
                        <TD>{item.minStock}</TD>
                        <TD className="font-semibold">{Math.max(0, item.minStock - item.quantity)}</TD>
                      </TR>
                    ))}
                  </TBody>
                </Table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
