export class AssistantError extends Error {
  constructor(code, detail = '') {
    super(detail || code)
    this.code = code
  }
}

export function codeForStatus(status) {
  if (status === 429) return 'rate_limit'
  return status >= 400 && status < 500 && status !== 408 ? 'rejected' : 'unavailable'
}

export async function assertOk(response) {
  if (response.ok) return
  const detail = (await response.text()).slice(0, 500)
  throw new AssistantError(codeForStatus(response.status), `HTTP ${response.status}: ${detail}`)
}

// Всё неожиданное (сеть, битый JSON, отмена) для чата означает «недоступно».
export const asAssistantError = (error) =>
  error instanceof AssistantError ? error : new AssistantError('unavailable', error.message)
