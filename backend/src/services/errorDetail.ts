/**
 * One line per inner failure of an AggregateError. node-postgres raises one
 * when every address of a host refuses the connection, and its message is empty:
 * without the inner errors a log shows "AggregateError" and nothing to act on.
 * Only the code, address and port are kept, never a connection string.
 */
export function innerErrors(error: unknown): string[] {
  const inner = (error as { errors?: unknown } | null)?.errors
  if (!Array.isArray(inner)) return []
  return inner.slice(0, 5).map((item) => {
    const e = item as {
      code?: string
      address?: string
      port?: number
      message?: string
    }
    const where = [e.address, e.port]
      .filter((v) => v !== undefined)
      .map(String)
      .join(':')
    const what = e.code ?? e.message ?? 'unknown'
    return where ? `${what} ${where}` : what
  })
}
