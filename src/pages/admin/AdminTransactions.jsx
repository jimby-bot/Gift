import { useEffect, useMemo, useState } from 'react'
import Badge from '../../components/Badge'
import Button from '../../components/Button'
import Input from '../../components/Input'
import EmptyState from '../../components/EmptyState'
import PageHeader from '../../components/PageHeader'
import Skeleton from '../../components/Skeleton'
import { Table, TBody, TH, THead, TR, TD } from '../../components/Table'
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  Download,
  Printer,
  Search,
} from '../../components/icons'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../components/Toast'
import * as transactionService from '../../services/transactionService'
import { downloadCSV } from '../../utils/csv'
import { formatDateTime } from '../../utils/format'
import { TRANSACTION_TYPE_META, transactionMeta } from '../../utils/transactions'

const PAGE_SIZE = 12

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

export default function AdminTransactions() {
  const { user } = useAuth()
  const toast = useToast()
  const [transactions, setTransactions] = useState(null)
  const [search, setSearch] = useState('')
  const [type, setType] = useState('all')
  const [person, setPerson] = useState('all')
  const [itemFilter, setItemFilter] = useState('all')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [page, setPage] = useState(1)

  useEffect(() => {
    let active = true
    transactionService
      .getTransactions()
      .then((all) => {
        if (active) setTransactions(all)
      })
      .catch(() => {
        if (active) setTransactions([])
      })
    return () => {
      active = false
    }
  }, [])

  const people = useMemo(
    () => [...new Set((transactions ?? []).map((txn) => txn.actorName))].sort(),
    [transactions]
  )
  const itemNames = useMemo(
    () =>
      [...new Set((transactions ?? []).map((txn) => txn.itemName).filter(Boolean))].sort(),
    [transactions]
  )

  const filtered = useMemo(() => {
    if (!transactions) return []
    const query = search.trim().toLowerCase()
    return transactions.filter((txn) => {
      if (type !== 'all' && txn.type !== type) return false
      if (person !== 'all' && txn.actorName !== person) return false
      if (itemFilter !== 'all' && txn.itemName !== itemFilter) return false
      const day = txn.timestamp.slice(0, 10)
      if (fromDate && day < fromDate) return false
      if (toDate && day > toDate) return false
      if (!query) return true
      return [
        txn.id,
        txn.itemName,
        txn.barcode,
        txn.actorName,
        txn.referenceId,
        txn.remarks,
      ]
        .join(' ')
        .toLowerCase()
        .includes(query)
    })
  }, [transactions, search, type, person, itemFilter, fromDate, toDate])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const hasFilters =
    search || type !== 'all' || person !== 'all' || itemFilter !== 'all' || fromDate || toDate

  function resetFilters() {
    setSearch('')
    setType('all')
    setPerson('all')
    setItemFilter('all')
    setFromDate('')
    setToDate('')
    setPage(1)
  }

  function handleExport() {
    downloadCSV(
      `transactions-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Transaction ID', 'Type', 'Item', 'Barcode', 'Quantity', 'Unit', 'User', 'Reference', 'Date & Time', 'Remarks'],
      filtered.map((txn) => [
        txn.id,
        transactionMeta(txn.type).label,
        txn.itemName ?? '',
        txn.barcode ?? '',
        txn.quantity ?? '',
        txn.unit ?? '',
        txn.actorName,
        txn.referenceId ?? '',
        formatDateTime(txn.timestamp),
        txn.remarks,
      ])
    )
  }

  function handlePrint() {
    const win = window.open('', '_blank', 'width=1020,height=720')
    if (!win) {
      toast({ type: 'warning', title: 'Pop-up blocked', message: 'Allow pop-ups for this site to print.' })
      return
    }
    const rows = filtered
      .map(
        (txn) => `<tr>
          <td>${escapeHtml(txn.id)}</td>
          <td>${escapeHtml(transactionMeta(txn.type).label)}</td>
          <td>${escapeHtml(txn.itemName ?? '—')}</td>
          <td>${escapeHtml(txn.barcode ?? '—')}</td>
          <td>${escapeHtml(txn.quantity != null ? `${txn.quantity} ${txn.unit ?? ''}` : '—')}</td>
          <td>${escapeHtml(txn.actorName)}</td>
          <td>${escapeHtml(txn.referenceId ?? '—')}</td>
          <td>${escapeHtml(formatDateTime(txn.timestamp))}</td>
          <td>${escapeHtml(txn.remarks)}</td>
        </tr>`
      )
      .join('')
    win.document.write(`<!doctype html><html><head><title>Transaction Log</title>
      <style>
        body { font-family: Arial, sans-serif; padding: 24px; color: #1e293b; }
        h1 { font-size: 18px; margin: 0 0 4px; }
        p.meta { font-size: 12px; color: #64748b; margin: 0 0 16px; }
        table { width: 100%; border-collapse: collapse; font-size: 10.5px; }
        th, td { border: 1px solid #cbd5e1; padding: 5px 7px; text-align: left; }
        th { background: #f1f5f9; text-transform: uppercase; font-size: 9.5px; letter-spacing: 0.04em; }
      </style></head><body>
      <h1>Solano High School — Transaction Log</h1>
      <p class="meta">Printed by ${escapeHtml(user?.fullName ?? 'Administrator')} on ${escapeHtml(
        formatDateTime(new Date().toISOString())
      )} · ${filtered.length} transaction(s)</p>
      <table><thead><tr><th>Txn ID</th><th>Type</th><th>Item</th><th>Barcode</th><th>Qty</th><th>User</th><th>Reference</th><th>Date &amp; Time</th><th>Remarks</th></tr></thead>
      <tbody>${rows}</tbody></table></body></html>`)
    win.document.close()
    win.focus()
    win.print()
  }

  if (transactions === null) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-16 rounded-2xl" />
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Administrator"
        title="Transactions"
        description="Every approval, rejection, release, and stock movement in one log."
      />

      <div className="rounded-2xl border border-line bg-surface p-5 shadow-sm sm:p-6">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          <Input
            type="search"
            placeholder="Search ID, item, barcode, remarks…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
          />
          <Input
            as="select"
            aria-label="Filter by type"
            value={type}
            onChange={(e) => {
              setType(e.target.value)
              setPage(1)
            }}
          >
            <option value="all">All types</option>
            {Object.entries(TRANSACTION_TYPE_META).map(([value, meta]) => (
              <option key={value} value={value}>
                {meta.label}
              </option>
            ))}
          </Input>
          <Input
            as="select"
            aria-label="Filter by user"
            value={person}
            onChange={(e) => {
              setPerson(e.target.value)
              setPage(1)
            }}
          >
            <option value="all">All users</option>
            {people.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </Input>
          <Input
            as="select"
            aria-label="Filter by item"
            value={itemFilter}
            onChange={(e) => {
              setItemFilter(e.target.value)
              setPage(1)
            }}
          >
            <option value="all">All items</option>
            {itemNames.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </Input>
          <Input
            type="date"
            aria-label="From date"
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value)
              setPage(1)
            }}
          />
          <Input
            type="date"
            aria-label="To date"
            value={toDate}
            onChange={(e) => {
              setToDate(e.target.value)
              setPage(1)
            }}
          />
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-ink-3">
            Showing {filtered.length} of {transactions.length} transactions
            {hasFilters && (
              <button
                type="button"
                className="ml-2 font-semibold text-brand-strong hover:text-brand-strong-hover"
                onClick={resetFilters}
              >
                Clear filters
              </button>
            )}
          </p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" icon={Printer} onClick={handlePrint}>
              Print
            </Button>
            <Button variant="outline" size="sm" icon={Download} onClick={handleExport}>
              Export CSV
            </Button>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Activity}
          title={hasFilters ? 'No matching transactions' : 'No transactions yet'}
          description="Every approval, rejection, release, and stock movement is logged here."
        />
      ) : (
        <>
          <Table>
            <THead>
              <TR>
                <TH>ID</TH>
                <TH>Type</TH>
                <TH>Item</TH>
                <TH>Barcode</TH>
                <TH>Qty</TH>
                <TH>User</TH>
                <TH>Reference</TH>
                <TH>Date &amp; Time</TH>
                <TH>Remarks</TH>
              </TR>
            </THead>
            <TBody>
              {pageItems.map((txn) => {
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
                    <TD className="max-w-[180px] truncate text-xs text-ink-3" title={txn.remarks}>
                      {txn.remarks || '—'}
                    </TD>
                  </TR>
                )
              })}
            </TBody>
          </Table>

          {totalPages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-xs text-ink-3">
                Page {safePage} of {totalPages}
              </p>
              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="sm"
                  icon={ChevronLeft}
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Prev
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
