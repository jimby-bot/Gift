import { useEffect, useMemo, useState } from 'react'
import { useToast } from '../../components/Toast'
import Badge from '../../components/Badge'
import Button from '../../components/Button'
import Input from '../../components/Input'
import EmptyState from '../../components/EmptyState'
import ItemThumb from '../../components/ItemThumb'
import PageHeader from '../../components/PageHeader'
import Skeleton from '../../components/Skeleton'
import { CheckCircle, ClipboardList, Plus, Search } from '../../components/icons'
import * as itemService from '../../services/itemService'
import RequestCartDrawer from './RequestCartDrawer'
import { stockStatus } from './TeacherHome'

const SORTS = {
  'name-asc': (a, b) => a.name.localeCompare(b.name),
  'name-desc': (a, b) => b.name.localeCompare(a.name),
  'stock-asc': (a, b) => a.quantity - b.quantity,
  'stock-desc': (a, b) => b.quantity - a.quantity,
}

function ItemCard({ item, inCart, onAdd, justAdded }) {
  const status = stockStatus(item)
  const [quantity, setQuantity] = useState(1)
  const [error, setError] = useState('')
  const outOfStock = item.quantity <= 0

  function handleAdd() {
    const qty = Number(quantity)
    if (!Number.isInteger(qty) || qty < 1) {
      setError('Enter a whole number of 1 or more.')
      return
    }
    if (qty > item.quantity) {
      setError(`Only ${item.quantity} ${item.unit}(s) available.`)
      return
    }
    setError('')
    onAdd(item, qty)
  }

  return (
    <div className="flex flex-col rounded-2xl border border-line bg-surface p-4 shadow-sm">
      <div className="flex items-start gap-3">
        <ItemThumb image={item.image} name={item.name} size="md" />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-bold text-ink">{item.name}</h3>
          <p className="mt-0.5 font-mono text-xs text-ink-4">{item.barcode}</p>
        </div>
        <Badge variant={status.variant} className="shrink-0">
          {status.label}
        </Badge>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <Badge variant="gray">{item.category}</Badge>
      </div>

      {item.description && (
        <p className="mt-2 line-clamp-2 text-xs leading-5 text-ink-3">{item.description}</p>
      )}

      <p className="mt-3 text-lg font-bold text-ink">
        {item.quantity}{' '}
        <span className="text-xs font-medium text-ink-3">
          {item.unit}(s) available · min {item.minStock}
        </span>
      </p>

      <div className="mt-auto pt-4">
        {outOfStock ? (
          <Button variant="outline" fullWidth disabled>
            Out of Stock
          </Button>
        ) : (
          <div className="flex items-start gap-2">
            <input
              type="number"
              min="1"
              max={item.quantity}
              value={quantity}
              onChange={(e) => {
                setQuantity(e.target.value)
                setError('')
              }}
              aria-label={`Quantity for ${item.name}`}
              className="w-20 shrink-0 rounded-lg border border-line-strong bg-surface px-2.5 py-2.5 text-center text-sm text-ink shadow-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-brand-soft-line"
            />
            <Button
              variant={inCart ? 'secondary' : 'primary'}
              fullWidth
              icon={justAdded || inCart ? CheckCircle : Plus}
              onClick={handleAdd}
            >
              {justAdded ? 'Added' : inCart ? 'In Cart' : 'Add to Request'}
            </Button>
          </div>
        )}
        {error && <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">{error}</p>}
      </div>
    </div>
  )
}

export default function TeacherItems() {
  const toast = useToast()
  const [items, setItems] = useState(null)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [sort, setSort] = useState('name-asc')
  const [cart, setCart] = useState([])
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [justAddedId, setJustAddedId] = useState(null)

  async function load() {
    const fresh = await itemService.getItems()
    setItems(fresh)
    // Keep the cart honest: clamp/remove lines if live stock changed.
    setCart((lines) =>
      lines
        .map((line) => {
          const item = fresh.find((i) => i.id === line.itemId)
          if (!item || item.quantity <= 0) return null
          return { ...line, available: item.quantity, quantity: Math.min(Number(line.quantity || 1), item.quantity) }
        })
        .filter(Boolean)
    )
  }

  useEffect(() => {
    let active = true
    itemService
      .getItems()
      .then((fresh) => {
        if (!active) return
        setItems(fresh)
      })
      .catch(() => {
        if (active) setItems([])
      })
    return () => {
      active = false
    }
  }, [])

  const categories = useMemo(
    () => [...new Set((items ?? []).map((i) => i.category))].sort(),
    [items]
  )

  const filtered = useMemo(() => {
    if (!items) return []
    const query = search.trim().toLowerCase()
    return items
      .filter((item) => {
        if (category !== 'all' && item.category !== category) return false
        if (!query) return true
        return (
          item.name.toLowerCase().includes(query) ||
          item.barcode.toLowerCase().includes(query) ||
          item.category.toLowerCase().includes(query)
        )
      })
      .sort(SORTS[sort])
  }, [items, search, category, sort])

  function handleAdd(item, qty) {
    setCart((lines) => {
      const existing = lines.find((line) => line.itemId === item.id)
      if (existing) {
        return lines.map((line) =>
          line.itemId === item.id
            ? { ...line, quantity: Math.min(line.quantity + qty, line.available) }
            : line
        )
      }
      return [
        ...lines,
        {
          itemId: item.id,
          name: item.name,
          unit: item.unit,
          image: item.image,
          available: item.quantity,
          quantity: Math.min(qty, item.quantity),
        },
      ]
    })
    setJustAddedId(item.id)
    setTimeout(() => setJustAddedId((id) => (id === item.id ? null : id)), 1200)
  }

  function refreshAfterSubmit() {
    load().catch(() => {})
    toast({
      type: 'info',
      title: 'Track your request',
      message: 'Follow it under Request History.',
    })
  }

  if (items === null) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-16 rounded-2xl" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-64 rounded-2xl" />
          ))}
        </div>
      </div>
    )
  }

  const cartTotal = cart.reduce((sum, line) => sum + Number(line.quantity || 0), 0)

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Teacher portal"
        title="Supply Items"
        description="Browse the stock room catalog and add supplies to one request."
      />

      {cart.length > 0 && !drawerOpen && (
        <div className="fixed right-4 top-20 z-40 sm:right-6 sm:top-24">
          <Button
            variant="primary"
            size="lg"
            icon={ClipboardList}
            onClick={() => setDrawerOpen(true)}
            className="shadow-lg shadow-primary-900/25"
            aria-label={`Review request: ${cart.length} item type(s), ${cartTotal} unit(s)`}
          >
            <span className="hidden sm:inline">Review Request</span>
            <span className="sm:hidden">Review</span>
            <span className="rounded-full bg-accent-500 px-2 py-0.5 text-xs font-bold text-white">
              {cart.length} · {cartTotal}
            </span>
          </Button>
        </div>
      )}

      <div className="rounded-2xl border border-line bg-surface p-5 shadow-sm sm:p-6">
        <div className="grid gap-3 md:grid-cols-[1fr_auto_auto]">
          <Input
            type="search"
            placeholder="Search by name, barcode, or category…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Input
            as="select"
            aria-label="Filter by category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="md:w-48"
          >
            <option value="all">All categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Input>
          <Input
            as="select"
            aria-label="Sort items"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="md:w-44"
          >
            <option value="name-asc">Name (A–Z)</option>
            <option value="name-desc">Name (Z–A)</option>
            <option value="stock-asc">Stock (low → high)</option>
            <option value="stock-desc">Stock (high → low)</option>
          </Input>
        </div>
        <p className="mt-3 text-xs text-ink-3">
          Showing {filtered.length} of {items.length} items
          {cart.length > 0 && ` · ${cart.length} item type(s) in cart`}
        </p>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No items found"
          description="Try a different search term or clear the filters."
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSearch('')
                setCategory('all')
              }}
            >
              Clear filters
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((item) => (
            <ItemCard
              key={item.id}
              item={item}
              inCart={cart.some((line) => line.itemId === item.id)}
              justAdded={justAddedId === item.id}
              onAdd={handleAdd}
            />
          ))}
        </div>
      )}

      <RequestCartDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        cart={cart}
        setCart={setCart}
        onSubmitted={refreshAfterSubmit}
      />
    </div>
  )
}
