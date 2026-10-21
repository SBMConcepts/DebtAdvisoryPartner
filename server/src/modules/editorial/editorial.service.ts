import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Temporal } from 'temporal-polyfill';
import { db } from '../../prisma/db';
import {
  canAuthorEditorialContent,
  canPublishEditorialContent,
  canReviewEditorialContent,
  canSubmitForReview,
  requiresPublishedObject,
  statusForReview,
  type EditorialActorRole,
  type EditorialReviewDecision,
  type EditorialSubmissionType,
} from './editorial-state';

export interface EditorialActor {
  id: string;
  role: EditorialActorRole;
}

export interface CreateEditorialDraftInput {
  type: EditorialSubmissionType;
  title: string;
  slug: string;
  summary: string;
  category: string;
  articleBody?: string[];
  readTimeMinutes?: number;
  resourceType?: 'PDF' | 'Excel' | 'Template' | 'Worksheet';
  stagingStorageKey?: string;
  originalFileName?: string;
  mimeType?: string;
  sizeBytes?: number;
}

@Injectable()
export class EditorialService {
  async listOwn(actor: EditorialActor) {
    return db.orm.public.EditorialSubmission.where({
      authorId: actor.id,
    }).all();
  }

  async reviewQueue() {
    return db.orm.public.EditorialSubmission.where({
      status: 'SUBMITTED',
    }).all();
  }

  async read(actor: EditorialActor, submissionId: string) {
    const submission = await db.orm.public.EditorialSubmission.where({
      id: submissionId,
    }).first();
    if (!submission)
      throw new NotFoundException('Editorial submission not found');
    if (
      actor.id !== submission.authorId &&
      !canReviewEditorialContent(actor.role)
    ) {
      throw new ForbiddenException('This submission belongs to another author');
    }
    return submission;
  }

  async createDraft(actor: EditorialActor, input: CreateEditorialDraftInput) {
    if (!canAuthorEditorialContent(actor.role)) {
      throw new ForbiddenException(
        'This account cannot create editorial content',
      );
    }

    this.assertDraftShape(input);

    return db.transaction(async (transaction) => {
      const submission =
        await transaction.orm.public.EditorialSubmission.create({
          authorId: actor.id,
          type: input.type,
          title: input.title,
          slug: input.slug,
          summary: input.summary,
          category: input.category,
          articleBody: input.articleBody,
          readTimeMinutes: input.readTimeMinutes,
          resourceType: input.resourceType,
          stagingStorageKey: input.stagingStorageKey,
          originalFileName: input.originalFileName,
          mimeType: input.mimeType,
          sizeBytes: input.sizeBytes,
        });

      await transaction.orm.public.EditorialAuditEvent.create({
        submissionId: submission.id,
        actorId: actor.id,
        action: 'CREATED',
      });

      return submission;
    });
  }

  async submitForReview(actor: EditorialActor, submissionId: string) {
    return db.transaction(async (transaction) => {
      const submission = await this.lockSubmission(transaction, submissionId);
      this.assertAuthor(actor, submission.authorId);

      if (!canSubmitForReview(submission.status)) {
        throw new ConflictException('Only editable drafts can be submitted');
      }

      const updated = await transaction.orm.public.EditorialSubmission.where({
        id: submissionId,
      }).update({
        status: 'SUBMITTED',
        submittedAt: Temporal.Now.instant(),
      });

      await transaction.orm.public.EditorialAuditEvent.create({
        submissionId,
        actorId: actor.id,
        action: 'SUBMITTED',
      });

      return updated;
    });
  }

  async review(
    actor: EditorialActor,
    submissionId: string,
    decision: EditorialReviewDecision,
    notes?: string,
  ) {
    if (!canReviewEditorialContent(actor.role)) {
      throw new ForbiddenException('Only editors can review editorial content');
    }

    return db.transaction(async (transaction) => {
      const submission = await this.lockSubmission(transaction, submissionId);

      if (submission.status !== 'SUBMITTED') {
        throw new ConflictException('Only submitted content can be reviewed');
      }

      const status = statusForReview(decision);
      const updated = await transaction.orm.public.EditorialSubmission.where({
        id: submissionId,
      }).update({
        status,
        approvedAt: decision === 'APPROVED' ? Temporal.Now.instant() : null,
      });

      await transaction.orm.public.EditorialReview.create({
        submissionId,
        reviewerId: actor.id,
        decision,
        notes,
      });
      await transaction.orm.public.EditorialAuditEvent.create({
        submissionId,
        actorId: actor.id,
        action: 'REVIEWED',
      });

      return updated;
    });
  }

  async publish(
    actor: EditorialActor,
    submissionId: string,
    publishedStorageKey?: string,
  ) {
    if (!canReviewEditorialContent(actor.role)) {
      throw new ForbiddenException(
        'Only editors can publish editorial content',
      );
    }

    return db.transaction(async (transaction) => {
      const submission = await this.lockSubmission(transaction, submissionId);

      if (!canPublishEditorialContent(submission.status)) {
        throw new ConflictException('Only approved content can be published');
      }
      if (
        requiresPublishedObject(submission.type) &&
        (!submission.stagingStorageKey || !publishedStorageKey)
      ) {
        throw new ConflictException(
          'A library resource must be promoted to published storage first',
        );
      }

      const updated = await transaction.orm.public.EditorialSubmission.where({
        id: submissionId,
      }).update({
        status: 'PUBLISHED',
        publishedAt: Temporal.Now.instant(),
        publishedStorageKey,
      });

      await transaction.orm.public.EditorialAuditEvent.create({
        submissionId,
        actorId: actor.id,
        action: 'PUBLISHED',
      });

      return updated;
    });
  }

  private assertDraftShape(input: CreateEditorialDraftInput) {
    if (input.type === 'ARTICLE' && !input.articleBody?.length) {
      throw new ConflictException('Articles must include a body before saving');
    }
    if (
      input.type === 'LIBRARY_RESOURCE' &&
      (!input.resourceType ||
        !input.stagingStorageKey ||
        !input.originalFileName ||
        !input.mimeType)
    ) {
      throw new ConflictException(
        'Library resources require staging storage and file metadata',
      );
    }
  }

  private assertAuthor(actor: EditorialActor, authorId: string) {
    if (actor.id !== authorId) {
      throw new ForbiddenException('Only the author can submit this content');
    }
  }

  private async lockSubmission(
    transaction: Pick<typeof db, 'orm'>,
    submissionId: string,
  ) {
    const submission = await transaction.orm.public.EditorialSubmission.where({
      id: submissionId,
    })
      .forNoKeyUpdate()
      .first();

    if (!submission) {
      throw new NotFoundException('Editorial submission not found');
    }

    return submission;
  }
}
