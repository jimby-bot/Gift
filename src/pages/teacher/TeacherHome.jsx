
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../components/Toast'
import Badge, { REQUEST_STATUS_LABEL, REQUEST_STATUS_VARIANT } from '../../components/Badge'
import Button from '../../components/Button'
import Input from '../../components/Input'
import EmptyState from '../../components/EmptyState'
import ItemThumb from '../../components/ItemThumb'
import Skeleton from '../../components/Skeleton'
import { Table, TBody, TH, THead, TR, TD } from '../../components/Table'
import { AlertTriangle, ArrowRight, Box, ClipboardList } from '../../components/icons'
import * as itemService from '../../services/itemService'
import * as requestService from '../../services/requestService'
import { formatDate, greeting, todayISO } from '../../utils/format'

export function stockStatus(item) {
  if (item.quantity <= 0) return { label: 'Out of Stock', variant: 'danger' }
  if (item.quantity <= item.minStock) return { label: 'Low Stock', variant: 'warning' }
  return { label: 'In Stock', variant: 'success' }
}

export function itemsSummary(request) {
  const [first, ...rest] = request.items
  if (!first) return '—'
  const firstLine = `${first.itemName} ×${first.quantity}`
  if (rest.length === 0) return firstLine
  return `${firstLine} +${rest.length} more`
}

function StatCard({ value, label, variant }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-4 shadow-sm">
      <p className="text-2xl font-bold text-ink sm:text-3xl">{value}</p>
      <div className="mt-2">
        <Badge variant={variant}>{label}</Badge>
      </div>
    </div>
  )
}

export default function TeacherHome() {
  const { user } = useAuth()
  const toast = useToast()
  const [requests, setRequests] = useState(null)
  const [items, setItems] = useState(null)
  const [quick, setQuick] = useState({
    itemId: '',
    quantity: 1,
    purpose: '',
    dateNeeded: '',
  })
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  async function load() {
    const [myRequests, allItems] = await Promise.all([
      requestService.getRequestsByTeacher(user.id),
      itemService.getItems(),
    ])
    setRequests(myRequests)
    setItems(allItems)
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.id])

  if (requests === null || items === null) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-24 w-full rounded-2xl" />

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-2xl" />
          ))}
        </div>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <Skeleton className="h-80 rounded-2xl" />
          <Skeleton className="h-80 rounded-2xl xl:col-span-2" />
        </div>
      </div>
    )
  }

  const pendingCount = requests.filter(
    (r) => r.status === 'pending'
  ).length

  const approvedReleased = requests.filter((r) =>
    ['approved', 'released'].includes(r.status)
  ).length

  const rejectedCount = requests.filter(
    (r) => r.status === 'rejected'
  ).length

  const cancelledCount = requests.filter(
    (r) => r.status === 'cancelled'
  ).length

  const lowStock = items.filter(
    (i) => i.quantity <= i.minStock
  )

  const inStock = items.filter(
    (i) => i.quantity > 0
  )

  const recent = requests.slice(0, 5)
  const today = todayISO()

  const quickItem =
    items.find((i) => i.id === quick.itemId) ?? null

  function validateQuick() {
    const next = {}

    if (!quick.itemId) {
      next.itemId = 'Choose an item to request.'
    }

    const qty = Number(quick.quantity)

    if (!Number.isInteger(qty) || qty < 1) {
      next.quantity = 'Quantity must be a whole number of 1 or more.'
    } else {
      const item = items.find((i) => i.id === quick.itemId)

      if (item && qty > item.quantity) {
        next.quantity = `Only ${item.quantity} ${item.unit}(s) in stock.`
      }
    }

    if (!quick.purpose.trim()) {
      next.purpose = 'Please state the purpose.'
    }

    if (!quick.dateNeeded) {
      next.dateNeeded = 'Choose the date you need this.'
    } else if (quick.dateNeeded < today) {
      next.dateNeeded = 'Date needed cannot be in the past.'
    }

    setErrors(next)
    return Object.keys(next).length === 0
  }

  async function handleQuickRequest(event) {
    event.preventDefault()

    if (!validateQuick()) return

    setSubmitting(true)

    try {
      const request = await requestService.createRequest({
        teacher: user,
        items: [
          {
            itemId: quick.itemId,
            quantity: Number(quick.quantity),
          },
        ],
        purpose: quick.purpose,
        dateNeeded: quick.dateNeeded,
      })

      toast({
        type: 'success',
        title: 'Request submitted',
        message: `${request.id} is now pending for approval.`,
      })

      setQuick({
        itemId: '',
        quantity: 1,
        purpose: '',
        dateNeeded: '',
      })

      await load()
    } catch (error) {
      toast({
        type: 'error',
        title: 'Could not submit request',
        message: error.message,
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-w-0 space-y-6">

      {/* Welcome Header */}
      <div className="rounded-2xl border border-line bg-surface p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-strong">
              Teacher portal
            </p>

            <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink">
              {greeting()}, {user.fullName.split(' ')[0]}
            </h1>

            <p className="mt-1 text-sm text-ink-3">
              {new Date().toLocaleDateString('en-PH', {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
                year: 'numeric',
              })}
            </p>
          </div>

          <Badge variant="info">
            Teacher · {user.department}
          </Badge>
        </div>
      </div>

      {/* Request Statistics */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
        <StatCard
          value={requests.length}
          label="Total Requests"
          variant="primary"
        />

        <StatCard
          value={pendingCount}
          label="Pending"
          variant="warning"
        />

        <StatCard
          value={approvedReleased}
          label="Approved / Released"
          variant="info"
        />

        <StatCard
          value={rejectedCount}
          label="Rejected"
          variant="danger"
        />

        <StatCard
          value={cancelledCount}
          label="Cancelled"
          variant="gray"
        />
      </div>

      {/* Low Stock Notice */}
      {lowStock.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 p-4">
          <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />

          <p className="min-w-0 flex-1 text-sm text-amber-800 dark:text-amber-200">
            <span className="font-semibold">
              Low stock notice:{' '}
            </span>

            {lowStock
              .slice(0, 3)
              .map(
                (i) =>
                  `${i.name} (${i.quantity} ${i.unit}(s) left)`
              )
              .join(', ')}

            {lowStock.length > 3 &&
              ` +${lowStock.length - 3} more`}
          </p>

          <Button
            variant="outline"
            size="sm"
            to="/teacher/items"
          >
            View items
          </Button>
        </div>
      )}

      {/* Quick Request and Recent Requests */}
      <div className="grid min-w-0 grid-cols-1 items-start gap-5 sm:gap-6 xl:grid-cols-3">

        {/* Quick Request */}
        <section className="min-w-0 rounded-2xl border border-line bg-surface p-5 shadow-sm sm:p-6">
          <div className="flex min-w-0 items-center gap-2">
            <ClipboardList className="h-5 w-5 shrink-0 text-brand-strong" />

            <h3 className="text-base font-bold text-ink">
              Quick Request
            </h3>          </div>

          <p className="mt-1 text-sm text-ink-3">
            Need just one thing? Submit a single-item request right here.
          </p>

          {inStock.length === 0 ? (
            <div className="mt-5">
              <EmptyState
                icon={Box}
                title="Nothing in stock"
                description="All items are currently out of stock. Please check back later."
              />
            </div>
          ) : (
            <form
              className="mt-5 w-full min-w-0 space-y-4"
              onSubmit={handleQuickRequest}
              noValidate
            >
              <div className="min-w-0">
                <Input
                  as="select"
                  label="Item"
                  value={quick.itemId}
                  error={errors.itemId}
                  onChange={(e) =>
                    setQuick((q) => ({
                      ...q,
                      itemId: e.target.value,
                    }))
                  }
                >
                  <option value="">Select an item…</option>

                  {inStock.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} — {item.quantity} {item.unit}(s)
                    </option>
                  ))}
                </Input>
              </div>

              {quickItem && (
                <div className="flex min-w-0 items-center gap-3 rounded-xl border border-line bg-surface-2 p-3">
                  <ItemThumb
                    image={quickItem.image}
                    name={quickItem.name}
                    size="sm"
                  />

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">
                      {quickItem.name}
                    </p>

                    <p className="break-words text-xs text-ink-3">
                      {quickItem.quantity} {quickItem.unit}(s) available · min{' '}
                      {quickItem.minStock}
                    </p>
                  </div>
                </div>
              )}

              <div className="min-w-0">
                <Input
                  type="number"
                  min="1"
                  label="Quantity"
                  value={quick.quantity}
                  error={errors.quantity}
                  onChange={(e) =>
                    setQuick((q) => ({
                      ...q,
                      quantity: e.target.value,
                    }))
                  }
                />
              </div>

              <div className="min-w-0">
                <Input
                  as="textarea"
                  rows={2}
                  label="Purpose / Reason"
                  placeholder="e.g. For 8-Newton quiz booklets"
                  value={quick.purpose}
                  error={errors.purpose}
                  onChange={(e) =>
                    setQuick((q) => ({
                      ...q,
                      purpose: e.target.value,
                    }))
                  }
                />
              </div>

              <div className="min-w-0">
                <Input
                  type="date"
                  min={today}
                  label="Date Needed"
                  value={quick.dateNeeded}
                  error={errors.dateNeeded}
                  onChange={(e) =>
                    setQuick((q) => ({
                      ...q,
                      dateNeeded: e.target.value,
                    }))
                  }
                />
              </div>

              <Button
                type="submit"
                fullWidth
                loading={submitting}
              >
                Submit Request
              </Button>
            </form>
          )}
        </section>

        {/* Recent Requests */}
        <section className="min-w-0 rounded-2xl border border-line bg-surface p-5 shadow-sm sm:p-6 xl:col-span-2">
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 sm:gap-3">
            <h3 className="text-base font-bold text-ink">
              Recent Requests
            </h3>

            <Link
              to="/teacher/requests"
              className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-brand-strong transition hover:text-brand-strong-hover"
            >
              View all
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {recent.length === 0 ? (
            <div className="mt-5">
              <EmptyState
                icon={ClipboardList}
                title="No requests yet"
                description="Your submitted supply requests will appear here."
                action={
                  <Button
                    variant="primary"
                    size="sm"
                    to="/teacher/items"
                  >
                    Browse supplies
                  </Button>
                }
              />
            </div>
          ) : (
            <div className="mt-5 w-full min-w-0 max-w-full overflow-x-auto rounded-lg">
              <Table>
                <THead>
                  <TR>
                    <TH>Request ID</TH>
                    <TH>Items</TH>
                    <TH>Date Requested</TH>
                    <TH>Status</TH>
                  </TR>
                </THead>

                <TBody>
                  {recent.map((request) => (
                    <TR key={request.id}>
                      <TD className="whitespace-nowrap font-semibold text-brand-strong">
                        {request.id}
                      </TD>

                      <TD>
                        <span className="break-words">
                          {itemsSummary(request)}
                        </span>
                      </TD>

                      <TD className="whitespace-nowrap">
                        {formatDate(request.createdAt)}
                      </TD>

                      <TD>
                        <Badge
                          variant={REQUEST_STATUS_VARIANT[request.status]}
                        >
                          {REQUEST_STATUS_LABEL[request.status]}
                        </Badge>
                      </TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
