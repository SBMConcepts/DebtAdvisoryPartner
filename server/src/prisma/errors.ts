// server/src/prisma/errors.ts
import { Prisma } from '@prisma/client';
import {
  ConflictException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

export function handlePrismaError(error: unknown): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    switch (error.code) {
      case 'P2002': {
        // Unique constraint violation
        const target = (error.meta?.target as string[]) || ['Field'];
        throw new ConflictException(
          `Unique constraint failed on: ${target.join(', ')}`,
        );
      }
      case 'P2025': {
        // Record not found
        throw new NotFoundException(
          'Record to update or delete was not found.',
        );
      }
      case 'P2003': {
        // Foreign key constraint failed
        const field_name = (error.meta?.field_name as string) || 'unknown';
        throw new ConflictException(
          `Foreign key constraint failed on the field: ${field_name}`,
        );
      }
      default: {
        // Log other known Prisma errors for debugging
        console.error(`[Prisma Error] Code: ${error.code}`, error);
        throw new InternalServerErrorException('A database error occurred.');
      }
    }
  }

  if (error instanceof Prisma.PrismaClientValidationError) {
    console.error('[Prisma Validation Error]', error.message);
    throw new InternalServerErrorException(
      'Database validation failed. Check your data payload.',
    );
  }

  // Fallback for unknown errors
  console.error('[Database Error]', error);
  throw new InternalServerErrorException(
    'An unexpected database error occurred.',
  );
}
