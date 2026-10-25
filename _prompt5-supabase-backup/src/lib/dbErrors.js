// Translates raw Supabase / PostgREST errors into messages the UI can show
// directly. Messages raised by the database's secure functions are already
// user-friendly English and are passed through untouched.
export function describeDbError(error, duplicateMessage = 'That record already exists.') {
  const message = String(error?.message ?? error ?? '')
  if (!message) return 'Something went wrong. Please try again.'

  if (/failed to fetch|networkerror|load failed|fetch failed/i.test(message)) {
    return 'Cannot reach the server. Check your internet connection and try again.'
  }
  if (error?.code === '23505' || /duplicate key value/i.test(message)) {
    return duplicateMessage
  }
  if (error?.code === '23503' || /violates foreign key constraint/i.test(message)) {
    return 'This record is referenced by other records and cannot be changed.'
  }
  return message
}
