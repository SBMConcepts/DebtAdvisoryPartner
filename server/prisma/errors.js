import { isStructuredError } from '@prisma/orm-postgres/utils/structured-error';
export function isUniqueViolation(error) {
    if (!isStructuredError(error))
        return false;
    return error.code === 'orm.sql.unique_violation';
}
//# sourceMappingURL=errors.js.map