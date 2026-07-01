import * as Sentry from '@sentry/electron/renderer'

const sensitiveKeys = ['content', 'markdown', 'noteContent', 'filePath', 'path']

type AutosaveBreadcrumb = {
  title: string
  contentLength: number
}

const sanitizeEvent = (event: Sentry.ErrorEvent): Sentry.ErrorEvent => {
  delete event.request
  delete event.user

  if (event.extra) {
    for (const key of sensitiveKeys) {
      delete event.extra[key]
    }
  }

  return event
}

export const isSentryEnabled = () =>
  Boolean(import.meta.env.VITE_SENTRY_DSN && !import.meta.env.DEV)

export const initSentry = () => {
  if (!isSentryEnabled()) return

  Sentry.init({
    dsn: import.meta.env.VITE_SENTRY_DSN,
    sendDefaultPii: false,
    beforeSend: sanitizeEvent
  })
}

export const captureRendererException = (error: unknown, extra?: Record<string, unknown>) => {
  if (!isSentryEnabled()) return

  Sentry.captureException(error, {
    extra
  })
}

export const addAutosaveBreadcrumb = (
  message: 'autosave scheduled' | 'autosave blur save' | 'autosave error',
  data: AutosaveBreadcrumb,
  level: Sentry.SeverityLevel = 'info'
) => {
  if (!isSentryEnabled()) return

  Sentry.addBreadcrumb({
    category: 'autosave',
    message,
    level,
    data
  })
}
