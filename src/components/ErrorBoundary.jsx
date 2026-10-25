import { Component } from 'react'

// Catches render-time errors anywhere below it and shows a recovery screen
// instead of a blank page.
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, errorInfo) {
    console.error('Unhandled UI error:', error, errorInfo)
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-surface-2 p-6">
          <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-8 text-center shadow-sm">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-100 text-2xl text-red-600 dark:text-red-400">
              !
            </div>
            <h1 className="text-xl font-semibold text-ink">
              Something went wrong
            </h1>
            <p className="mt-2 text-sm text-ink-3">
              An unexpected error occurred while rendering this page. Your saved
              data is safe.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 inline-flex items-center justify-center rounded-lg bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2"
            >
              Reload the page
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
