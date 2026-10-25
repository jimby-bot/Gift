import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../components/Toast'
import Badge, { REQUEST_STATUS_LABEL, REQUEST_STATUS_VARIANT } from '../../components/Badge'
import Button from '../../components/Button'
import Input from '../../components/Input'
import EmptyState from '../../components/EmptyState'
import ItemThumb from '../../components/ItemThumb'
import Modal from '../../components/Modal'
import PageHeader from '../../components/PageHeader'
import Skeleton from '../../components/Skeleton'
import { Table, TBody, TH, THead, TR, TD } from '../../components/Table'
import { Download, Eye, History, Printer } from '../../components/icons'
import * as requestService from '../../services/requestService'
import { downloadCSV } from '../../utils/csv'
import { formatDate, formatDateTime } from '../../utils/format'
import { itemsSummary } from './AdminRequests'

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')

export default function AdminHistory() {
  const { user } = useAuth()
  const toast = useToast()
  const [requests, setRequests] = useState(null)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [teacherId, setTeacherId] = useState('all')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [viewing, setViewing] = useState(null)

  useEffect(() => {
    let active = true
    requestService
      .getRequests()
      .then((all) => {
        if (active) setRequests(all)
      })
      .catch(() => {
        if (active) setRequests([])
      })
    return () => {
      active = false
    }
  }, [])

  const accepted = useMemo(
    () => (requests ?? []).filter((r) => ['approved', 'released'].includes(r.status)),
    [requests]
  )

  const teachers = useMemo(() => {
    const map = new Map()
    accepted.forEach((r) => map.set(r.teacherId, r.teacherName))
    return [...map.entries()]
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [accepted])

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return accepted.filter((request) => {
      if (status !== 'all' && request.status !== status) return false
      if (teacherId !== 'all' && request.teacherId !== teacherId) return false
      const day = request.createdAt.slice(0, 10)
      if (fromDate && day < fromDate) return false
      if (toDate && day > toDate) return false
      if (!query) return true
      return [request.id, request.teacherName, request.purpose, ...request.items.map((l) => l.itemName)]
        .join(' ')
        .toLowerCase()
        .includes(query)
    })
  }, [accepted, search, status, teacherId, fromDate, toDate])

  const csvHeaders = [
    'Request ID',
    'Teacher',
    'Department',
    'Items',
    'Total Units',
    'Purpose',
    'Date Requested',
    'Date Approved',
    'Date Released',
    'Approved By',
    'Status',
  ]

  const csvRows = filtered.map((request) => [
    request.id,
    request.teacherName,
    request.teacherDepartment,
    request.items.map((l) => `${l.itemName} x${l.quantity} ${l.unit}`).join('; '),
    request.items.reduce((sum, l) => sum + l.quantity, 0),
    request.purpose,
    formatDate(request.createdAt),
    formatDate(request.approvedAt),
    formatDate(request.releasedAt),
    request.approvedBy ?? '—',
    REQUEST_STATUS_LABEL[request.status],
  ])

  function handleExport() {
    downloadCSV(`accepted-requests-${new Date().toISOString().slice(0, 10)}.csv`, csvHeaders, csvRows)
    toast({ type: 'success', title: 'Export ready', message: `${filtered.length} row(s) exported to CSV.` })
  }

  function handlePrint() {
    const win = window.open('', '_blank', 'width=960,height=700')
    if (!win) {
      toast({ type: 'warning', title: 'Pop-up blocked', message: 'Allow pop-ups for this site to print.' })
      return
    }
    const rows = filtered
      .map(
        (request) => `<tr>
          <td>${escapeHtml(request.id)}</td>
          <td>${escapeHtml(request.teacherName)}</td>
          <td>${escapeHtml(request.items.map((l) => `${l.itemName} ×${l.quantity}`).join('; '))}</td>
          <td>${escapeHtml(formatDate(request.createdAt))}</td>
          <td>${escapeHtml(formatDate(request.approvedAt))}</td>
          <td>${escapeHtml(formatDate(request.releasedAt))}</td>
          <td>${escapeHtml(request.approvedBy ?? '—')}</td>
          <td>${escapeHtml(REQUEST_STATUS_LABEL[request.status])}</td>
        </tr>`
      )
      .join('')
    win.document.write(`<!doctype html><html><head><title>Accepted Requests History</title>
      <style>
        body { font-family: Arial, sans-serif; padding: 24px; color: #1e293b; }
        h1 { font-size: 18px; margin: 0 0 4px; }
        p.meta { font-size: 12px; color: #64748b; margin: 0 0 16px; }
        table { width: 100%; border-collapse: collapse; font-size: 11px; }
        th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; }
        th { background: #f1f5f9; text-transform: uppercase; font-size: 10px; letter-spacing: 0.04em; }
      </style></head><body>
      <h1>Solano High School — Accepted Requests History</h1>
      <p class="meta">Printed by ${escapeHtml(user.fullName)} on ${escapeHtml(formatDateTime(new Date().toISOString()))} · ${filtered.length} request(s)</p>
      <table><thead><tr><th>Request ID</th><th>Teacher</th><th>Items</th><th>Requested</th><th>Approved</th><th>Released</th><th>Approved By</th><th>Status</th></tr></thead>
      <tbody>${rows}</tbody></table></body></html>`)
    win.document.close()
    win.focus()
    win.print()
  }

  if (requests === null) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-16 rounded-2xl" />
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    )
  }

  const hasFilters = search || status !== 'all' || teacherId !== 'all' || fromDate || toDate

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Administrator"
        title="Accepted Requests"
        description="Approved and released requests, kept for audit and reporting."
      />

      <div className="rounded-2xl border border-line bg-surface p-5 shadow-sm sm:p-6">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
          <Input
            type="search"
            placeholder="Search ID, teacher, item…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Input
            as="select"
            aria-label="Filter by status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="all">Approved & Released</option>
            <option value="approved">Approved only</option>
            <option value="released">Released only</option>
          </Input>
          <Input
            as="select"
            aria-label="Filter by teacher"
            value={teacherId}
            onChange={(e) => setTeacherId(e.target.value)}
          >
            <option value="all">All teachers</option>
            {teachers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </Input>
          <Input
            type="date"
            aria-label="Requested from"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
          />
          <Input
            type="date"
            aria-label="Requested to"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
          />
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-ink-3">
            Showing {filtered.length} of {accepted.length} accepted requests
            {hasFilters && (
              <button
                type="button"
                className="ml-2 font-semibold text-brand-strong hover:text-brand-strong-hover"
                onClick={() => {
                  setSearch('')
                  setStatus('all')
                  setTeacherId('all')
                  setFromDate('')
                  setToDate('')
                }}
              >
                Clear filters
              </button>
            )}
          </p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" icon={Download} onClick={handleExport}>
              Export CSV
            </Button>
            <Button variant="outline" size="sm" icon={Printer} onClick={handlePrint}>
              Print
            </Button>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={History}
          title={hasFilters ? 'No matching requests' : 'No accepted requests yet'}
          description={
            hasFilters
              ? 'Adjust the filters to see more records.'
              : 'Approved and released requests will appear here.'
          }
        />
      ) : (
        <Table>
          <THead>
            <TR>
              <TH>Request ID</TH>
              <TH>Teacher</TH>
              <TH>Items</TH>
              <TH>Requested</TH>
              <TH>Approved</TH>
              <TH>Released</TH>
              <TH>Approved By</TH>
              <TH>Status</TH>
              <TH className="text-right">Actions</TH>
            </TR>
          </THead>
          <TBody>
            {filtered.map((request) => (
              <TR key={request.id}>
                <TD className="font-semibold text-brand-strong">{request.id}</TD>
                <TD>{request.teacherName}</TD>
                <TD className="max-w-[200px] truncate">{itemsSummary(request)}</TD>
                <TD className="whitespace-nowrap">{formatDate(request.createdAt)}</TD>
                <TD className="whitespace-nowrap">{formatDate(request.approvedAt)}</TD>
                <TD className="whitespace-nowrap">{formatDate(request.releasedAt)}</TD>
                <TD>{request.approvedBy ?? '—'}</TD>
                <TD>
                  <Badge variant={REQUEST_STATUS_VARIANT[request.status]}>
                    {REQUEST_STATUS_LABEL[request.status]}
                  </Badge>
                </TD>
                <TD>
                  <div className="flex justify-end">
                    <Button variant="ghost" size="sm" icon={Eye} onClick={() => setViewing(request)}>
                      View
                    </Button>
                  </div>
                </TD>
              </TR>
            ))}
          </TBody>
        </Table>
      )}

      <Modal
        open={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title={viewing ? `Request ${viewing.id}` : ''}
        size="lg"
        footer={
          <Button variant="outline" onClick={() => setViewing(null)}>
            Close
          </Button>
        }
      >
        {viewing && (
          <div className="space-y-5">
            <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-ink-4">Teacher</p>
                <p className="text-sm font-semibold text-ink">{viewing.teacherName}</p>
                <p className="text-xs text-ink-3">{viewing.teacherDepartment || '—'}</p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-ink-4">Status</p>
                <Badge variant={REQUEST_STATUS_VARIANT[viewing.status]}>
                  {REQUEST_STATUS_LABEL[viewing.status]}
                </Badge>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-ink-4">Purpose</p>
                <p className="text-sm text-ink-2">{viewing.purpose}</p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-ink-4">
                  Date needed
                </p>
                <p className="text-sm text-ink-2">{formatDate(viewing.dateNeeded)}</p>
              </div>
            </div>

            <Table className="shadow-none">
              <THead>
                <TR>
                  <TH>Item</TH>
                  <TH>Quantity</TH>
                  <TH>Unit</TH>
                </TR>
              </THead>
              <TBody>
                {viewing.items.map((line) => (
                  <TR key={line.itemId}>
                    <TD className="font-medium text-ink">
                      <div className="flex items-center gap-3">
                        <ItemThumb image={line.image} name={line.itemName} size="xs" />
                        <span>{line.itemName}</span>
                      </div>
                    </TD>
                    <TD>{line.quantity}</TD>
                    <TD>{line.unit}</TD>
                  </TR>
                ))}
              </TBody>
            </Table>

            <div className="grid gap-x-6 gap-y-3 sm:grid-cols-3">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-ink-4">
                  Approved
                </p>
                <p className="text-sm text-ink-2">{formatDateTime(viewing.approvedAt)}</p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-ink-4">
                  Released
                </p>
                <p className="text-sm text-ink-2">{formatDateTime(viewing.releasedAt)}</p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-ink-4">
                  Approved by
                </p>
                <p className="text-sm text-ink-2">{viewing.approvedBy ?? '—'}</p>
              </div>
            </div>

            {viewing.remarks && (
              <div className="rounded-xl bg-surface-2 p-3.5 ring-1 ring-inset ring-line">
                <p className="text-xs font-medium uppercase tracking-wide text-ink-4">Remarks</p>
                <p className="mt-1 text-sm text-ink-2">{viewing.remarks}</p>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}
