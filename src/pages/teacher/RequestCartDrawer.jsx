import { useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../components/Toast'
import Button from '../../components/Button'
import Input from '../../components/Input'
import EmptyState from '../../components/EmptyState'
import ItemThumb from '../../components/ItemThumb'
import { ClipboardList, Trash, X } from '../../components/icons'
import * as requestService from '../../services/requestService'
import { todayISO } from '../../utils/format'

export default function RequestCartDrawer({ open, onClose, cart, setCart, onSubmitted }) {
  const { user } = useAuth()
  const toast = useToast()
  const today = todayISO()
  const [submitting, setSubmitting] = useState(false)

  const totalUnits = cart.reduce((sum, line) => sum + Number(line.quantity || 0), 0)

  function updateQuantity(itemId, raw) {
    setCart((lines) =>
      lines.map((line) => {
        if (line.itemId !== itemId) return line
        if (raw === '') return { ...line, quantity: '' }
        const quantity = Number(raw)
        return { ...line, quantity: Math.min(Math.max(quantity, 1), line.available) }
      })
    )
  }

  function handleBlur(line) {
    if (line.quantity === '' || Number(line.quantity) < 1) {
      setCart((lines) =>
        lines.map((l) => (l.itemId === line.itemId ? { ...l, quantity: 1 } : l))
      )
    }
  }

  function removeLine(itemId) {
    setCart((lines) => lines.filter((line) => line.itemId !== itemId))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (cart.length === 0) return

    const form = event.currentTarget
    const purpose = String(form.purpose.value ?? '').trim()
    const dateNeeded = String(form.dateNeeded.value ?? '')

    if (!purpose) {
      toast({
        type: 'warning',
        title: 'Purpose required',
        message: 'Please state the purpose of this request.',
      })
      return
    }
    if (!dateNeeded || dateNeeded < today) {
      toast({
        type: 'warning',
        title: 'Invalid date',
        message: 'Choose a date needed that is today or later.',
      })
      return
    }

    setSubmitting(true)
    try {
      const request = await requestService.createRequest({
        teacher: user,
        items: cart.map((line) => ({ itemId: line.itemId, quantity: Number(line.quantity || 1) })),
        purpose,
        dateNeeded,
      })
      toast({
        type: 'success',
        title: 'Request submitted',
        message: `${request.id} was sent to the administrator for approval.`,
      })
      setCart([])
      form.reset()
      onClose()
      onSubmitted()
    } catch (error) {
      toast({ type: 'error', title: 'Could not submit request', message: error.message })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className={`fixed inset-0 z-50 ${open ? '' : 'pointer-events-none'}`}
      aria-hidden={!open}
    >
      <div
        className={`absolute inset-0 bg-slate-950/60 backdrop-blur-sm transition-opacity duration-200 ${
          open ? 'opacity-100' : 'opacity-0'
        }`}
        onClick={onClose}
      />

      <aside
        className={`absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-surface shadow-xl transition-transform duration-200 ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
        role="dialog"
        aria-label="Request cart"
      >
        <header className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-soft text-brand-strong">
              <ClipboardList className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-ink">Request Cart</h2>
              <p className="text-xs text-ink-3">
                {cart.length} item type(s) · {totalUnits} unit(s)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-ink-4 transition hover:bg-surface-3 hover:text-ink-2"
            aria-label="Close cart"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        {cart.length === 0 ? (
          <div className="flex flex-1 items-center p-5">
            <EmptyState
              icon={ClipboardList}
              title="Your cart is empty"
              description="Add supplies from the Items page to build a request."
              action={
                <Button variant="primary" size="sm" onClick={onClose}>
                  Browse items
                </Button>
              }
            />
          </div>
        ) : (
          <form className="flex min-h-0 flex-1 flex-col" onSubmit={handleSubmit}>
            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-5 py-4">
              {cart.map((line) => (
                <div
                  key={line.itemId}
                  className="rounded-xl border border-line bg-surface p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-start gap-3">
                      <ItemThumb image={line.image} name={line.name} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-ink">
                          {line.name}
                        </p>
                        <p className="text-xs text-ink-3">
                          {line.available} {line.unit}(s) available
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeLine(line.itemId)}
                      className="rounded-lg p-1.5 text-ink-4 transition hover:bg-red-50 dark:hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-400"
                      aria-label={`Remove ${line.name} from cart`}
                    >
                      <Trash className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-3 flex items-center gap-3">
                    <label
                      htmlFor={`cart-qty-${line.itemId}`}
                      className="text-xs font-medium text-ink-2"
                    >
                      Qty
                    </label>
                    <input
                      id={`cart-qty-${line.itemId}`}
                      type="number"
                      min="1"
                      max={line.available}
                      value={line.quantity}
                      onChange={(e) => updateQuantity(line.itemId, e.target.value)}
                      onBlur={() => handleBlur(line)}
                      className="w-20 rounded-lg border border-line-strong bg-surface px-2.5 py-1.5 text-center text-sm text-ink shadow-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-brand-soft-line"
                    />
                    <span className="text-xs text-ink-4">
                      max {line.available} {line.unit}(s)
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <footer className="shrink-0 space-y-4 border-t border-line bg-surface-2 px-5 py-4">
              <Input
                as="textarea"
                name="purpose"
                rows={3}
                label="Purpose / Reason"
                placeholder="e.g. For the Grade 8 science fair projects"
                required
              />
              <Input
                type="date"
                name="dateNeeded"
                min={today}
                label="Date Needed"
                required
              />
              <Button type="submit" fullWidth loading={submitting} disabled={cart.length === 0}>
                Submit Request
              </Button>
            </footer>
          </form>
        )}
      </aside>
    </div>
  )
}
