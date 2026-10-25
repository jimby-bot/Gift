import { useEffect, useMemo, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../components/Toast'
import Badge, { REQUEST_STATUS_LABEL, REQUEST_STATUS_VARIANT } from '../../components/Badge'
import Button from '../../components/Button'
import Input from '../../components/Input'
import EmptyState from '../../components/EmptyState'
import Modal from '../../components/Modal'
import ItemThumb from '../../components/ItemThumb'
import PageHeader from '../../components/PageHeader'
import PrintGate from '../../components/PrintGate'
import Skeleton from '../../components/Skeleton'
import { Table, TBody, TH, THead, TR, TD } from '../../components/Table'
import { ClipboardList, Eye, Printer, Search } from '../../components/icons'
import * as requestService from '../../services/requestService'
import { formatDate, formatDateTime } from '../../utils/format'
import { itemsSummary } from './TeacherHome'

// Printable claim slip: the stock room scans the QR to open the request.
function RequestSlip({ request }) {
  return (
    <div style={{ fontFamily: 'Arial, sans-serif', color: '#0f172a', maxWidth: 640, margin: '0 auto' }}>
      <div style={{ textAlign: 'center', borderBottom: '2px solid #0f172a', paddingBottom: 10 }}>
        <p style={{ margin: 0, fontSize: 18, fontWeight: 700, letterSpacing: 0.5 }}>
          Solano High School
        </p>
        <p style={{ margin: '2px 0 0', fontSize: 11, color: '#475569' }}>
          Stock Room · Supply Request Slip
        </p>
      </div>

      <div style={{ display: 'flex', gap: 18, marginTop: 16 }}>
        <div style={{ flexShrink: 0, textAlign: 'center' }}>
          <QRCodeSVG value={request.id} size={92} level="M" />
          <p style={{ margin: '4px 0 0', fontSize: 10, fontFamily: 'monospace', color: '#475569' }}>
            {request.id}
          </p>
        </div>
        <table style={{ flex: 1, fontSize: 12, borderCollapse: 'collapse' }}>
          <tbody>
            <tr>
              <td style={{ padding: '3px 8px 3px 0', color: '#475569', width: 110 }}>Requested by</td>
              <td style={{ padding: 3, fontWeight: 700 }}>{request.teacherName}</td>
            </tr>
            <tr>
              <td style={{ padding: '3px 8px 3px 0', color: '#475569' }}>Department</td>
              <td style={{ padding: 3 }}>{request.teacherDepartment || '—'}</td>
            </tr>
            <tr>
              <td style={{ padding: '3px 8px 3px 0', color: '#475569' }}>Date requested</td>
              <td style={{ padding: 3 }}>{formatDateTime(request.createdAt)}</td>
            </tr>
            <tr>
              <td style={{ padding: '3px 8px 3px 0', color: '#475569' }}>Date needed</td>
              <td style={{ padding: 3 }}>{formatDate(request.dateNeeded)}</td>
            </tr>
            <tr>
              <td style={{ padding: '3px 8px 3px 0', color: '#475569' }}>Status</td>
              <td style={{ padding: 3, fontWeight: 700, textTransform: 'uppercase' }}>
                {REQUEST_STATUS_LABEL[request.status]}
                {request.status === 'released' && request.releasedAt
                  ? ` · ${formatDateTime(request.releasedAt)}`
                  : ''}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <table
        style={{
          width: '100%',
          marginTop: 16,
          borderCollapse: 'collapse',
          fontSize: 12,
        }}
      >
        <thead>
          <tr>
            {['Item', 'Quantity', 'Unit'].map((h) => (
              <th
                key={h}
                style={{
                  border: '1px solid #94a3b8',
                  background: '#f1f5f9',
                  padding: '5px 8px',
                  textAlign: 'left',
                  fontSize: 10,
                  textTransform: 'uppercase',
                  letterSpacing: 0.4,
                }}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {request.items.map((line) => (
            <tr key={line.itemId}>
              <td style={{ border: '1px solid #94a3b8', padding: '5px 8px' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {line.image && (
                    <img
                      src={line.image}
                      alt=""
                      style={{
                        width: 30,
                        height: 30,
                        objectFit: 'contain',
                        border: '1px solid #e2e8f0',
                        borderRadius: 4,
                        flexShrink: 0,
                      }}
                    />
                  )}
                  {line.itemName}
                </span>
              </td>
              <td style={{ border: '1px solid #94a3b8', padding: '5px 8px' }}>{line.quantity}</td>
              <td style={{ border: '1px solid #94a3b8', padding: '5px 8px' }}>{line.unit}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <p style={{ margin: '12px 0 0', fontSize: 12 }}>
        <span style={{ color: '#475569' }}>Purpose: </span>
        {request.purpose}
      </p>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          gap: 24,
          marginTop: 40,
          fontSize: 11,
        }}
      >
        {[
          ['Requested by', request.teacherName],
          ['Approved by', request.approvedBy ?? ''],
          ['Released by', request.releasedBy ?? ''],
        ].map(([role, name]) => (
          <div key={role} style={{ flex: 1, textAlign: 'center' }}>
            <div style={{ borderTop: '1px solid #0f172a', paddingTop: 4 }}>{role}</div>
            <div style={{ color: '#475569' }}>{name || '________________'}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function TeacherRequests() {
  const { user } = useAuth()
  const toast = useToast()
  const [requests, setRequests] = useState(null)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [viewing, setViewing] = useState(null)
  const [slipRequest, setSlipRequest] = useState(null)
  const [cancelling, setCancelling] = useState(null)
  const [cancellingBusy, setCancellingBusy] = useState(false)

  async function load() {
    const mine = await requestService.getRequestsByTeacher(user.id)
    setRequests(mine)
  }

  useEffect(() => {
    let active = true
    requestService
      .getRequestsByTeacher(user.id)
      .then((mine) => {
        if (active) setRequests(mine)
      })
      .catch(() => {
        if (active) setRequests([])
      })
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.id])

  const filtered = useMemo(() => {
    if (!requests) return []
    const query = search.trim().toLowerCase()
    return requests.filter((request) => {
      if (status !== 'all' && request.status !== status) return false
      const day = request.createdAt.slice(0, 10)
      if (fromDate && day < fromDate) return false
      if (toDate && day > toDate) return false
      if (!query) return true
      const haystack = [
        request.id,
        request.purpose,
        ...request.items.map((line) => line.itemName),
      ]
        .join(' ')
        .toLowerCase()
      return haystack.includes(query)
    })
  }, [requests, search, status, fromDate, toDate])

  async function handleCancel() {
    if (!cancelling) return
    setCancellingBusy(true)
    try {
      await requestService.updateRequestStatus(cancelling.id, 'cancelled', {
        actor: user,
        remarks: 'Cancelled by the requesting teacher.',
      })
      toast({
        type: 'success',
        title: 'Request cancelled',
        message: `${cancelling.id} is now marked as Cancelled.`,
      })
      setCancelling(null)
      setViewing(null)
      await load()
    } catch (error) {
      toast({ type: 'error', title: 'Could not cancel request', message: error.message })
    } finally {
      setCancellingBusy(false)
    }
  }

  if (requests === null) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-16 rounded-2xl" />
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    )
  }

  const hasFilters = search || status !== 'all' || fromDate || toDate

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Teacher portal"
        title="Request History"
        description="Track every supply request, its status, and its claim slip."
      />

      <div className="rounded-2xl border border-line bg-surface p-5 shadow-sm sm:p-6">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <Input
            type="search"
            placeholder="Search ID, purpose, or item…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Input
            as="select"
            aria-label="Filter by status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="all">All statuses</option>
            {Object.entries(REQUEST_STATUS_LABEL).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Input>
          <Input
            type="date"
            label=""
            aria-label="Requested from"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
          />
          <Input
            type="date"
            label=""
            aria-label="Requested to"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
          />
        </div>
        <p className="mt-3 text-xs text-ink-3">
          Showing {filtered.length} of {requests.length} requests
          {hasFilters && (
            <button
              type="button"
              className="ml-2 font-semibold text-brand-strong hover:text-brand-strong-hover"
              onClick={() => {
                setSearch('')
                setStatus('all')
                setFromDate('')
                setToDate('')
              }}
            >
              Clear filters
            </button>
          )}
        </p>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title={hasFilters ? 'No matching requests' : 'No requests yet'}
          description={
            hasFilters
              ? 'Adjust your filters to see more of your request history.'
              : 'When you submit a supply request it will appear here with its full status history.'
          }
        />
      ) : (
        <Table>
          <THead>
            <TR>
              <TH>Request ID</TH>
              <TH>Items</TH>
              <TH>Date Requested</TH>
              <TH>Date Needed</TH>
              <TH>Status</TH>
              <TH className="text-right">Actions</TH>
            </TR>
          </THead>
          <TBody>
            {filtered.map((request) => (
              <TR key={request.id}>
                <TD className="font-semibold text-brand-strong">{request.id}</TD>
                <TD className="max-w-[220px] truncate">{itemsSummary(request)}</TD>
                <TD className="whitespace-nowrap">{formatDate(request.createdAt)}</TD>
                <TD className="whitespace-nowrap">{formatDate(request.dateNeeded)}</TD>
                <TD>
                  <Badge variant={REQUEST_STATUS_VARIANT[request.status]}>
                    {REQUEST_STATUS_LABEL[request.status]}
                  </Badge>
                </TD>
                <TD>
                  <div className="flex justify-end gap-1.5">
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={Eye}
                      onClick={() => setViewing(request)}
                    >
                      View
                    </Button>
                    {request.status === 'pending' && (
                      <Button variant="ghost" size="sm" onClick={() => setCancelling(request)}>
                        <span className="font-semibold text-red-600 dark:text-red-400">Cancel</span>
                      </Button>
                    )}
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
          <>
            {viewing?.status === 'pending' && (
              <Button variant="danger" onClick={() => setCancelling(viewing)}>
                Cancel Request
              </Button>
            )}
            <Button variant="outline" onClick={() => setViewing(null)}>
              Close
            </Button>
            {viewing && (
              <Button variant="primary" icon={Printer} onClick={() => setSlipRequest(viewing)}>
                Print Slip
              </Button>
            )}
          </>
        }
      >
        {viewing && (
          <div className="space-y-5">
            <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-ink-4">
                  Requested by
                </p>
                <p className="text-sm font-semibold text-ink">{viewing.teacherName}</p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-ink-4">Status</p>
                <Badge variant={REQUEST_STATUS_VARIANT[viewing.status]}>
                  {REQUEST_STATUS_LABEL[viewing.status]}
                </Badge>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-ink-4">
                  Date requested
                </p>
                <p className="text-sm text-ink-2">{formatDateTime(viewing.createdAt)}</p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-ink-4">
                  Date needed
                </p>
                <p className="text-sm text-ink-2">{formatDate(viewing.dateNeeded)}</p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-ink-4">
                  Approved
                </p>
                <p className="text-sm text-ink-2">
                  {viewing.approvedAt ? formatDateTime(viewing.approvedAt) : '—'}
                  {viewing.approvedBy ? ` by ${viewing.approvedBy}` : ''}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-ink-4">
                  Released
                </p>
                <p className="text-sm text-ink-2">
                  {viewing.releasedAt ? formatDateTime(viewing.releasedAt) : '—'}
                  {viewing.releasedBy ? ` by ${viewing.releasedBy}` : ''}
                </p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs font-medium uppercase tracking-wide text-ink-4">
                  Purpose / Reason
                </p>
                <p className="text-sm text-ink-2">{viewing.purpose}</p>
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

            {viewing.remarks && (
              <div className="rounded-xl bg-surface-2 p-3.5 ring-1 ring-inset ring-line">
                <p className="text-xs font-medium uppercase tracking-wide text-ink-4">
                  Administrator remarks
                </p>
                <p className="mt-1 text-sm text-ink-2">{viewing.remarks}</p>
              </div>
            )}

            <div>
              <p className="mb-2 text-xs font-medium uppercase tracking-wide text-ink-4">
                Timeline
              </p>
              <div className="space-y-1.5">
                {[
                  { label: 'Submitted', at: viewing.createdAt },
                  { label: 'Approved', at: viewing.approvedAt },
                  { label: 'Released', at: viewing.releasedAt },
                  { label: 'Rejected', at: viewing.rejectedAt },
                  { label: 'Cancelled', at: viewing.cancelledAt },
                ]
                  .filter((event) => Boolean(event.at))
                  .map((event) => (
                    <div key={event.label} className="flex items-center gap-2 text-sm">
                      <span className="h-1.5 w-1.5 rounded-full bg-brand-soft0" />
                      <span className="font-medium text-ink-2">{event.label}</span>
                      <span className="text-ink-3">{formatDateTime(event.at)}</span>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(cancelling)}
        onClose={() => setCancelling(null)}
        title={cancelling ? `Cancel ${cancelling.id}?` : ''}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setCancelling(null)}>
              Keep Request
            </Button>
            <Button variant="danger" loading={cancellingBusy} onClick={handleCancel}>
              Yes, Cancel It
            </Button>
          </>
        }
      >
        <p className="text-sm text-ink-2">
          This request will be marked as <span className="font-semibold">Cancelled</span>. The
          record stays in your history and cannot be re-opened.
        </p>
      </Modal>

      <PrintGate active={Boolean(slipRequest)} onDone={() => setSlipRequest(null)}>
        {slipRequest && <RequestSlip request={slipRequest} />}
      </PrintGate>
    </div>
  )
}
