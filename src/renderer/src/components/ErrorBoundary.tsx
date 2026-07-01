import { captureRendererException } from '@renderer/observability/sentry'
import { Component, ErrorInfo, ReactNode } from 'react'

type ErrorBoundaryProps = {
  children: ReactNode
}

type ErrorBoundaryState = {
  hasError: boolean
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return {
      hasError: true
    }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    captureRendererException(error, {
      componentStack: errorInfo.componentStack
    })
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-screen items-center justify-center bg-slate-900 px-6 text-center text-white">
          <div>
            <h1 className="text-xl font-bold">Something went wrong.</h1>
            <p className="mt-2 text-sm text-zinc-300">Restart NoteMark and try again.</p>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
