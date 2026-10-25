import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import Badge from '../../components/Badge'
import Button from '../../components/Button'
import EmptyState from '../../components/EmptyState'
import ItemThumb from '../../components/ItemThumb'
import PageHeader from '../../components/PageHeader'
import Skeleton from '../../components/Skeleton'
import { chartAxis, chartTooltip } from '../../utils/chartTheme'
import { transactionMeta } from '../../utils/transactions'
import { formatDate, formatDateTime, greeting, todayISO } from '../../utils/format'
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  ClipboardList,
} from '../../components/icons'
import * as authService from '../../services/authService'
import * as itemService from '../../services/itemService'
import * as requestService from '../../services/requestService'
import * as transactionService from '../../services/transactionService'

function ChartCard({ title, subtitle, children }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-5 shadow-sm sm:p-6">
      <h3 className="text-base font-bold text-ink">{title}</h3>
      <p className="mt-0.5 text-sm text-ink-3">{subtitle}</p>
      <div className="mt-4 h-64 w-full">{children}</div>
    </div>
  )
}


export default function AdminDashboard() {
  const [data, setData] = useState(null)

  useEffect(() => {
    let active = true
    Promise.all([
      itemService.getItems(),
      requestService.getRequests(),
      transactionService.getTransactions(),
      authService.getTeachers(),
    ])
      .then(([items, requests, transactions, teachers]) => {
        if (active) setData({ items, requests, transactions, teachers })
      })
      .catch(() => {
        if (active) setData({ items: [], requests: [], transactions: [], teachers: [] })
      })
    return () => {
      active = false
    }
  }, [])

  const monthly = useMemo(() => {
    if (!data) return []
    const buckets = new Map()
    const now = new Date()
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      buckets.set(key, {
        month: d.toLocaleDateString('en-PH', { month: 'short' }),
        requests: 0,
      })
    }
    data.requests.forEach((request) => {
      const key = request.createdAt.slice(0, 7)
      if (buckets.has(key)) buckets.get(key).requests += 1
    })
    return [...buckets.values()]
  }, [data])

  const topItems = useMemo(() => {
    if (!data) return []
    const totals = new Map()
    data.requests.forEach((request) => {
      request.items.forEach((line) => {
        totals.set(line.itemName, (totals.get(line.itemName) ?? 0) + line.quantity)
      })
    })
    return [...totals.entries()]
      .map(([name, quantity]) => ({ name, quantity }))
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5)
  }, [data])

  if (!data) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-2xl" />
          ))}
        </div>
        <div className="grid gap-6 xl:grid-cols-2">
          <Skeleton className="h-80 rounded-2xl" />
          <Skeleton className="h-80 rounded-2xl" />
        </div>
      </div>
    )
  }

  const { items, requests, transactions, teachers } = data
  const today = todayISO()
  const cards = [
    { label: 'Total Items', value: items.length, variant: 'primary' },
    {
      label: 'Total Stock',
      value: items.reduce((sum, i) => sum + i.quantity, 0),
      variant: 'info',
    },
    {
      label: 'Low Stock Items',
      value: items.filter((i) => i.quantity <= i.minStock).length,
      variant: 'warning',
    },
    {
      label: 'Pending Requests',
      value: requests.filter((r) => r.status === 'pending').length,
      variant: 'accent',
    },
    {
      label: 'Approved Today',
      value: requests.filter((r) => r.approvedAt?.slice(0, 10) === today).length,
      variant: 'success',
    },
    { label: 'Total Teachers', value: teachers.length, variant: 'gray' },
  ]
  const lowStock = items.filter((i) => i.quantity <= i.minStock)

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Administrator"
        title={`${greeting()}, Administrator`}
        description={new Date().toLocaleDateString('en-PH', {
          weekday: 'long',
          month: 'long',
          day: 'numeric',
          year: 'numeric',
        })}
      />

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6">
        {cards.map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-line bg-surface p-4 shadow-sm"
          >
            <p className="text-2xl font-bold text-ink">{card.value}</p>
            <div className="mt-2">
              <Badge variant={card.variant}>{card.label}</Badge>
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <ChartCard title="Requests per Month" subtitle="Last 6 months of supply requests">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthly} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-line)" vertical={false} />
              <XAxis dataKey="month" {...chartAxis} />
              <YAxis allowDecimals={false} {...chartAxis} />
              <Tooltip cursor={{ fill: 'var(--color-surface-2)' }} {...chartTooltip} />
              <Bar dataKey="requests" fill="var(--color-primary-600)" radius={[6, 6, 0, 0]} maxBarSize={44} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Most Requested Items" subtitle="Total units requested, top 5">
          {topItems.length === 0 ? (
            <EmptyState icon={ClipboardList} title="No requests yet" />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={topItems}
                layout="vertical"
                margin={{ top: 8, right: 16, left: 8, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-line)" horizontal={false} />
                <XAxis type="number" allowDecimals={false} {...chartAxis} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={150}
                  tick={{ fontSize: 11, fill: 'var(--color-ink-3)' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip cursor={{ fill: 'var(--color-surface-2)' }} {...chartTooltip} />
                <Bar dataKey="quantity" fill="var(--color-accent-500)" radius={[0, 6, 6, 0]} maxBarSize={22} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-3">
        <div className="rounded-2xl border border-line bg-surface p-5 shadow-sm sm:p-6">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            <h3 className="text-base font-bold text-ink">Low Stock Alerts</h3>
          </div>
          {lowStock.length === 0 ? (
            <p className="mt-4 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 p-3.5 text-sm text-emerald-700 dark:text-emerald-300">
              All items are above their minimum stock levels.
            </p>
          ) : (
            <ul className="mt-4 space-y-2.5">
              {lowStock.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-2 text-sm">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <ItemThumb image={item.image} name={item.name} size="xs" />
                    <span className="min-w-0 truncate font-medium text-ink-2">{item.name}</span>
                  </div>
                  <Badge variant={item.quantity <= 0 ? 'danger' : 'warning'}>
                    {item.quantity} {item.unit}(s)
                  </Badge>
                </li>
              ))}
            </ul>
          )}
          <Button variant="outline" size="sm" fullWidth to="/admin/inventory" className="mt-4">
            Manage inventory
          </Button>
        </div>

        <div className="rounded-2xl border border-line bg-surface p-5 shadow-sm sm:p-6 xl:col-span-2">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-brand-strong" />
              <h3 className="text-base font-bold text-ink">Recent Activity</h3>
            </div>
            <Link
              to="/admin/transactions"
              className="inline-flex items-center gap-1 text-sm font-semibold text-brand-strong transition hover:text-brand-strong-hover"
            >
              View all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {transactions.length === 0 ? (
            <div className="mt-4">
              <EmptyState icon={Activity} title="No activity yet" />
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-line-soft">
              {transactions.slice(0, 8).map((txn) => {
                const meta = transactionMeta(txn.type)
                return (
                  <li key={txn.id} className="flex items-center gap-3 py-2.5">
                    <Badge variant={meta.variant} size="sm">
                      {meta.label}
                    </Badge>
                    <p className="min-w-0 flex-1 truncate text-sm text-ink-2">
                      <span className="font-medium text-ink">{txn.itemName ?? '—'}</span>
                      {txn.quantity != null && ` ×${txn.quantity}`}
                      {txn.referenceId && ` · ${txn.referenceId}`}
                    </p>
                    <span className="hidden whitespace-nowrap text-xs text-ink-4 sm:block">
                      {formatDateTime(txn.timestamp)}
                    </span>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
