# Solano IMS — Web-Based Inventory Management System

Barcode-based item request and transaction tracking for **Solano High School**.
Built with React (Vite), React Router, Tailwind CSS, Recharts, react-barcode,
qrcode.react, and html5-qrcode. All data persists in the browser via
`localStorage` behind an async service layer, so the UI behaves exactly as it
will once a real REST API is swapped in.

## Getting Started

Requires Node.js 18+.

```bash
npm install --use-system-ca
npm run dev
```

Open the printed URL (usually http://localhost:5173).

Other commands:

```bash
npm run build     # production build into dist/
npm run preview   # serve the production build (port 4173)
```

> `--use-system-ca` fixes TLS certificate errors on some Windows setups. If
> install works without it, you can drop the flag.

## Demo Accounts

| Role    | Email                       | Password    | Portal          |
| ------- | --------------------------- | ----------- | --------------- |
| Admin   | admin@solanohs.edu          | Admin@123   | /admin/login    |
| Teacher | maria.santos@solanohs.edu   | Teacher@123 | /login          |
| Teacher | john.cruz@solanohs.edu      | Teacher@123 | /login          |

- Teachers sign up themselves at `/signup`; new accounts always get the
  `teacher` role.
- Admins can only use `/admin/login` and cannot sign up from the public page.
- Teachers are blocked from `/admin/*` routes and admins from `/teacher/*`.

## Routes

| Path                   | Page                                                   | Access       |
| ---------------------- | ------------------------------------------------------ | ------------ |
| `/`                    | Landing page                                           | Public       |
| `/login`               | Teacher login                                          | Public       |
| `/signup`              | Teacher signup                                         | Public       |
| `/admin/login`         | Admin login (distinct styling)                         | Public       |
| `/teacher/home`        | Teacher dashboard (stats, quick request)               | Teacher only |
| `/teacher/items`       | Browse items, search/filter, request cart              | Teacher only |
| `/teacher/requests`    | Request history, details, printable slip, cancel       | Teacher only |
| `/teacher/settings`    | Edit profile, change password                          | Teacher only |
| `/admin/dashboard`     | Summary cards, charts, low stock, activity feed        | Admin only   |
| `/admin/requests`      | Approve/reject workflow with stock checks              | Admin only   |
| `/admin/scan`          | Scan & Release: camera/USB/manual scanning, lookup     | Admin only   |
| `/admin/inventory`     | Item CRUD, stock adjustments, barcode/QR label printing| Admin only   |
| `/admin/history`       | Accepted requests, CSV export, print                   | Admin only   |
| `/admin/transactions`  | Full transaction log: filters + search + CSV + print   | Admin only   |
| `/admin/teachers`      | Teacher list with request counts and history           | Admin only   |
| `/admin/reports`       | 4 reports (Inventory, Requests, Transactions, Low Stock)| Admin only  |
| `/admin/settings`      | Edit admin profile, change password                    | Admin only   |
| `*`                    | 404                                                    | Public       |

## The Request Lifecycle

1. **Pending** — a teacher submits a request (`REQ-0001`, …). Stock is only
   reserved logically; nothing is deducted.
2. **Approved / Rejected** — an admin reviews the request against live stock.
   Approval is blocked when any line exceeds current stock. Rejection requires
   a reason. Neither action changes stock.
3. **Released** — at the stock room, the admin opens **Scan & Release**,
   selects the approved request, and scans each item's barcode (camera, USB
   scanner, or manual entry). Every line must be scanned the exact requested
   number of times. Confirming release deducts the quantities from inventory,
   stamps the release date and releasing admin, and logs one transaction per
   line. Cancelled and rejected requests never deduct stock, and the
   all-or-nothing validation guarantees stock never goes negative.
4. **Cancelled** — the requesting teacher may cancel while still Pending.

Every state change writes records to the transaction log with the item's
barcode, the actor, and a reference to the request.

## Barcode & QR Support

- **Item labels** (Admin → Inventory): every item gets a printable label with
  a Code128 barcode (react-barcode) and a QR code (qrcode.react) of the same
  EAN-13 value. Select rows with the checkboxes for a bulk "Print Labels"
  sheet, or open the per-item **Label** action to preview and print one.
- **Scan & Release** (Admin): verify approved requests by scanning. The camera
  mode uses html5-qrcode (requires localhost or HTTPS); a USB barcode scanner
  works by typing into the focused manual-entry field; typing a code and
  pressing Enter is the manual fallback. Wrong items, unknown codes, and
  over-scans are rejected with clear messages.
- **Scan lookup**: the same page has a lookup mode — scan any item to
  instantly see its details and current stock.
- **Teacher slip**: teachers can print a request slip with a QR code of the
  request ID from Request History → View → Print Slip.
- Seed barcodes are valid EAN-13 with the 480 Philippines GS1 prefix, so they
  scan correctly with real hardware and phone cameras.

## Reports

Admin → Reports has four tabs, each with CSV export and a print view:

- **Inventory** — current stock levels for every item with status badges.
- **Requests** — date-range filtered, with status breakdown, requests-per-
  teacher chart and table, and the full request list.
- **Releases & Transactions** — date-range filtered transaction log with a
  type breakdown.
- **Low Stock** — items at or below their minimum level, sorted by shortfall.

## Item Images

Every inventory item can carry a picture (`item.image`), shown in the teacher
catalog, request cart, request details and printable slip, and on the admin
dashboard, inventory table, item labels, scan checklist and history views.

- Rendered through `src/components/ItemThumb.jsx`, which accepts `xs | sm | md |
  lg | xl` and falls back to a neutral placeholder tile when the item has no
  image or the path fails to load — a missing picture never breaks a screen.
- The 20 seed items use flat SVG illustrations in `public/images/items/`
  (`itm-001.svg` … `itm-020.svg`), generated by `node scripts/gen-item-svgs.mjs`
  and referenced as `/images/items/itm-003.svg`. They are pure vectors, so the
  app stays offline and prints crisply.
- To use your own photos, drop files in `public/images/items/` (e.g.
  `chalk-white.png`) and put the path in the **Item Image (optional)** field of
  the Inventory Add/Edit form — the form shows a live preview of the path you
  type. A full URL works too.
- Request lines copy the item's image when the request is created, so an older
  slip still shows the picture even after the item is edited or deleted.

## Project Structure

```
public/
└── images/items/   # SVG illustrations for the 20 seed items
scripts/
└── gen-item-svgs.mjs  # Regenerates public/images/items/*.svg
src/
├── components/     # Shared UI: Button, Input, Modal, Table, Badge,
│                   # Toast, Sidebar, Navbar, DashboardLayout,
│                   # EmptyState, Skeleton, ItemThumb, PrintGate,
│                   # ErrorBoundary, icons
├── pages/          # Landing, Login, Signup, AdminLogin, ComingSoon,
│   │               # NotFound, AccountSettings (shared by both roles)
│   ├── teacher/    # TeacherLayout, TeacherHome, TeacherItems,
│   │               # RequestCartDrawer, TeacherRequests (with slip)
│   └── admin/      # AdminLayout, AdminDashboard, AdminRequests,
│                   # AdminScanRelease, AdminInventory (labels),
│                   # AdminHistory, AdminTransactions, AdminTeachers,
│                   # AdminReports
├── context/        # AuthContext (login, signup, logout, updateUser)
├── services/       # Data layer (localStorage-backed async functions):
│                   # authService, itemService, requestService,
│                   # transactionService, storage helpers
├── utils/          # format.js, csv.js (downloadCSV), transactions.js
├── data/seed.js    # Sample users, 20 supply items (barcode + image),
│                   # requests, transactions
└── routes/         # ProtectedRoute with role-based access
```

## Data Flow

Pages never touch `localStorage` directly — they call `async` functions in
`src/services/*`, which simulate network latency and then read/write the
storage collections:

```
UI (pages/components)
   │  await itemService.getItems()  etc.
   ▼
src/services/*  ── simulates latency, validates, seeds on first use
   ▼
localStorage (shs_ims_users / _items / _requests / _transactions / _session)
```

- `requestService.updateRequestStatus(id, action)` is the single gatekeeper
  for approve / reject / release / cancel, including stock validation,
  deduction at release, and transaction logging.
- `transactionService.logTransaction()` is used internally by the other
  services; every record carries id, type, item name + barcode, quantity,
  actor, reference, remarks, and timestamp.
- `SCHEMA_VERSION` in `src/services/storage.js`: bumping it wipes all demo
  data (and the session) and re-seeds on next use. Currently `5`.

## Swapping localStorage for a Real Backend

The service layer is the only place that touches storage, so a REST API
replaces it without touching any page or component:

1. **Keep the function signatures.** Each of `authService`, `itemService`,
   `requestService`, and `transactionService` exports the same async
   functions the pages already call (`getItems`, `createRequest`,
   `updateRequestStatus`, `getTransactions`, …).
2. **Replace the bodies with `fetch` calls**, e.g.
   `itemService.getItems()` becomes `fetch('/api/items').then(r => r.json())`.
   Remove the `delay()` calls — real latency takes over.
3. **Move validation server-side.** Duplicate-email checks, stock
   sufficiency, and the release deduction must become API + database
   transactions (deducting stock in the same DB transaction that marks the
   request released).
4. **Replace auth.** Return a JWT/session from the API; store only the token
   (never the user record) and protect routes by verifying the token.
   Passwords must be hashed server-side — this demo stores them in plain
   text only because there is no server.
5. **Delete the seeding** (`seed.js`, `ensureSeeded`, `SCHEMA_VERSION`) once
   real data lives on the server.

## Resetting Demo Data

DevTools → Application → Local Storage → delete the `shs_ims_*` keys (or run
`localStorage.clear()` in the console), then reload.
