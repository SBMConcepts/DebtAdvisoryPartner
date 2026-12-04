#!/usr/bin/env -S node
import endContract from '../../snapshots/91e42b57572dfd0519871399e9b3e95b70a4b8505263cd18bae19dc6a1d889ea/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, checkExpression, col, fn, lit, primaryKey, } from '@prisma/orm-postgres/migration';
export default class M extends Migration {
    endContractJson = endContract;
    get operations() {
        return [
            this.createSchema({ schema: 'public' }),
            this.createTable({
                schema: 'public',
                table: 'agreement',
                columns: [
                    col('accountNumber', 'text', {
                        notNull: true,
                        codecRef: { codecId: 'pg/text@1' },
                    }),
                    col('arrearsAmount', 'numeric(12,2)', {
                        codecRef: {
                            codecId: 'pg/numeric@1',
                            typeParams: { precision: 12, scale: 2 },
                        },
                    }),
                    col('caseId', 'text', {
                        notNull: true,
                        codecRef: { codecId: 'pg/text@1' },
                    }),
                    col('createdAt', 'timestamptz', {
                        notNull: true,
                        default: fn('now()'),
                        codecRef: { codecId: 'pg/timestamptz-temporal@1' },
                    }),
                    col('creditorId', 'text', {
                        notNull: true,
                        codecRef: { codecId: 'pg/text@1' },
                    }),
                    col('currentBalance', 'numeric(12,2)', {
                        notNull: true,
                        codecRef: {
                            codecId: 'pg/numeric@1',
                            typeParams: { precision: 12, scale: 2 },
                        },
                    }),
                    col('id', 'text', {
                        notNull: true,
                        codecRef: { codecId: 'pg/text@1' },
                    }),
                    col('interestRate', 'numeric(5,2)', {
                        notNull: true,
                        codecRef: {
                            codecId: 'pg/numeric@1',
                            typeParams: { precision: 5, scale: 2 },
                        },
                    }),
                    col('monthlyInstallment', 'numeric(12,2)', {
                        notNull: true,
                        codecRef: {
                            codecId: 'pg/numeric@1',
                            typeParams: { precision: 12, scale: 2 },
                        },
                    }),
                    col('updatedAt', 'timestamptz', {
                        notNull: true,
                        codecRef: { codecId: 'pg/timestamptz-temporal@1' },
                    }),
                ],
                constraints: [primaryKey(['id'])],
            }),
            this.createTable({
                schema: 'public',
                table: 'auditLog',
                columns: [
                    col('action', 'text', {
                        notNull: true,
                        codecRef: { codecId: 'pg/text@1' },
                    }),
                    col('actorId', 'text', { codecRef: { codecId: 'pg/text@1' } }),
                    col('entity', 'text', {
                        notNull: true,
                        codecRef: { codecId: 'pg/text@1' },
                    }),
                    col('entityId', 'text', {
                        notNull: true,
                        codecRef: { codecId: 'pg/text@1' },
                    }),
                    col('id', 'text', {
                        notNull: true,
                        codecRef: { codecId: 'pg/text@1' },
                    }),
                    col('metadata', 'json', { codecRef: { codecId: 'pg/json@1' } }),
                    col('timestamp', 'timestamptz', {
                        notNull: true,
                        default: fn('now()'),
                        codecRef: { codecId: 'pg/timestamptz-temporal@1' },
                    }),
                ],
                constraints: [primaryKey(['id'])],
            }),
            this.createTable({
                schema: 'public',
                table: 'case',
                columns: [
                    col('consumerId', 'text', {
                        notNull: true,
                        codecRef: { codecId: 'pg/text@1' },
                    }),
                    col('counsellorId', 'text', { codecRef: { codecId: 'pg/text@1' } }),
                    col('createdAt', 'timestamptz', {
                        notNull: true,
                        default: fn('now()'),
                        codecRef: { codecId: 'pg/timestamptz-temporal@1' },
                    }),
                    col('id', 'text', {
                        notNull: true,
                        codecRef: { codecId: 'pg/text@1' },
                    }),
                    col('intakeData', 'json', { codecRef: { codecId: 'pg/json@1' } }),
                    col('status', 'text', {
                        notNull: true,
                        default: lit('DRAFT'),
                        codecRef: { codecId: 'pg/text@1' },
                    }),
                    col('updatedAt', 'timestamptz', {
                        notNull: true,
                        codecRef: { codecId: 'pg/timestamptz-temporal@1' },
                    }),
                ],
                constraints: [
                    primaryKey(['id']),
                    checkExpression('case_status_check_7ba79ded', "\"status\" IN ('DRAFT', 'INTAKE_COMPLETE', 'ASSIGNED', 'REVIEW_IN_PROGRESS', 'PROPOSALS_SENT', 'REJECTED_BY_CREDITOR', 'COURT_ORDER_ACTIVE', 'COMPLETED', 'CANCELLED')"),
                ],
            }),
            this.createTable({
                schema: 'public',
                table: 'creditor',
                columns: [
                    col('contactEmail', 'text', {
                        notNull: true,
                        codecRef: { codecId: 'pg/text@1' },
                    }),
                    col('createdAt', 'timestamptz', {
                        notNull: true,
                        default: fn('now()'),
                        codecRef: { codecId: 'pg/timestamptz-temporal@1' },
                    }),
                    col('department', 'text', { codecRef: { codecId: 'pg/text@1' } }),
                    col('id', 'text', {
                        notNull: true,
                        codecRef: { codecId: 'pg/text@1' },
                    }),
                    col('name', 'text', {
                        notNull: true,
                        codecRef: { codecId: 'pg/text@1' },
                    }),
                    col('ncrRegNo', 'text', { codecRef: { codecId: 'pg/text@1' } }),
                    col('updatedAt', 'timestamptz', {
                        notNull: true,
                        codecRef: { codecId: 'pg/timestamptz-temporal@1' },
                    }),
                ],
                constraints: [primaryKey(['id'])],
            }),
            this.createTable({
                schema: 'public',
                table: 'document',
                columns: [
                    col('caseId', 'text', { codecRef: { codecId: 'pg/text@1' } }),
                    col('checksum', 'text', {
                        notNull: true,
                        codecRef: { codecId: 'pg/text@1' },
                    }),
                    col('createdAt', 'timestamptz', {
                        notNull: true,
                        default: fn('now()'),
                        codecRef: { codecId: 'pg/timestamptz-temporal@1' },
                    }),
                    col('docType', 'text', {
                        notNull: true,
                        codecRef: { codecId: 'pg/text@1' },
                    }),
                    col('fileName', 'text', {
                        notNull: true,
                        codecRef: { codecId: 'pg/text@1' },
                    }),
                    col('id', 'text', {
                        notNull: true,
                        codecRef: { codecId: 'pg/text@1' },
                    }),
                    col('mimeType', 'text', {
                        notNull: true,
                        codecRef: { codecId: 'pg/text@1' },
                    }),
                    col('ownerId', 'text', {
                        notNull: true,
                        codecRef: { codecId: 'pg/text@1' },
                    }),
                    col('s3Key', 'text', {
                        notNull: true,
                        codecRef: { codecId: 'pg/text@1' },
                    }),
                ],
                constraints: [primaryKey(['id'])],
            }),
            this.createTable({
                schema: 'public',
                table: 'payment',
                columns: [
                    col('amount', 'numeric(10,2)', {
                        notNull: true,
                        codecRef: {
                            codecId: 'pg/numeric@1',
                            typeParams: { precision: 10, scale: 2 },
                        },
                    }),
                    col('caseId', 'text', { codecRef: { codecId: 'pg/text@1' } }),
                    col('createdAt', 'timestamptz', {
                        notNull: true,
                        default: fn('now()'),
                        codecRef: { codecId: 'pg/timestamptz-temporal@1' },
                    }),
                    col('gateway', 'text', {
                        notNull: true,
                        default: lit('PAYFAST'),
                        codecRef: { codecId: 'pg/text@1' },
                    }),
                    col('gatewayRef', 'text', { codecRef: { codecId: 'pg/text@1' } }),
                    col('id', 'text', {
                        notNull: true,
                        codecRef: { codecId: 'pg/text@1' },
                    }),
                    col('reference', 'text', {
                        notNull: true,
                        codecRef: { codecId: 'pg/text@1' },
                    }),
                    col('status', 'text', {
                        notNull: true,
                        default: lit('PENDING'),
                        codecRef: { codecId: 'pg/text@1' },
                    }),
                    col('updatedAt', 'timestamptz', {
                        notNull: true,
                        codecRef: { codecId: 'pg/timestamptz-temporal@1' },
                    }),
                    col('userId', 'text', {
                        notNull: true,
                        codecRef: { codecId: 'pg/text@1' },
                    }),
                ],
                constraints: [
                    primaryKey(['id']),
                    checkExpression('payment_status_check_3b453265', "\"status\" IN ('PENDING', 'SUCCESS', 'FAILED', 'REFUNDED')"),
                ],
            }),
            this.createTable({
                schema: 'public',
                table: 'user',
                columns: [
                    col('createdAt', 'timestamptz', {
                        notNull: true,
                        default: fn('now()'),
                        codecRef: { codecId: 'pg/timestamptz-temporal@1' },
                    }),
                    col('email', 'text', {
                        notNull: true,
                        codecRef: { codecId: 'pg/text@1' },
                    }),
                    col('firstName', 'text', {
                        notNull: true,
                        codecRef: { codecId: 'pg/text@1' },
                    }),
                    col('id', 'text', {
                        notNull: true,
                        codecRef: { codecId: 'pg/text@1' },
                    }),
                    col('idNumber', 'text', { codecRef: { codecId: 'pg/text@1' } }),
                    col('kycStatus', 'text', {
                        notNull: true,
                        default: lit('NOT_APPLICABLE'),
                        codecRef: { codecId: 'pg/text@1' },
                    }),
                    col('lastName', 'text', {
                        notNull: true,
                        codecRef: { codecId: 'pg/text@1' },
                    }),
                    col('ncrRegNo', 'text', { codecRef: { codecId: 'pg/text@1' } }),
                    col('passwordHash', 'text', {
                        notNull: true,
                        codecRef: { codecId: 'pg/text@1' },
                    }),
                    col('phone', 'text', { codecRef: { codecId: 'pg/text@1' } }),
                    col('role', 'text', {
                        notNull: true,
                        default: lit('CONSUMER'),
                        codecRef: { codecId: 'pg/text@1' },
                    }),
                    col('updatedAt', 'timestamptz', {
                        notNull: true,
                        codecRef: { codecId: 'pg/timestamptz-temporal@1' },
                    }),
                ],
                constraints: [
                    primaryKey(['id']),
                    checkExpression('user_kycStatus_check_6f0b3da7', "\"kycStatus\" IN ('PENDING', 'VERIFIED', 'REJECTED', 'NOT_APPLICABLE')"),
                    checkExpression('user_role_check_2c2e7b1e', "\"role\" IN ('CONSUMER', 'COUNSELLOR', 'PDA', 'ADMIN')"),
                ],
            }),
            this.addUnique({
                schema: 'public',
                table: 'agreement',
                constraint: 'agreement_caseId_accountNumber_key',
                columns: ['caseId', 'accountNumber'],
            }),
            this.addUnique({
                schema: 'public',
                table: 'document',
                constraint: 'document_s3Key_key',
                columns: ['s3Key'],
            }),
            this.addUnique({
                schema: 'public',
                table: 'payment',
                constraint: 'payment_reference_key',
                columns: ['reference'],
            }),
            this.addUnique({
                schema: 'public',
                table: 'user',
                constraint: 'user_email_key',
                columns: ['email'],
            }),
            this.addUnique({
                schema: 'public',
                table: 'user',
                constraint: 'user_idNumber_key',
                columns: ['idNumber'],
            }),
            this.addUnique({
                schema: 'public',
                table: 'user',
                constraint: 'user_ncrRegNo_key',
                columns: ['ncrRegNo'],
            }),
            this.createIndex({
                schema: 'public',
                table: 'agreement',
                index: 'agreement_caseId_idx_f7093793',
                columns: ['caseId'],
            }),
            this.createIndex({
                schema: 'public',
                table: 'agreement',
                index: 'agreement_creditorId_idx_cd0f9f23',
                columns: ['creditorId'],
            }),
            this.createIndex({
                schema: 'public',
                table: 'auditLog',
                index: 'auditLog_actorId_idx_a58f6b4b',
                columns: ['actorId'],
            }),
            this.createIndex({
                schema: 'public',
                table: 'case',
                index: 'case_consumerId_idx_48e25188',
                columns: ['consumerId'],
            }),
            this.createIndex({
                schema: 'public',
                table: 'case',
                index: 'case_counsellorId_idx_2ec1773a',
                columns: ['counsellorId'],
            }),
            this.createIndex({
                schema: 'public',
                table: 'document',
                index: 'document_caseId_idx_f7093793',
                columns: ['caseId'],
            }),
            this.createIndex({
                schema: 'public',
                table: 'document',
                index: 'document_ownerId_idx_e2d0c1ef',
                columns: ['ownerId'],
            }),
            this.createIndex({
                schema: 'public',
                table: 'payment',
                index: 'payment_caseId_idx_f7093793',
                columns: ['caseId'],
            }),
            this.createIndex({
                schema: 'public',
                table: 'payment',
                index: 'payment_userId_idx_a489d58a',
                columns: ['userId'],
            }),
            this.addForeignKey({
                schema: 'public',
                table: 'agreement',
                foreignKey: {
                    name: 'agreement_caseId_fkey',
                    columns: ['caseId'],
                    references: { schema: 'public', table: 'case', columns: ['id'] },
                },
            }),
            this.addForeignKey({
                schema: 'public',
                table: 'agreement',
                foreignKey: {
                    name: 'agreement_creditorId_fkey',
                    columns: ['creditorId'],
                    references: { schema: 'public', table: 'creditor', columns: ['id'] },
                },
            }),
            this.addForeignKey({
                schema: 'public',
                table: 'auditLog',
                foreignKey: {
                    name: 'auditLog_actorId_fkey',
                    columns: ['actorId'],
                    references: { schema: 'public', table: 'user', columns: ['id'] },
                },
            }),
            this.addForeignKey({
                schema: 'public',
                table: 'case',
                foreignKey: {
                    name: 'case_consumerId_fkey',
                    columns: ['consumerId'],
                    references: { schema: 'public', table: 'user', columns: ['id'] },
                },
            }),
            this.addForeignKey({
                schema: 'public',
                table: 'case',
                foreignKey: {
                    name: 'case_counsellorId_fkey',
                    columns: ['counsellorId'],
                    references: { schema: 'public', table: 'user', columns: ['id'] },
                },
            }),
            this.addForeignKey({
                schema: 'public',
                table: 'document',
                foreignKey: {
                    name: 'document_ownerId_fkey',
                    columns: ['ownerId'],
                    references: { schema: 'public', table: 'user', columns: ['id'] },
                },
            }),
            this.addForeignKey({
                schema: 'public',
                table: 'document',
                foreignKey: {
                    name: 'document_caseId_fkey',
                    columns: ['caseId'],
                    references: { schema: 'public', table: 'case', columns: ['id'] },
                },
            }),
            this.addForeignKey({
                schema: 'public',
                table: 'payment',
                foreignKey: {
                    name: 'payment_userId_fkey',
                    columns: ['userId'],
                    references: { schema: 'public', table: 'user', columns: ['id'] },
                },
            }),
            this.addForeignKey({
                schema: 'public',
                table: 'payment',
                foreignKey: {
                    name: 'payment_caseId_fkey',
                    columns: ['caseId'],
                    references: { schema: 'public', table: 'case', columns: ['id'] },
                },
            }),
        ];
    }
}
MigrationCLI.run(import.meta.url, M);
//# sourceMappingURL=migration.js.map