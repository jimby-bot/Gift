import Button from '../components/Button'

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface-2 px-4">
      <div className="text-center">
        <p className="text-7xl font-extrabold text-brand-strong">404</p>
        <h1 className="mt-4 text-xl font-bold text-ink">Page not found</h1>
        <p className="mx-auto mt-2 max-w-sm text-sm text-ink-3">
          The page you are looking for does not exist or has been moved.
        </p>
        <div className="mt-6 flex justify-center">
          <Button to="/" size="lg">
            Back to Home
          </Button>
        </div>
      </div>
    </div>
  )
}
