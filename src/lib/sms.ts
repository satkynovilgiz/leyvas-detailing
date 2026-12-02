import { BUSINESS } from '../config/business'

const isApple = () => /iPad|iPhone|iPod|Macintosh/.test(navigator.userAgent)

/** sms: link with a prefilled, encoded body (iOS uses "&", others "?"). */
export function smsHref(body: string) {
  const sep = isApple() ? '&' : '?'
  return `sms:${BUSINESS.phoneE164}${sep}body=${encodeURIComponent(body)}`
}
