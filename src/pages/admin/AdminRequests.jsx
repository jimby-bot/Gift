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
import { Ban, Check, ClipboardList, Eye } from '../../components/icons'
import * as itemService from '../../services/itemService'
import * as requestService from '../../services/requestService'
import { formatDate, formatDateTime } from '../../utils/format'

export function itemsSummary(request) {
  const [first, ...rest] = request.items
  if (!first) return '—'
  const firstLine = `${first.itemName} ×${first.quantity}`
  if (rest.length === 0) return firstLine
  return `${firstLine} +${rest.length} more`
}

export default function AdminRequests() {
  const { user } = useAuth()
  const toast = useToast()
  const [requests, setRequests] = useState(null)
  const [items, setItems] = useState([])
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [teacherId, setTeacherId] = useState('all')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [viewing, setViewing] = useState(null)
  const [noteDraft, setNoteDraft] = useState('')
  const [noteBusy, setNoteBusy] = useState(false)
  const [approving, setApproving] = useState(null)
  const [approveNote, setApproveNote] = useState('')
  const [approveBusy, setApproveBusy] = useState(false)
  const [rejecting, setRejecting] = useState(null)
  const [rejectReason, setRejectReason] = useState('')
  const [rejectError, setRejectError] = useState('')
  const [rejectBusy, setRejectBusy] = useState(false)

  async function load() {
    const [allRequests, allItems] = await Promise.all([
      requestService.getRequests(),
      itemService.getItems(),
    ])
    setRequests(allRequests)
    setItems(allItems)
    return { allRequests, allItems }
  }

  useEffect(() => {
    let active = true
    load().catch(() => {
      if (active) {
        setRequests([])
        setItems([])
      }
    })
    return () => {
      active = false
    }
  }, [])

  const teachers = useMemo(() => {
    if (!requests) return []
    const map = new Map()
    requests.forEach((r) => map.set(r.teacherId, r.teacherName))
    return [...map.entries()]
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [requests])

  const itemById = useMemo(
    () => Object.fromEntries(items.map((item) => [item.id, item])),
    [items]
  )

  const filtered = useMemo(() => {
    if (!requests) return []
    const query = search.trim().toLowerCase()
    return requests.filter((request) => {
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
  }, [requests, search, status, teacherId, fromDate, toDate])

  function shortagesOf(request) {
    return request.items.filter(
      (line) => (itemById[line.itemId]?.quantity ?? 0) < line.quantity
    )
  }

  function openView(request) {
    setViewing(request)
    setNoteDraft(request.remarks ?? '')
  }

  function openApprove(request) {
    setApproving(request)
    setApproveNote('')
    setViewing(null)
  }

  function openReject(request) {
    setRejecting(request)
    setRejectReason('')
    setRejectError('')
    setViewing(null)
  }

  async function handleApprove() {
    if (!approving) return
    setApproveBusy(true)
    try {
      await requestService.updateRequestStatus(approving.id, 'approved', {
        actor: user,
        remarks: approveNote.trim(),
      })
      toast({
        type: 'success',
        title: 'Request approved',
        message: `${approving.id} is now awaiting release.`,
      })
      setApproving(null)
      await load()
    } catch (error) {
      toast({ type: 'error', title: 'Could not approve request', message: error.message })
    } finally {
      setApproveBusy(false)
    }
  }

  async function handleReject() {
    if (!rejecting) return
    if (!rejectReason.trim()) {
      setRejectError('A reason is required to reject a request.')
      return
    }
    setRejectBusy(true)
    try {
      await requestService.updateRequestStatus(rejecting.id, 'rejected', {
        actor: user,
        remarks: rejectReason.trim(),
      })
      toast({
        type: 'success',
        title: 'Request rejected',
        message: `${rejecting.id} was rejected and the teacher was noted.`,
      })
      setRejecting(null)
      await load()
    } catch (error) {
      toast({ type: 'error', title: 'Could not reject request', message: error.message })
    } finally {
      setRejectBusy(false)
    }
  }

  async function handleSaveNote() {
    if (!viewing) return
    setNoteBusy(true)
    try {
      await requestService.updateRequestNotes(viewing.id, {
        actor: user,
        remarks: noteDraft,
      })
      toast({ type: 'success', title: 'Note saved', message: `Notes on ${viewing.id} were updated.` })
      setViewing(null)
      await load()
    } catch (error) {
      toast({ type: 'error', title: 'Could not save note', message: error.message })
    } finally {
      setNoteBusy(false)
    }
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
        title="Item Requests"
        description="Review, approve, or reject supply requests submitted by teachers."
      />

      <div className="rounded-2xl border border-line bg-surface p-5 shadow-sm sm:p-6">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
          <Input
            type="search"
            placeholder="Search ID, teacher, purpose…"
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
        <p className="mt-3 text-xs text-ink-3">
          Showing {filtered.length} of {requests.length} requests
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
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title={hasFilters ? 'No matching requests' : 'No requests yet'}
          description={
            hasFilters
              ? 'Adjust the filters to see more requests.'
              : 'Teacher supply requests will appear here for approval.'
          }
        />
      ) : (
        <Table>
          <THead>
            <TR>
              <TH>Request ID</TH>
              <TH>Teacher</TH>
              <TH>Items</TH>
              <TH>Date Requested</TH>
              <TH>Date Needed</TH>
              <TH>Status</TH>
              <TH className="text-right">Actions</TH>
            </TR>
          </THead>
          <TBody>
            {filtered.map((request) => {
              const pending = request.status === 'pending'
              return (
                <TR key={request.id}>
                  <TD className="font-semibold text-brand-strong">{request.id}</TD>
                  <TD>
                    <p className="font-medium text-ink">{request.teacherName}</p>
                    <p className="text-xs text-ink-3">{request.teacherDepartment || '—'}</p>
                  </TD>
                  <TD className="max-w-[200px] truncate">{itemsSummary(request)}</TD>
                  <TD className="whitespace-nowrap">{formatDate(request.createdAt)}</TD>
                  <TD className="whitespace-nowrap">{formatDate(request.dateNeeded)}</TD>
                  <TD>
                    <Badge variant={REQUEST_STATUS_VARIANT[request.status]}>
                      {REQUEST_STATUS_LABEL[request.status]}
                    </Badge>
                  </TD>
                  <TD>
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="sm" icon={Eye} onClick={() => openView(request)}>
                        View
                      </Button>
                      {pending && (
                        <>
                          <Button variant="ghost" size="sm" icon={Check} onClick={() => openApprove(request)}>
                            <span className="font-semibold text-emerald-700 dark:text-emerald-300">Approve</span>
                          </Button>
                          <Button variant="ghost" size="sm" icon={Ban} onClick={() => openReject(request)}>
                            <span className="font-semibold text-red-600 dark:text-red-400">Reject</span>
                          </Button>
                        </>
                      )}
                    </div>
                  </TD>
                </TR>
              )
            })}
          </TBody>
        </Table>
      )}

      {/* Details modal */}
      <Modal
        open={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title={viewing ? `Request ${viewing.id}` : ''}
        size="lg"
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              loading={noteBusy}
              onClick={handleSaveNote}
            >
              Save Note
            </Button>
            {viewing?.status === 'pending' && (
              <>
                <Button variant="danger" icon={Ban} onClick={() => openReject(viewing)}>
                  Reject
                </Button>
                <Button variant="primary" icon={Check} onClick={() => openApprove(viewing)}>
                  Approve
                </Button>
              </>
            )}
            <Button variant="outline" onClick={() => setViewing(null)}>
              Close
            </Button>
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
                <p className="text-xs text-ink-3">{viewing.teacherDepartment || '—'}</p>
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
                  <TH>Requested</TH>
                  <TH>In Stock</TH>
                  <TH>Stock Check</TH>
                </TR>
              </THead>
              <TBody>
                {viewing.items.map((line) => {
                  const stock = itemById[line.itemId]?.quantity ?? 0
                  const enough = stock >= line.quantity
                  return (
                    <TR key={line.itemId}>
                      <TD className="font-medium text-ink">
                        <div className="flex items-center gap-3">
                          <ItemThumb
                            image={line.image || itemById[line.itemId]?.image}
                            name={line.itemName}
                            size="xs"
                          />
                          <span>{line.itemName}</span>
                        </div>
                      </TD>
                      <TD>
                        {line.quantity} {line.unit}(s)
                      </TD>
                      <TD>
                        {stock} {line.unit}(s)
                      </TD>
                      <TD>
                        <Badge variant={enough ? 'success' : 'danger'}>
                          {enough ? 'Enough stock' : `Insufficient (${stock} left)`}
                        </Badge>
                      </TD>
                    </TR>
                  )
                })}
              </TBody>
            </Table>

            <Input
              as="textarea"
              rows={2}
              label="Remarks / Notes"
              hint="Visible to the teacher. Saved with the request."
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
            />

            {viewing.status === 'pending' &&
              shortagesOf(viewing).length > 0 && (
                <p className="rounded-xl bg-red-50 dark:bg-red-500/10 p-3 text-sm font-medium text-red-700 dark:text-red-300">
                  Cannot approve: {shortagesOf(viewing).length} item(s) do not have enough stock.
                  Reject the request or restock first.
                </p>
              )}
          </div>
        )}
      </Modal>

      {/* Approve confirm */}
      <Modal
        open={Boolean(approving)}
        onClose={() => setApproving(null)}
        title={approving ? `Approve ${approving.id}?` : ''}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setApproving(null)}>
              Back
            </Button>
            <Button
              variant="primary"
              icon={Check}
              loading={approveBusy}
              disabled={approving ? shortagesOf(approving).length > 0 : false}
              onClick={handleApprove}
            >
              Approve Request
            </Button>
          </>
        }
      >
        {approving && (
          <div className="space-y-3">
            <p className="text-sm text-ink-2">
              The request will be marked <span className="font-semibold">Approved</span> and awaits
              release at the stock room. No stock is deducted yet.
            </p>
            <Input
              as="textarea"
              rows={2}
              label="Note to the teacher (optional)"
              placeholder="e.g. Ready for pickup tomorrow."
              value={approveNote}
              onChange={(e) => setApproveNote(e.target.value)}
            />
            {shortagesOf(approving).length > 0 && (
              <p className="rounded-lg bg-red-50 dark:bg-red-500/10 p-2.5 text-xs font-semibold text-red-700 dark:text-red-300">
                Stock is insufficient for {shortagesOf(approving).length} item(s). Approval is
                blocked until the inventory is restocked.
              </p>
            )}
          </div>
        )}
      </Modal>

      {/* Reject confirm */}
      <Modal
        open={Boolean(rejecting)}
        onClose={() => setRejecting(null)}
        title={rejecting ? `Reject ${rejecting.id}?` : ''}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setRejecting(null)}>
              Back
            </Button>
            <Button variant="danger" icon={Ban} loading={rejectBusy} onClick={handleReject}>
              Reject Request
            </Button>
          </>
        }
      >
        {rejecting && (
          <div className="space-y-3">
            <p className="text-sm text-ink-2">
              The request will be marked <span className="font-semibold">Rejected</span>. The teacher
              will see your reason on the request.
            </p>
            <Input
              as="textarea"
              rows={2}
              label="Reason (required)"
              placeholder="e.g. Stock is reserved for the elementary department."
              value={rejectReason}
              error={rejectError}
              onChange={(e) => {
                setRejectReason(e.target.value)
                if (e.target.value.trim()) setRejectError('')
              }}
            />
          </div>
        )}
      </Modal>
    </div>
  )
}
