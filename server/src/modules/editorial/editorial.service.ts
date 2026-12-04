import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Temporal } from 'temporal-polyfill';
import { db } from '../../../prisma/db';
import { isUniqueViolation } from '../../../prisma/errors';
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

    return db
      .transaction(async (transaction) => {
        const submission =
          await transaction.orm.public.EditorialSubmission.create({
            authorId: actor.id,
            type: input.type,
            title: input.title,
            slug: input.slug,
            summary: input.summary,
            category: input.category,
            articleBody: input.articleBody,
            readTimeMinutes:
              input.type === 'ARTICLE'
                ? this.readTime(input.articleBody!)
                : input.readTimeMinutes,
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
      })
      .catch((error: unknown) => this.draftError(error));
  }

  async updateDraft(
    actor: EditorialActor,
    submissionId: string,
    input: CreateEditorialDraftInput & { revision: number },
  ) {
    this.assertDraftShape(input);
    return db
      .transaction(async (transaction) => {
        const submission = await this.lockSubmission(transaction, submissionId);
        this.assertAuthor(actor, submission.authorId);
        if (
          submission.type !== 'ARTICLE' ||
          input.type !== 'ARTICLE' ||
          !canSubmitForReview(submission.status)
        ) {
          throw new ConflictException(
            'Only editable article drafts can be changed',
          );
        }
        if (submission.revision !== input.revision)
          throw new ConflictException('Draft has changed');
        await transaction.orm.public.EditorialSubmission.where({
          id: submissionId,
        }).update({
          title: input.title,
          slug: input.slug,
          summary: input.summary,
          category: input.category,
          articleBody: input.articleBody,
          readTimeMinutes: this.readTime(input.articleBody!),
          revision: submission.revision + 1,
        });
        await transaction.orm.public.EditorialAuditEvent.create({
          submissionId,
          actorId: actor.id,
          action: 'UPDATED',
        });
        return transaction.orm.public.EditorialSubmission.where({
          id: submissionId,
        }).first();
      })
      .catch((error: unknown) => this.draftError(error));
  }

  async submitForReview(
    actor: EditorialActor,
    submissionId: string,
    revision?: number,
  ) {
    return db.transaction(async (transaction) => {
      const submission = await this.lockSubmission(transaction, submissionId);
      this.assertAuthor(actor, submission.authorId);

      if (!canSubmitForReview(submission.status)) {
        throw new ConflictException('Only editable drafts can be submitted');
      }
      if (revision !== undefined && revision !== submission.revision) {
        throw new ConflictException('Draft has changed');
      }
      if (submission.type === 'ARTICLE') {
        const paragraphs = submission.articleBody;
        if (
          !Array.isArray(paragraphs) ||
          !paragraphs.every((item) => typeof item === 'string') ||
          paragraphs.join('\n\n').trim().length < 200
        ) {
          throw new ConflictException(
            'Articles require at least 200 characters before submission',
          );
        }
      }

      await transaction.orm.public.EditorialSubmission.where({
        id: submissionId,
      }).update({
        status: 'SUBMITTED',
        submittedAt: Temporal.Now.instant(),
        revision: submission.revision + 1,
      });

      await transaction.orm.public.EditorialAuditEvent.create({
        submissionId,
        actorId: actor.id,
        action: 'SUBMITTED',
      });

      return transaction.orm.public.EditorialSubmission.where({
        id: submissionId,
      }).first();
    });
  }

  private readTime(paragraphs: string[]) {
    return Math.max(
      1,
      Math.ceil(
        paragraphs.join(' ').trim().split(/\s+/).filter(Boolean).length / 200,
      ),
    );
  }

  private draftError(error: unknown): never {
    if (isUniqueViolation(error))
      throw new ConflictException('This article slug is already in use');
    throw error;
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

  // Add this inside the EditorialService class

  async getWorkspace(actor: EditorialActor) {
    const articles = await this.listOwn(actor);
    const user = await db.orm.public.User.where({ id: actor.id }).first();

    return {
      // Map properties to match what the Next.js frontend expects
      articles: articles.map((a) => ({
        id: a.id,
        title: a.title,
        status: a.status,
        updated_at: a.updatedAt,
        type: a.type,
      })),
      roles: [actor.role.toLowerCase()],
      profile: {
        display_name: user
          ? `${user.firstName} ${user.lastName}`.trim()
          : 'Dawn Contributor',
        // Provide fallback if bio doesn't exist on User model
        //bio: user?.bio || ' unknown',
      },
    };
  }

  async listPublished(search?: string, category?: string) {
    // In a real scenario, push search/category down into the database query
    const submissions = await db.orm.public.EditorialSubmission.where({
      status: 'PUBLISHED',
      type: 'ARTICLE',
    }).all();

    let filtered = submissions;

    if (category && category !== 'All topics') {
      filtered = filtered.filter((a) => a.category === category);
    }
    if (search) {
      const q = search.toLowerCase();
      filtered = filtered.filter(
        (a) =>
          a.title.toLowerCase().includes(q) ||
          a.summary.toLowerCase().includes(q),
      );
    }

    return filtered.map((a) => ({
      id: a.id,
      title: a.title,
      excerpt: a.summary,
      category: a.category,
      kind: 'Article',
      published_at: a.publishedAt,
    }));
  }
}
