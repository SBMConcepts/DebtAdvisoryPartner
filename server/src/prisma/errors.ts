export function isUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const record = error as { code?: unknown; cause?: unknown };
  return (
    record.code === '23505' ||
    record.code === 'P2002' ||
    (record.cause !== error && isUniqueViolation(record.cause))
  );
}
