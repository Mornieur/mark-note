import { is } from '@electron-toolkit/utils'
import * as Sentry from '@sentry/electron/main'

const sensitiveKeys = ['content', 'markdown', 'noteContent', 'filePath', 'path']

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

export const isSentryEnabled = () => Boolean(process.env.SENTRY_DSN && !is.dev)

export const initSentry = () => {
  if (!isSentryEnabled()) return

  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    sendDefaultPii: false,
    beforeSend: sanitizeEvent
  })
}

export const captureMainException = (error: unknown) => {
  if (!isSentryEnabled()) return

  Sentry.captureException(error)
}
