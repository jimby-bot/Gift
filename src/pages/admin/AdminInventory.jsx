import { useEffect, useMemo, useState } from 'react'
import Barcode from 'react-barcode'
import { QRCodeSVG } from 'qrcode.react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../components/Toast'
import Badge from '../../components/Badge'
import Button from '../../components/Button'
import Input from '../../components/Input'
import EmptyState from '../../components/EmptyState'
import ItemThumb from '../../components/ItemThumb'
import Modal from '../../components/Modal'
import PageHeader from '../../components/PageHeader'
import PrintGate from '../../components/PrintGate'
import Skeleton from '../../components/Skeleton'
import { Table, TBody, TH, THead, TR, TD } from '../../components/Table'
import {
  Barcode as BarcodeIcon,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Printer,
  Search,
  Trash,
} from '../../components/icons'
import * as itemService from '../../services/itemService'
import { stockStatus } from '../teacher/TeacherHome'

const PAGE_SIZE = 8

const SORTS = {
  'name-asc': (a, b) => a.name.localeCompare(b.name),
  'name-desc': (a, b) => b.name.localeCompare(a.name),
  'stock-asc': (a, b) => a.quantity - b.quantity,
  'stock-desc': (a, b) => b.quantity - a.quantity,
}

const EMPTY_FORM = {
  name: '',
  category: '',
  unit: '',
  quantity: '',
  minStock: '',
  barcode: '',
  description: '',
  image: '',
}

function ItemForm({ form, setForm, errors, categories, isEdit }) {
  const set = (name) => (e) => setForm((f) => ({ ...f, [name]: e.target.value }))

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Input
        label="Item Name"
        value={form.name}
        onChange={set('name')}
        error={errors.name}
        className="sm:col-span-2"
      />
      <Input label="Category" value={form.category} onChange={set('category')} error={errors.category} list="inventory-categories" />
      <datalist id="inventory-categories">
        {categories.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
      <Input label="Unit" value={form.unit} onChange={set('unit')} error={errors.unit} hint="e.g. piece, box, ream" />
      <Input
        type="number"
        min="0"
        label={isEdit ? 'Quantity (sets the stock level)' : 'Quantity'}
        value={form.quantity}
        onChange={set('quantity')}
        error={errors.quantity}
      />
      <Input
        type="number"
        min="0"
        label="Minimum Stock Level"
        value={form.minStock}
        onChange={set('minStock')}
        error={errors.minStock}
      />
      <div className="sm:col-span-2">
        <label className="mb-1.5 block text-sm font-medium text-ink-2">Barcode</label>
        <div className="flex gap-2">
          <input
            value={form.barcode}
            onChange={set('barcode')}
            className="w-full rounded-lg border border-line-strong bg-surface px-3.5 py-2.5 font-mono text-sm text-ink shadow-sm placeholder:text-ink-4 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-brand-soft-line"
          />
          <Button
            type="button"
            variant="outline"
            onClick={() => setForm((f) => ({ ...f, barcode: itemService.generateBarcode() }))}
          >
            Generate
          </Button>
        </div>
        {errors.barcode && <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">{errors.barcode}</p>}
      </div>
      <Input
        as="textarea"
        rows={2}
        label="Description (optional)"
        value={form.description}
        onChange={set('description')}
        className="sm:col-span-2"
      />
      <div className="sm:col-span-2">
        <label className="mb-1.5 block text-sm font-medium text-ink-2">
          Item Image (optional)
        </label>
        <div className="flex items-center gap-3">
          <input
            value={form.image}
            onChange={set('image')}
            placeholder="/images/items/itm-001.svg or https://example.com/photo.png"
            className="w-full rounded-lg border border-line-strong bg-surface px-3.5 py-2.5 font-mono text-sm text-ink shadow-sm placeholder:text-ink-4 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-brand-soft-line"
          />
          <ItemThumb image={form.image.trim()} name={form.name} size="sm" />
        </div>
        <p className="mt-1.5 text-xs text-ink-3">
          A file under <code className="font-mono">public/images/items/</code> or any image URL.
          Items without a picture show a placeholder tile.
        </p>
      </div>
    </div>
  )
}

// A cut-out stock-room label: QR + Code128 barcode + item info. Inline styles
// so the print output does not depend on Tailwind utilities.
function ItemLabel({ item }) {
  return (
    <div
      style={{
        border: '1.5px dashed #94a3b8',
        borderRadius: 10,
        padding: '12px 14px',
        width: 270,
        breakInside: 'avoid',
        background: '#fff',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
        <div style={{ minWidth: 0 }}>
          <p
            style={{
              margin: 0,
              fontSize: 9,
              letterSpacing: 1,
              textTransform: 'uppercase',
              color: '#475569',
            }}
          >
            Solano High School · Stock Room
          </p>
          <p style={{ margin: '3px 0 8px', fontSize: 13, fontWeight: 700, color: '#0f172a' }}>
            {item.name}
          </p>
        </div>
        {item.image && (
          <img
            src={item.image}
            alt=""
            style={{
              marginLeft: 'auto',
              width: 44,
              height: 44,
              objectFit: 'contain',
              border: '1px solid #e2e8f0',
              borderRadius: 6,
              background: '#fff',
            }}
          />
        )}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <QRCodeSVG value={item.barcode} size={64} level="M" />
        <Barcode value={item.barcode} width={1.3} height={44} fontSize={12} margin={0} />
      </div>
      <p style={{ margin: '6px 0 0', fontSize: 10, color: '#475569' }}>
        {item.category} · per {item.unit}
      </p>
    </div>
  )
}

function LabelSheet({ items }) {
  return (
    <div>
      <h1 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 2px', color: '#0f172a' }}>
        Solano High School — Item Labels
      </h1>
      <p style={{ fontSize: 11, color: '#475569', margin: '0 0 14px' }}>
        {items.length} label(s) · printed {new Date().toLocaleString()}
      </p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
        {items.map((item) => (
          <ItemLabel key={item.id} item={item} />
        ))}
      </div>
    </div>
  )
}

export default function AdminInventory() {
  const { user } = useAuth()
  const toast = useToast()
  const [items, setItems] = useState(null)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [sort, setSort] = useState('name-asc')
  const [page, setPage] = useState(1)

  const [adding, setAdding] = useState(false)
  const [addForm, setAddForm] = useState(EMPTY_FORM)
  const [addErrors, setAddErrors] = useState({})
  const [addBusy, setAddBusy] = useState(false)

  const [editing, setEditing] = useState(null)
  const [editForm, setEditForm] = useState(EMPTY_FORM)
  const [editErrors, setEditErrors] = useState({})
  const [editBusy, setEditBusy] = useState(false)

  const [deleting, setDeleting] = useState(null)
  const [deleteBusy, setDeleteBusy] = useState(false)

  const [adjusting, setAdjusting] = useState(null)
  const [adjustForm, setAdjustForm] = useState({ direction: 'in', amount: '', reason: '' })
  const [adjustErrors, setAdjustErrors] = useState({})
  const [adjustBusy, setAdjustBusy] = useState(false)

  const [selectedIds, setSelectedIds] = useState(() => new Set())
  const [labelItem, setLabelItem] = useState(null)
  const [printItems, setPrintItems] = useState(null)

  async function load() {
    setItems(await itemService.getItems())
  }

  useEffect(() => {
    let active = true
    itemService
      .getItems()
      .then((fresh) => {
        if (active) setItems(fresh)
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

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  function resetFilters() {
    setSearch('')
    setCategory('all')
    setPage(1)
  }

  function toggleSelected(id) {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const allPageSelected =
    pageItems.length > 0 && pageItems.every((item) => selectedIds.has(item.id))

  function toggleAllOnPage() {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (allPageSelected) {
        pageItems.forEach((item) => next.delete(item.id))
      } else {
        pageItems.forEach((item) => next.add(item.id))
      }
      return next
    })
  }

  function printSelectedLabels() {
    const chosen = items.filter((item) => selectedIds.has(item.id))
    if (chosen.length === 0) return
    setSelectedIds(new Set())
    setPrintItems(chosen)
  }

  function printSingleLabel(item) {
    setLabelItem(null)
    setPrintItems([item])
  }

  function validateForm(form) {
    const errors = {}
    if (!form.name.trim()) errors.name = 'Item name is required.'
    if (!form.category.trim()) errors.category = 'Category is required.'
    if (!form.unit.trim()) errors.unit = 'Unit is required.'
    if (form.quantity === '' || !Number.isInteger(Number(form.quantity)) || Number(form.quantity) < 0) {
      errors.quantity = 'Quantity must be a whole number of 0 or more.'
    }
    if (form.minStock === '' || !Number.isInteger(Number(form.minStock)) || Number(form.minStock) < 0) {
      errors.minStock = 'Minimum stock must be a whole number of 0 or more.'
    }
    if (!form.barcode.trim()) errors.barcode = 'Barcode is required (type one or click Generate).'
    return errors
  }

  async function handleAdd(e) {
    e.preventDefault()
    const errors = validateForm(addForm)
    setAddErrors(errors)
    if (Object.keys(errors).length > 0) return
    setAddBusy(true)
    try {
      await itemService.createItem({ ...addForm, actor: user })
      toast({ type: 'success', title: 'Item added', message: `${addForm.name} is now in the inventory.` })
      setAdding(false)
      setAddForm(EMPTY_FORM)
      await load()
    } catch (error) {
      const message = String(error.message).toLowerCase()
      if (message.includes('barcode')) setAddErrors({ barcode: error.message })
      else toast({ type: 'error', title: 'Could not add item', message: error.message })
    } finally {
      setAddBusy(false)
    }
  }

  function openEdit(item) {
    setEditing(item)
    setEditForm({
      name: item.name,
      category: item.category,
      unit: item.unit,
      quantity: String(item.quantity),
      minStock: String(item.minStock),
      barcode: item.barcode,
      description: item.description ?? '',
      image: item.image ?? '',
    })
    setEditErrors({})
  }

  async function handleEdit(e) {
    e.preventDefault()
    const errors = validateForm(editForm)
    setEditErrors(errors)
    if (Object.keys(errors).length > 0) return
    setEditBusy(true)
    try {
      await itemService.updateItem(editing.id, { ...editForm, actor: user })
      toast({ type: 'success', title: 'Item updated', message: `${editForm.name} was saved.` })
      setEditing(false)
      await load()
    } catch (error) {
      const message = String(error.message).toLowerCase()
      if (message.includes('barcode')) setEditErrors({ barcode: error.message })
      else if (message.includes('quantity')) setEditErrors({ quantity: error.message })
      else toast({ type: 'error', title: 'Could not update item', message: error.message })
    } finally {
      setEditBusy(false)
    }
  }

  async function handleDelete() {
    if (!deleting) return
    setDeleteBusy(true)
    try {
      await itemService.deleteItem(deleting.id, { actor: user })
      toast({ type: 'success', title: 'Item deleted', message: `${deleting.name} was removed.` })
      setDeleting(null)
      await load()
    } catch (error) {
      toast({ type: 'error', title: 'Could not delete item', message: error.message })
    } finally {
      setDeleteBusy(false)
    }
  }

  function openAdjust(item) {
    setAdjusting(item)
    setAdjustForm({ direction: 'in', amount: '', reason: '' })
    setAdjustErrors({})
  }

  async function handleAdjust(e) {
    e.preventDefault()
    const errors = {}
    const amount = Number(adjustForm.amount)
    if (!Number.isInteger(amount) || amount <= 0) {
      errors.amount = 'Enter a whole number of 1 or more.'
    }
    if (adjustForm.direction === 'out' && adjusting && amount > adjusting.quantity) {
      errors.amount = `Only ${adjusting.quantity} ${adjusting.unit}(s) in stock.`
    }
    if (!adjustForm.reason.trim()) {
      errors.reason = 'A reason is required for every stock movement.'
    }
    setAdjustErrors(errors)
    if (Object.keys(errors).length > 0) return
    setAdjustBusy(true)
    try {
      const updated = await itemService.adjustStock(adjusting.id, {
        change: adjustForm.direction === 'in' ? amount : -amount,
        actor: user,
        remarks: adjustForm.reason.trim(),
      })
      toast({
        type: 'success',
        title: 'Stock adjusted',
        message: `${updated.name} now has ${updated.quantity} ${updated.unit}(s).`,
      })
      setAdjusting(null)
      await load()
    } catch (error) {
      toast({ type: 'error', title: 'Could not adjust stock', message: error.message })
    } finally {
      setAdjustBusy(false)
    }
  }

  if (items === null) {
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
        title="Inventory"
        description="Manage stock levels, item details, barcodes, and printable labels."
        actions={
          <Button variant="primary" icon={Plus} onClick={() => setAdding(true)}>
            Add Item
          </Button>
        }
      />

      <div className="rounded-2xl border border-line bg-surface p-5 shadow-sm sm:p-6">
        <div className="grid gap-3 md:grid-cols-[1fr_auto_auto]">
          <Input
            type="search"
            placeholder="Search by name, barcode, or category…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
          />
          <Input
            as="select"
            aria-label="Filter by category"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value)
              setPage(1)
            }}
            className="md:w-44"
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
          {(search || category !== 'all') && (
            <button
              type="button"
              className="ml-2 font-semibold text-brand-strong hover:text-brand-strong-hover"
              onClick={resetFilters}
            >
              Clear filters
            </button>
          )}
        </p>
      </div>

      {selectedIds.size > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-soft-line bg-brand-soft px-4 py-3">
          <p className="text-sm font-medium text-brand-strong">
            {selectedIds.size} item(s) selected
          </p>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={() => setSelectedIds(new Set())}>
              Clear selection
            </Button>
            <Button variant="primary" size="sm" icon={Printer} onClick={printSelectedLabels}>
              Print Labels ({selectedIds.size})
            </Button>
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No items found"
          description="Try a different search term or add a new item."
          action={
            <Button variant="primary" size="sm" icon={Plus} onClick={() => setAdding(true)}>
              Add Item
            </Button>
          }
        />
      ) : (
        <>
          <Table>
            <THead>
              <TR>
                <TH className="w-10">
                  <input
                    type="checkbox"
                    aria-label="Select all items on this page"
                    checked={allPageSelected}
                    onChange={toggleAllOnPage}
                    className="h-4 w-4 rounded border-line-strong text-brand-strong focus:ring-primary-500/60"
                  />
                </TH>
                <TH>Item</TH>
                <TH>Category</TH>
                <TH>Barcode</TH>
                <TH>Quantity</TH>
                <TH>Min. Stock</TH>
                <TH>Status</TH>
                <TH className="text-right">Actions</TH>
              </TR>
            </THead>
            <TBody>
              {pageItems.map((item) => {
                const status = stockStatus(item)
                return (
                  <TR key={item.id}>
                    <TD>
                      <input
                        type="checkbox"
                        aria-label={`Select ${item.name}`}
                        checked={selectedIds.has(item.id)}
                        onChange={() => toggleSelected(item.id)}
                        className="h-4 w-4 rounded border-line-strong text-brand-strong focus:ring-primary-500/60"
                      />
                    </TD>
                    <TD>
                      <div className="flex items-center gap-3">
                        <ItemThumb image={item.image} name={item.name} size="xs" />
                        <div className="min-w-0">
                          <p className="font-semibold text-ink">{item.name}</p>
                          <p className="text-xs text-ink-3">{item.unit}</p>
                        </div>
                      </div>
                    </TD>
                    <TD>
                      <Badge variant="gray">{item.category}</Badge>
                    </TD>
                    <TD className="font-mono text-xs text-ink-3">{item.barcode}</TD>
                    <TD className="font-semibold">{item.quantity}</TD>
                    <TD>{item.minStock}</TD>
                    <TD>
                      <Badge variant={status.variant}>{status.label}</Badge>
                    </TD>
                    <TD>
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => openAdjust(item)}>
                          Stock
                        </Button>
                        <Button variant="ghost" size="sm" icon={BarcodeIcon} onClick={() => setLabelItem(item)}>
                          Label
                        </Button>
                        <Button variant="ghost" size="sm" icon={Pencil} onClick={() => openEdit(item)}>
                          Edit
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setDeleting(item)}>
                          <Trash className="h-4 w-4 text-red-500 dark:text-red-400" />
                        </Button>
                      </div>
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

      {/* Add item */}
      <Modal
        open={adding}
        onClose={() => setAdding(false)}
        title="Add Inventory Item"
        size="lg"
      >
        <form onSubmit={handleAdd} noValidate>
          <ItemForm
            form={addForm}
            setForm={setAddForm}
            errors={addErrors}
            categories={categories}
            isEdit={false}
          />
          <div className="mt-6 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setAdding(false)}>
              Cancel
            </Button>
            <Button type="submit" icon={Plus} loading={addBusy}>
              Add Item
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit item */}
      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing ? `Edit ${editing.name}` : ''}
        size="lg"
      >
        <form onSubmit={handleEdit} noValidate>
          <ItemForm
            form={editForm}
            setForm={setEditForm}
            errors={editErrors}
            categories={categories}
            isEdit
          />
          <div className="mt-6 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button type="submit" icon={Pencil} loading={editBusy}>
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete confirm */}
      <Modal
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title={deleting ? `Delete ${deleting.name}?` : ''}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleting(null)}>
              Cancel
            </Button>
            <Button variant="danger" loading={deleteBusy} onClick={handleDelete}>
              Delete Item
            </Button>
          </>
        }
      >
        <p className="text-sm text-ink-2">
          This permanently removes the item from the inventory. Past requests keep their copied item
          names, but this item can no longer be requested.
        </p>
      </Modal>

      {/* Single item label preview */}
      <Modal
        open={Boolean(labelItem)}
        onClose={() => setLabelItem(null)}
        title={labelItem ? `Item Label — ${labelItem.name}` : ''}
        footer={
          <>
            <Button variant="outline" onClick={() => setLabelItem(null)}>
              Close
            </Button>
            <Button
              variant="primary"
              icon={Printer}
              onClick={() => printSingleLabel(labelItem)}
            >
              Print Label
            </Button>
          </>
        }
      >
        {labelItem && (
          <div className="overflow-x-auto rounded-xl bg-surface-2 p-4">
            <ItemLabel item={labelItem} />
          </div>
        )}
      </Modal>

      {/* Hidden print root for single and bulk label sheets */}
      <PrintGate active={Boolean(printItems)} onDone={() => setPrintItems(null)}>
        {printItems && <LabelSheet items={printItems} />}
      </PrintGate>

      {/* Quick stock adjustment */}
      <Modal
        open={Boolean(adjusting)}
        onClose={() => setAdjusting(null)}
        title={adjusting ? `Adjust Stock — ${adjusting.name}` : ''}
        size="sm"
      >
        {adjusting && (
          <form onSubmit={handleAdjust} noValidate className="space-y-4">
            <p className="text-sm text-ink-2">
              Current stock:{' '}
              <span className="font-semibold text-ink">
                {adjusting.quantity} {adjusting.unit}(s)
              </span>
            </p>
            <Input
              as="select"
              label="Movement"
              value={adjustForm.direction}
              onChange={(e) => setAdjustForm((f) => ({ ...f, direction: e.target.value }))}
            >
              <option value="in">Add Stock (+)</option>
              <option value="out">Deduct Stock (−)</option>
            </Input>
            <Input
              type="number"
              min="1"
              label="Amount"
              value={adjustForm.amount}
              error={adjustErrors.amount}
              onChange={(e) => setAdjustForm((f) => ({ ...f, amount: e.target.value }))}
            />
            <Input
              as="textarea"
              rows={2}
              label="Reason"
              placeholder="e.g. Delivery received, PO #2026-114"
              value={adjustForm.reason}
              error={adjustErrors.reason}
              onChange={(e) => setAdjustForm((f) => ({ ...f, reason: e.target.value }))}
              hint="Recorded in the transaction log."
            />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setAdjusting(null)}>
                Cancel
              </Button>
              <Button type="submit" loading={adjustBusy}>
                Apply Adjustment
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  )
}
