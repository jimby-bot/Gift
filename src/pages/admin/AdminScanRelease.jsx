import { useEffect, useMemo, useRef, useState } from 'react'
import { Html5Qrcode } from 'html5-qrcode'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../components/Toast'
import Badge from '../../components/Badge'
import Button from '../../components/Button'
import EmptyState from '../../components/EmptyState'
import Input from '../../components/Input'
import ItemThumb from '../../components/ItemThumb'
import Modal from '../../components/Modal'
import PageHeader from '../../components/PageHeader'
import Skeleton from '../../components/Skeleton'
import {
  AlertTriangle,
  Box,
  Check,
  CheckCircle,
  ClipboardList,
  ScanLine,
  XCircle,
} from '../../components/icons'
import { getItems } from '../../services/itemService'
import { getRequests, updateRequestStatus } from '../../services/requestService'
import { formatDate, formatDateTime } from '../../utils/format'
import { itemsSummary, stockStatus } from '../teacher/TeacherHome'

const RELEASE_REMARKS = 'Released and verified via barcode scanning.'

// Shared camera + manual-entry scanner. USB barcode scanners behave like
// keyboards, so scanning into the focused manual field works out of the box.
function ScannerPanel({
  cameraOn,
  cameraError,
  onStartCamera,
  onStopCamera,
  manual,
  onManualChange,
  onManualSubmit,
  manualRef,
  lastScan,
  hint,
}) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
          <ScanLine className="h-5 w-5 text-brand-strong" />
          Scanner
        </h2>
        {cameraOn ? (
          <Button variant="outline" size="sm" onClick={onStopCamera}>
            Stop camera
          </Button>
        ) : (
          <Button variant="secondary" size="sm" icon={ScanLine} onClick={onStartCamera}>
            Start camera
          </Button>
        )}
      </div>

      <div className="mt-4 overflow-hidden rounded-xl border border-line bg-slate-950">
        <div id="scan-reader" className={cameraOn ? '[&_video]:w-full' : 'hidden'} />
        {!cameraOn && (
          <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
            <ScanLine className="h-8 w-8 text-ink-3" />
            <p className="mt-3 text-sm font-medium text-slate-300">
              Camera is off
            </p>
            <p className="mt-1 text-xs text-ink-3">
              Start the camera to scan barcodes and QR codes, or type the code below.
            </p>
          </div>
        )}
      </div>

      {cameraError && (
        <p className="mt-3 flex items-start gap-2 rounded-lg bg-amber-50 dark:bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-800 dark:text-amber-200 ring-1 ring-amber-200 dark:ring-amber-500/30" role="alert">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          {cameraError}
        </p>
      )}

      <form className="mt-4" onSubmit={onManualSubmit}>
        <Input
          ref={manualRef}
          label="Manual entry / USB scanner"
          placeholder="Scan or type a barcode, then press Enter"
          value={manual}
          onChange={(e) => onManualChange(e.target.value)}
          autoFocus
          autoComplete="off"
          spellCheck="false"
        />
        <Button type="submit" variant="primary" size="sm" fullWidth className="mt-3">
          Check code
        </Button>
        <p className="mt-2 text-xs text-ink-3">{hint}</p>
      </form>

      <div aria-live="assertive">
        {lastScan && (
          <div
            key={lastScan.at}
            className={`mt-4 flex items-start gap-2 rounded-lg px-3 py-2.5 text-sm font-medium ring-1 ${
              lastScan.ok
                ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 ring-emerald-200 dark:ring-emerald-500/30'
                : 'bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-300 ring-red-200 dark:ring-red-500/30'
            }`}
          >
            {lastScan.ok ? (
              <CheckCircle className="mt-0.5 h-4 w-4 shrink-0" />
            ) : (
              <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
            )}
            <span>{lastScan.message}</span>
          </div>
        )}
      </div>
    </div>
  )
}

export default function AdminScanRelease() {
  const { user } = useAuth()
  const toast = useToast()

  const [mode, setMode] = useState('release')
  const [loading, setLoading] = useState(true)
  const [approved, setApproved] = useState([])
  const [items, setItems] = useState([])

  const [selected, setSelected] = useState(null)
  const [counts, setCounts] = useState({})
  const [lastScan, setLastScan] = useState(null)
  const [manual, setManual] = useState('')

  const [cameraOn, setCameraOn] = useState(false)
  const [cameraError, setCameraError] = useState(null)
  const scannerRef = useRef(null)
  const lastScanRef = useRef({ code: '', at: 0 })
  const manualInputRef = useRef(null)

  const [confirmOpen, setConfirmOpen] = useState(false)
  const [releasing, setReleasing] = useState(false)

  const [lookupItem, setLookupItem] = useState(null)

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const [requests, allItems] = await Promise.all([getRequests(), getItems()])
        if (!active) return
        setApproved(requests.filter((r) => r.status === 'approved'))
        setItems(allItems)
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [])

  async function stopCamera() {
    const scanner = scannerRef.current
    scannerRef.current = null
    if (scanner) {
      try {
        await scanner.stop()
        scanner.clear()
      } catch {
        // Reader was already stopped.
      }
    }
    setCameraOn(false)
  }

  useEffect(() => () => {
    const scanner = scannerRef.current
    if (scanner) {
      scanner.stop().catch(() => {})
    }
  }, [])

  function handleScan(rawCode, { fromCamera = false } = {}) {
    const code = String(rawCode ?? '').trim()
    if (!code) return

    // Camera callbacks fire repeatedly while a code stays in view; manual and
    // USB-scanner entries are deliberate, so they bypass the debounce.
    const now = Date.now()
    if (
      fromCamera &&
      lastScanRef.current.code === code &&
      now - lastScanRef.current.at < 1200
    ) {
      return
    }
    lastScanRef.current = { code, at: now }

    if (mode === 'lookup') {
      const item = items.find((i) => i.barcode === code)
      if (!item) {
        setLookupItem(null)
        setLastScan({
          ok: false,
          at: now,
          message: `Unknown barcode "${code}" — no inventory item matches this code.`,
        })
        return
      }
      setLookupItem(item)
      setLastScan({
        ok: true,
        at: now,
        message: `${item.name} — ${item.quantity} ${item.unit}(s) currently in stock.`,
      })
      return
    }

    if (!selected) return
    // Resolve through the inventory so requests created before barcodes were
    // stored on request lines still match.
    const item = items.find((i) => i.barcode === code)
    if (!item) {
      setLastScan({
        ok: false,
        at: now,
        message: `Unknown barcode "${code}" — no inventory item matches this code.`,
      })
      return
    }
    const line = selected.items.find((l) => l.itemId === item.id)
    if (!line) {
      setLastScan({
        ok: false,
        at: now,
        message: `Wrong item: ${item.name} is not part of ${selected.id}.`,
      })
      return
    }

    const scanned = counts[line.itemId] ?? 0
    if (scanned >= line.quantity) {
      setLastScan({
        ok: false,
        at: now,
        message: `Over-scan: all ${line.quantity} ${line.unit}(s) of ${line.itemName} were already scanned.`,
      })
      return
    }

    setCounts((c) => ({ ...c, [line.itemId]: scanned + 1 }))
    setLastScan({
      ok: true,
      at: now,
      message: `${line.itemName} — ${scanned + 1} of ${line.quantity} scanned.`,
    })
  }

  const handleScanRef = useRef(handleScan)
  useEffect(() => {
    handleScanRef.current = handleScan
  })

  async function startCamera() {
    setCameraError(null)
    try {
      const scanner = new Html5Qrcode('scan-reader')
      scannerRef.current = scanner
      await scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 240, height: 160 } },
        (decodedText) => handleScanRef.current(decodedText, { fromCamera: true }),
        () => {}
      )
      setCameraOn(true)
    } catch {
      scannerRef.current = null
      setCameraOn(false)
      setCameraError(
        'The camera could not be started. Allow camera access (the page must be served over localhost or HTTPS), or use the manual entry field.'
      )
    }
  }

  function switchMode(next) {
    if (next === mode) return
    stopCamera()
    setMode(next)
    setLastScan(null)
    setLookupItem(null)
  }

  function selectRequest(request) {
    stopCamera()
    setSelected(request)
    setCounts({})
    setLastScan(null)
  }

  function backToList() {
    stopCamera()
    setSelected(null)
    setCounts({})
    setLastScan(null)
  }

  function submitManual(event) {
    event.preventDefault()
    handleScanRef.current(manual)
    setManual('')
    manualInputRef.current?.focus()
  }

  const totalUnits = selected
    ? selected.items.reduce((sum, line) => sum + line.quantity, 0)
    : 0
  const scannedUnits = selected
    ? selected.items.reduce(
        (sum, line) => sum + Math.min(counts[line.itemId] ?? 0, line.quantity),
        0
      )
    : 0
  const allScanned = selected
    ? selected.items.every((line) => (counts[line.itemId] ?? 0) >= line.quantity)
    : false

  const stockByItemId = useMemo(() => {
    const map = new Map()
    items.forEach((item) => map.set(item.id, item))
    return map
  }, [items])

  const shortage = selected
    ? selected.items.filter((line) => {
        const item = stockByItemId.get(line.itemId)
        return !item || item.quantity < line.quantity
      })
    : []

  async function handleConfirmRelease() {
    setReleasing(true)
    try {
      await updateRequestStatus(selected.id, 'released', {
        actor: user,
        remarks: RELEASE_REMARKS,
      })
      toast({
        type: 'success',
        title: 'Request released',
        message: `${selected.id} was released and inventory was updated.`,
      })
      setConfirmOpen(false)
      backToList()
      await load()
    } catch (error) {
      toast({ type: 'error', title: 'Release failed', message: error.message })
      setConfirmOpen(false)
      backToList()
    } finally {
      setReleasing(false)
    }
  }

  async function load() {
    const [requests, allItems] = await Promise.all([getRequests(), getItems()])
    setApproved(requests.filter((r) => r.status === 'approved'))
    setItems(allItems)
  }

  const lookupStock = lookupItem ? stockStatus(lookupItem) : null

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Administrator"
        title="Scan & Release"
        description="Verify approved requests item by item at the stock room, or look up any item by its barcode."
        actions={
          <div
            className="inline-flex rounded-lg border border-line bg-surface p-1 shadow-sm"
            role="tablist"
            aria-label="Scanner mode"
          >
            {[
              ['release', 'Release mode'],
              ['lookup', 'Scan lookup'],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={mode === value}
                onClick={() => switchMode(value)}
                className={`rounded-md px-4 py-2 text-sm font-semibold transition ${
                  mode === value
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

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-32 rounded-2xl" />
          ))}
        </div>
      ) : mode === 'release' ? (
        selected ? (
          <div className="space-y-6">
            <button
              type="button"
              onClick={backToList}
              className="text-sm font-semibold text-brand-strong transition hover:text-brand-strong-hover"
            >
              &larr; All approved requests
            </button>

            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
              <div className="space-y-6">
                <div className="rounded-2xl border border-line bg-surface p-5 shadow-sm">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-ink-4">
                        Request
                      </p>
                      <p className="text-lg font-bold text-ink">{selected.id}</p>
                    </div>
                    <Badge variant="info">Approved</Badge>
                  </div>
                  <dl className="mt-4 space-y-2 text-sm">
                    <div className="flex justify-between gap-4">
                      <dt className="text-ink-3">Teacher</dt>
                      <dd className="text-right font-medium text-ink">
                        {selected.teacherName}
                        {selected.teacherDepartment ? ` · ${selected.teacherDepartment}` : ''}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-ink-3">Date needed</dt>
                      <dd className="text-right font-medium text-ink">
                        {formatDate(selected.dateNeeded)}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-ink-3">Approved</dt>
                      <dd className="text-right font-medium text-ink">
                        {formatDateTime(selected.approvedAt)}
                        {selected.approvedBy ? ` by ${selected.approvedBy}` : ''}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-ink-3">Purpose</dt>
                      <dd className="mt-0.5 font-medium text-ink">{selected.purpose}</dd>
                    </div>
                  </dl>
                </div>

                <ScannerPanel
                  cameraOn={cameraOn}
                  cameraError={cameraError}
                  onStartCamera={startCamera}
                  onStopCamera={stopCamera}
                  manual={manual}
                  onManualChange={setManual}
                  onManualSubmit={submitManual}
                  manualRef={manualInputRef}
                  lastScan={lastScan}
                  hint="USB barcode scanners act as keyboards — scan straight into the field. Each accepted scan adds one unit."
                />
              </div>

              <div className="space-y-6">
                <div className="rounded-2xl border border-line bg-surface p-5 shadow-sm">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
                      <ClipboardList className="h-5 w-5 text-brand-strong" />
                      Verification checklist
                    </h2>
                    <span className="text-xs font-semibold text-ink-3">
                      {scannedUnits} of {totalUnits} units
                    </span>
                  </div>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface-3">
                    <div
                      className={`h-full rounded-full transition-all ${
                        allScanned ? 'bg-emerald-50 dark:bg-emerald-500/100' : 'bg-primary-600'
                      }`}
                      style={{
                        width: `${totalUnits ? Math.round((scannedUnits / totalUnits) * 100) : 0}%`,
                      }}
                    />
                  </div>

                  <ul className="mt-4 divide-y divide-line-soft">
                    {selected.items.map((line) => {
                      const scanned = Math.min(counts[line.itemId] ?? 0, line.quantity)
                      const done = scanned >= line.quantity
                      const live = stockByItemId.get(line.itemId)
                      const short = !live || live.quantity < line.quantity
                      return (
                        <li key={line.itemId} className="flex items-start gap-3 py-3">
                          {done ? (
                            <CheckCircle className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500 dark:text-emerald-400" />
                          ) : (
                            <Box className="mt-0.5 h-5 w-5 shrink-0 text-slate-300" />
                          )}
                          <ItemThumb
                            image={line.image || live?.image}
                            name={line.itemName}
                            size="xs"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-ink">
                              {line.itemName}
                            </p>
                            <p className="mt-0.5 text-xs text-ink-3">
                              Requested {line.quantity} {line.unit}(s)
                              {short
                                ? ` · Insufficient stock (${live ? live.quantity : 0} left)`
                                : ''}
                            </p>
                          </div>
                          <Badge variant={done ? 'success' : scanned > 0 ? 'info' : 'gray'}>
                            {scanned} / {line.quantity}
                          </Badge>
                        </li>
                      )
                    })}
                  </ul>

                  {shortage.length > 0 && (
                    <p className="mt-4 flex items-start gap-2 rounded-lg bg-amber-50 dark:bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-800 dark:text-amber-200 ring-1 ring-amber-200 dark:ring-amber-500/30" role="alert">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                      Some lines have less stock than requested. Release will be
                      blocked until the inventory is replenished.
                    </p>
                  )}

                  <Button
                    variant="primary"
                    fullWidth
                    className="mt-5"
                    icon={Check}
                    disabled={!allScanned || shortage.length > 0}
                    onClick={() => setConfirmOpen(true)}
                  >
                    Confirm release
                  </Button>
                  {!allScanned && (
                    <p className="mt-2 text-center text-xs text-ink-3">
                      Scan every item on the checklist to enable release.
                    </p>
                  )}
                </div>
              </div>
            </div>

            <Modal
              open={confirmOpen}
              onClose={() => setConfirmOpen(false)}
              title={`Release ${selected.id}?`}
              description="This deducts the scanned quantities from inventory and marks the request as released."
              footer={
                <>
                  <Button variant="outline" onClick={() => setConfirmOpen(false)} disabled={releasing}>
                    Cancel
                  </Button>
                  <Button
                    variant="primary"
                    loading={releasing}
                    onClick={handleConfirmRelease}
                  >
                    Confirm release
                  </Button>
                </>
              }
            >
              <ul className="space-y-2 text-sm text-ink-2">
                {selected.items.map((line) => (
                  <li key={line.itemId} className="flex justify-between gap-4">
                    <span>{line.itemName}</span>
                    <span className="font-semibold">
                      −{line.quantity} {line.unit}(s)
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs text-ink-3">
                Released by {user?.fullName} on {formatDate(new Date())}. A
                release transaction is recorded for every line.
              </p>
            </Modal>
          </div>
        ) : approved.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No approved requests waiting"
            description="When you approve a request on the Item Requests page it appears here, ready to be scanned and released."
          />
        ) : (
          <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-sm">
            <div className="flex items-center justify-between gap-3 border-b border-line-soft px-5 py-4">
              <h2 className="text-sm font-semibold text-ink">
                Approved requests awaiting release
              </h2>
              <Badge variant="info">{approved.length}</Badge>
            </div>
            <ul className="divide-y divide-line-soft">
              {approved.map((request) => (
                <li
                  key={request.id}
                  className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"
                >
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                      {request.id}
                      <span className="font-normal text-ink-3">
                        · {request.teacherName}
                        {request.teacherDepartment ? ` (${request.teacherDepartment})` : ''}
                      </span>
                    </p>
                    <p className="mt-0.5 truncate text-xs text-ink-3">
                      {itemsSummary(request)} · approved{' '}
                      {formatDateTime(request.approvedAt)}
                      {request.approvedBy ? ` by ${request.approvedBy}` : ''}
                    </p>
                  </div>
                  <Button variant="secondary" size="sm" icon={ScanLine} onClick={() => selectRequest(request)}>
                    Scan items
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        )
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
          <ScannerPanel
            cameraOn={cameraOn}
            cameraError={cameraError}
            onStartCamera={startCamera}
            onStopCamera={stopCamera}
            manual={manual}
            onManualChange={setManual}
            onManualSubmit={submitManual}
            manualRef={manualInputRef}
            lastScan={lastScan}
            hint="Scan any item to see its details and current stock instantly."
          />

          <div className="rounded-2xl border border-line bg-surface p-5 shadow-sm">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
              <Box className="h-5 w-5 text-brand-strong" />
              Item details
            </h2>
            {lookupItem ? (
              <div className="mt-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <ItemThumb image={lookupItem.image} name={lookupItem.name} size="md" />
                    <h3 className="text-lg font-bold text-ink">{lookupItem.name}</h3>
                  </div>
                  <Badge variant={lookupStock.variant}>{lookupStock.label}</Badge>
                </div>
                <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-xs text-ink-3">Category</dt>
                    <dd className="font-medium text-ink">{lookupItem.category}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-ink-3">Current stock</dt>
                    <dd className="font-medium text-ink">
                      {lookupItem.quantity} {lookupItem.unit}(s)
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-ink-3">Minimum stock</dt>
                    <dd className="font-medium text-ink">
                      {lookupItem.minStock} {lookupItem.unit}(s)
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-ink-3">Last updated</dt>
                    <dd className="font-medium text-ink">
                      {formatDateTime(lookupItem.updatedAt)}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-xs text-ink-3">Barcode</dt>
                    <dd className="font-mono text-sm font-semibold tracking-wider text-ink">
                      {lookupItem.barcode}
                    </dd>
                  </div>
                  {lookupItem.description && (
                    <div className="sm:col-span-2">
                      <dt className="text-xs text-ink-3">Description</dt>
                      <dd className="text-ink-2">{lookupItem.description}</dd>
                    </div>
                  )}
                </dl>
              </div>
            ) : (
              <p className="mt-4 text-sm text-ink-3">
                Scan or type a barcode to look up an item. Unknown codes are
                reported below the scanner.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
