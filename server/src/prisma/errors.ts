// server/src/prisma/errors.ts
import { isStructuredError } from '@prisma/orm-postgres/utils/structured-error';

export function isUniqueViolation(error: unknown): boolean {
  if (!isStructuredError(error)) return false;
  // Match on the structured error code for unique constraint violations
  return error.code === 'orm.sql.unique_violation';
}
