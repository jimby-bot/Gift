import { seedItems } from '../data/seed'
import Navbar, { BrandMark } from '../components/Navbar'
import Button from '../components/Button'
import Badge from '../components/Badge'
import Logoshs from '../Logoshs.png'
import bgImage from '../bgImage.png'
import {
  AlertTriangle,
  Box,
  CheckCircle,
  ClipboardList,
  Clock,
  GraduationCap,
  History,
  Mail,
  MapPin,
  ScanLine,
} from '../components/icons'

const FEATURES = [
  {
    icon: ClipboardList,
    title: 'Online Supply Requests',
    description:
      'Teachers can file requests for school supplies anytime, from any device — no more paper forms or hallway chases.',
  },
  {
    icon: Box,
    title: 'Real-Time Inventory',
    description:
      'Stock levels update the moment supplies are released, so administrators always know exactly what is on hand.',
  },
  {
    icon: ScanLine,
    title: 'Barcode / QR Scanning',
    description:
      'Every item carries a unique barcode. Scanning at the stock room counter makes release fast and error-free.',
  },
  {
    icon: History,
    title: 'Transaction Records',
    description:
      'Every request, approval, and release is logged automatically — a complete audit trail you can review anytime.',
  },
]

const STEPS = [
  {
    icon: ClipboardList,
    title: 'Request',
    description: 'A teacher submits a supply request online with the item and quantity needed.',
  },
  {
    icon: CheckCircle,
    title: 'Approve',
    description: 'The school administrator reviews the request against current stock and approves it.',
  },
  {
    icon: ScanLine,
    title: 'Scan & Release',
    description: 'The item barcode is scanned at the stock room, and supplies are handed to the teacher.',
  },
  {
    icon: History,
    title: 'Record',
    description: 'The system automatically records the transaction and updates the live inventory.',
  },
]

const HERO_ITEMS = [
  { name: 'Bond Paper (A4, 70gsm)', meta: 'Paper Products · ream', quantity: '42', variant: 'success', status: 'In stock' },
  { name: 'Ballpen (Black)', meta: 'Writing Instruments · piece', quantity: '240', variant: 'success', status: 'In stock' },
  { name: 'Whiteboard Marker (Black)', meta: 'Teaching Materials · piece', quantity: '48', variant: 'success', status: 'In stock' },
]

function HeroPreview() {
  return (
    <div className="relative hidden lg:block">
      {/* Main Stock Room Live View Card with half blur */}
      <div className="rounded-2xl border border-white/20 bg-primary-950/40 backdrop-blur-sm shadow-2xl shadow-primary-950/50 text-white">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <p className="text-sm font-semibold text-white">Stock Room Live View</p>
            <p className="text-xs text-slate-300">Real-time inventory snapshot</p>
          </div>
          <Badge variant="success" className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
            Live
          </Badge>
        </div>
        <div className="divide-y divide-white/10">
          {HERO_ITEMS.map((row) => (
            <div key={row.name} className="flex items-center gap-3 px-5 py-3.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-white">
                <Box className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-white">{row.name}</p>
                <p className="text-xs text-slate-300">{row.meta}</p>
              </div>
              <div className="ml-auto flex items-center gap-3">
                <Badge variant={row.variant} className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30">{row.status}</Badge>
                <span className="text-sm font-semibold text-white">{row.quantity}</span>
              </div>
            </div>
          ))}
        </div>
        <div className="border-t border-white/10 px-5 py-4 text-xs text-slate-300">
          Every release updates these numbers instantly.
        </div>
      </div>

      {/* Floating Badge 1 - Barcode Scanned */}
      <div className="absolute -right-5 -top-6 flex items-center gap-2.5 rounded-xl border border-white/20 bg-primary-900/80 backdrop-blur-sm px-4 py-3 shadow-lg text-white">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-400">
          <ScanLine className="h-4 w-4" />
        </span>
        <div>
          <p className="text-xs font-semibold text-white">Barcode scanned</p>
          <p className="text-[11px] text-slate-300">Item released to request</p>
        </div>
      </div>

      {/* Floating Badge 2 - Low Stock Alert */}
      <div className="absolute -bottom-6 -left-6 flex items-center gap-2.5 rounded-xl border border-white/20 bg-primary-900/80 backdrop-blur-sm px-4 py-3 shadow-lg text-white">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/20 text-amber-400">
          <AlertTriangle className="h-4 w-4" />
        </span>
        <div>
          <p className="text-xs font-semibold text-white">Low stock alert</p>
          <p className="text-[11px] text-slate-300">Chalk (White) below minimum</p>
        </div>
      </div>
    </div>
  )
}
export default function Landing() {
  return (
    <div className="bg-canvas">
      <Navbar />

      <main>
        {/* Hero Section with Background Image */}
        <section 
          id="home" 
          className="relative bg-cover bg-center text-white overflow-hidden py-16 lg:py-24"
          style={{ backgroundImage: `url(${bgImage})` }}
        >
          {/* Dark Overlay for Readability */}
          <div className="absolute inset-0 bg-primary-950/80"></div>

          <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-primary-100/10 blur-3xl" />
          <div className="pointer-events-none absolute -left-24 top-40 h-72 w-72 rounded-full bg-accent-400/10 blur-3xl" />

          <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:px-8">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold text-white backdrop-blur-sm">
                <span className="h-1.5 w-1.5 rounded-full bg-accent-400" />
                Solano High School · Inventory Management System
              </span>
              <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
                School supplies, managed from{' '}
                <span className="text-accent-400">request to release</span>.
              </h1>

              <p className="mt-5 max-w-xl text-base leading-7 text-slate-200 sm:text-lg">
                A web-based inventory management system with barcode-based item requesting and
                complete transaction tracking — built for the teachers and administrators of
                Solano High School.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Button to="/signup" variant="accent" size="lg">
                  Sign Up
                </Button>
                <Button to="/login" variant="outline-inverse" size="lg">
                  Log In
                </Button>
              </div>

              <dl className="mt-10 grid max-w-md grid-cols-3 gap-4 border-t border-white/10 pt-6">
                <div>
                  <dt className="sr-only">Items tracked</dt>
                  <dd className="text-2xl font-bold text-white">{seedItems.length}+</dd>
                  <dd className="text-xs text-slate-300">Items tracked</dd>
                </div>
                <div>
                  <dt className="sr-only">Request workflow</dt>
                  <dd className="text-2xl font-bold text-white">4-step</dd>
                  <dd className="text-xs text-slate-300">Request workflow</dd>
                </div>
                <div>
                  <dt className="sr-only">Actions logged</dt>
                  <dd className="text-2xl font-bold text-white">100%</dd>
                  <dd className="text-xs text-slate-300">Actions logged</dd>
                </div>
              </dl>
            </div>

            <HeroPreview />
          </div>
        </section>

        {/* Features */}
        <section id="features" className="scroll-mt-20 bg-surface-2 py-16 sm:py-20 lg:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-widest text-accent-600 dark:text-accent-400">Features</p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-ink sm:text-4xl">
                Everything the stock room needs
              </h2>
              <p className="mt-4 text-base leading-7 text-ink-2">
                Purpose-built for the daily flow of a school supply room — from a teacher asking
                for chalk to the administrator balancing the end-of-year inventory report.
              </p>
            </div>

            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {FEATURES.map((feature) => (
                <div
                  key={feature.title}
                  className="rounded-2xl border border-line bg-surface p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-soft text-brand-strong">
                    <feature.icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 text-base font-semibold text-ink">{feature.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-ink-2">{feature.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="scroll-mt-20 bg-surface py-16 sm:py-20 lg:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-bold uppercase tracking-widest text-accent-600 dark:text-accent-400">How it works</p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-ink sm:text-4xl">
                From request to record in four steps
              </h2>
              <p className="mt-4 text-base leading-7 text-ink-2">
                A simple workflow that keeps everyone accountable — and keeps the shelves stocked.
              </p>
            </div>

            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((step, index) => (
                <div key={step.title} className="relative rounded-2xl border border-line bg-surface p-6 shadow-sm">
                  <step.icon className="absolute right-6 top-6 h-5 w-5 text-primary-200 dark:text-primary-500/40" />
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-800 text-sm font-bold text-white dark:bg-primary-600">
                    {index + 1}
                  </span>
                  <h3 className="mt-4 text-base font-semibold text-ink">{step.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-ink-2">{step.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* About */}
        <section id="about" className="scroll-mt-20 bg-surface-2 py-16 sm:py-20 lg:py-24">
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:px-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-accent-600 dark:text-accent-400">About the system</p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-ink sm:text-4xl">
                Built for Solano High School
              </h2>
              <p className="mt-4 text-base leading-7 text-ink-2">
                The school stock room has long relied on manual logbooks and handwritten request
                slips, making it hard to track supplies, spot shortages early, and account for
                every item released. Solano IMS replaces that paperwork with one reliable system.
              </p>
              <ul className="mt-6 space-y-3">
                {[
                  'Teachers file and track supply requests online — no more lost slips.',
                  'Administrators approve requests and scan items out with a barcode.',
                  'The school gets accurate, auditable records of every transaction.',
                ].map((point) => (
                  <li key={point} className="flex items-start gap-2.5 text-sm leading-6 text-ink-2">
                    <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                    {point}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-line bg-surface p-8 shadow-sm">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-soft text-brand-strong">
               <img src={Logoshs} className="h-10 w-10" alt="Solano High School Logo" />
              </span>
              <h3 className="mt-4 text-lg font-bold text-ink">Solano High School</h3>
              <p className="mt-1 text-sm text-ink-3">
                Department of Education · Division of Nueva Vizcaya
              </p>
              <dl className="mt-6 space-y-4">
                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-strong" />
                  <div>
                    <dt className="text-sm font-medium text-ink">Address</dt>
                    <dd className="text-sm text-ink-2">Solano, Nueva Vizcaya, Philippines</dd>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-brand-strong" />
                  <div>
                    <dt className="text-sm font-medium text-ink">Email</dt>
                    <dd className="text-sm text-ink-2">info@solanohs.edu</dd>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-brand-strong" />
                  <div>
                    <dt className="text-sm font-medium text-ink">Office hours</dt>
                    <dd className="text-sm text-ink-2">Monday to Friday, 8:00 AM – 4:00 PM</dd>
                  </div>
                </div>
              </dl>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="bg-primary-800">
          <div className="mx-auto flex max-w-7xl flex-col items-start gap-6 px-4 py-14 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
            <div>
              <h2 className="text-2xl font-bold text-white sm:text-3xl">
                Ready to modernize the school stock room?
              </h2>
              <p className="mt-2 max-w-xl text-sm leading-6 text-primary-100 sm:text-base">
                Create a teacher account today, or sign in to the administrator portal to manage
                inventory.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button to="/signup" variant="accent" size="lg">
                Sign Up
              </Button>
              <Button to="/login" variant="outline-inverse" size="lg">
                Log In
              </Button>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-primary-950">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-3 lg:px-8">
          <div>
            <BrandMark light />
            <p className="mt-4 max-w-sm text-sm leading-6 text-slate-400">
              Web-based inventory management with barcode-based item requests and complete
              transaction tracking for the Solano High School community.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white">Quick links</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><a href="#home" className="text-slate-400 transition hover:text-white">Home</a></li>
              <li><a href="#about" className="text-slate-400 transition hover:text-white">About</a></li>
              <li><a href="#features" className="text-slate-400 transition hover:text-white">Features</a></li>
              <li><a href="#how-it-works" className="text-slate-400 transition hover:text-white">How It Works</a></li>
              <li><Button to="/login" variant="outline-inverse" size="sm" className="mt-1">Log In</Button></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white">Contact</h3>
            <ul className="mt-4 space-y-3 text-sm text-slate-400">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
                Solano, Nueva Vizcaya, Philippines
              </li>
              <li className="flex items-start gap-2.5">
                <Mail className="mt-0.5 h-4 w-4 shrink-0" />
                info@solanohs.edu
              </li>
              <li className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0" />
                Monday to Friday, 8:00 AM – 4:00 PM
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/10 py-6">
          <p className="text-center text-sm text-slate-500">
            © 2026 Solano High School — Inventory Management System. A capstone project.
          </p>
        </div>
      </footer>
    </div>
  )
}
