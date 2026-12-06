import "server-only"
import { Temporal } from "temporal-polyfill"
import { isUniqueViolation } from "@/prisma/errors"
import type { Database } from "@/prisma/db"
import { conflict, forbidden, notFound } from "./api-error"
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
} from "./editorial-state"

export interface EditorialActor {
	id: string
	role: EditorialActorRole
}

export interface CreateEditorialDraftInput {
	type: EditorialSubmissionType
	title: string
	slug: string
	summary: string
	category: string
	articleBody?: string[]
	readTimeMinutes?: number
	resourceType?: "PDF" | "Excel" | "Template" | "Worksheet"
	stagingStorageKey?: string
	originalFileName?: string
	mimeType?: string
	sizeBytes?: number
}

export class EditorialService {
	constructor(private readonly db: Database) {}

	async listOwn(actor: EditorialActor) {
		return await this.db.orm.public.EditorialSubmission.where({
			authorId: actor.id,
		}).all()
	}

	async reviewQueue() {
		return await this.db.orm.public.EditorialSubmission.where({
			status: "SUBMITTED",
		}).all()
	}

	async read(actor: EditorialActor, submissionId: string) {
		const submission = await this.db.orm.public.EditorialSubmission.where({
			id: submissionId,
		}).first()
		if (!submission) throw notFound("Editorial submission not found")
		if (
			actor.id !== submission.authorId &&
			!canReviewEditorialContent(actor.role)
		) {
			throw forbidden("This submission belongs to another author")
		}
		return submission
	}

	async createDraft(actor: EditorialActor, input: CreateEditorialDraftInput) {
		if (!canAuthorEditorialContent(actor.role)) {
			throw forbidden("This account cannot create editorial content")
		}
		this.assertDraftShape(input)

		try {
			return await this.db.transaction(async (transaction) => {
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
							input.type === "ARTICLE"
								? this.readTime(input.articleBody!)
								: input.readTimeMinutes,
						resourceType: input.resourceType,
						stagingStorageKey: input.stagingStorageKey,
						originalFileName: input.originalFileName,
						mimeType: input.mimeType,
						sizeBytes: input.sizeBytes,
					})
				await transaction.orm.public.EditorialAuditEvent.create({
					submissionId: submission.id,
					actorId: actor.id,
					action: "CREATED",
				})
				return submission
			})
		} catch (error) {
			this.draftError(error)
		}
	}

	async updateDraft(
		actor: EditorialActor,
		submissionId: string,
		input: CreateEditorialDraftInput & { revision: number },
	) {
		this.assertDraftShape(input)
		try {
			return await this.db.transaction(async (transaction) => {
				const submission = await this.lockSubmission(transaction, submissionId)
				this.assertAuthor(actor, submission.authorId)
				if (
					submission.type !== "ARTICLE" ||
					input.type !== "ARTICLE" ||
					!canSubmitForReview(submission.status)
				) {
					throw conflict("Only editable article drafts can be changed")
				}
				if (submission.revision !== input.revision) {
					throw conflict("Draft has changed")
				}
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
				})
				await transaction.orm.public.EditorialAuditEvent.create({
					submissionId,
					actorId: actor.id,
					action: "UPDATED",
				})
				return await transaction.orm.public.EditorialSubmission.where({
					id: submissionId,
				}).first()
			})
		} catch (error) {
			this.draftError(error)
		}
	}

	async submitForReview(
		actor: EditorialActor,
		submissionId: string,
		revision?: number,
	) {
		return await this.db.transaction(async (transaction) => {
			const submission = await this.lockSubmission(transaction, submissionId)
			this.assertAuthor(actor, submission.authorId)
			if (!canSubmitForReview(submission.status)) {
				throw conflict("Only editable drafts can be submitted")
			}
			if (revision !== undefined && revision !== submission.revision) {
				throw conflict("Draft has changed")
			}
			if (submission.type === "ARTICLE") {
				const paragraphs = submission.articleBody
				if (
					!Array.isArray(paragraphs) ||
					!paragraphs.every((item) => typeof item === "string") ||
					paragraphs.join("\n\n").trim().length < 200
				) {
					throw conflict(
						"Articles require at least 200 characters before submission",
					)
				}
			}
			await transaction.orm.public.EditorialSubmission.where({
				id: submissionId,
			}).update({
				status: "SUBMITTED",
				submittedAt: Temporal.Now.instant(),
				revision: submission.revision + 1,
			})
			await transaction.orm.public.EditorialAuditEvent.create({
				submissionId,
				actorId: actor.id,
				action: "SUBMITTED",
			})
			return await transaction.orm.public.EditorialSubmission.where({
				id: submissionId,
			}).first()
		})
	}

	async review(
		actor: EditorialActor,
		submissionId: string,
		decision: EditorialReviewDecision,
		notes?: string,
	) {
		if (!canReviewEditorialContent(actor.role)) {
			throw forbidden("Only editors can review editorial content")
		}
		return await this.db.transaction(async (transaction) => {
			const submission = await this.lockSubmission(transaction, submissionId)
			if (submission.status !== "SUBMITTED") {
				throw conflict("Only submitted content can be reviewed")
			}
			const updated = await transaction.orm.public.EditorialSubmission.where({
				id: submissionId,
			}).update({
				status: statusForReview(decision),
				approvedAt:
					decision === "APPROVED" ? Temporal.Now.instant() : null,
			})
			await transaction.orm.public.EditorialReview.create({
				submissionId,
				reviewerId: actor.id,
				decision,
				notes,
			})
			await transaction.orm.public.EditorialAuditEvent.create({
				submissionId,
				actorId: actor.id,
				action: "REVIEWED",
			})
			return updated
		})
	}

	async publish(
		actor: EditorialActor,
		submissionId: string,
		publishedStorageKey?: string,
	) {
		if (!canReviewEditorialContent(actor.role)) {
			throw forbidden("Only editors can publish editorial content")
		}
		return await this.db.transaction(async (transaction) => {
			const submission = await this.lockSubmission(transaction, submissionId)
			if (!canPublishEditorialContent(submission.status)) {
				throw conflict("Only approved content can be published")
			}
			if (
				requiresPublishedObject(submission.type) &&
				(!submission.stagingStorageKey || !publishedStorageKey)
			) {
				throw conflict(
					"A library resource must be promoted to published storage first",
				)
			}
			const updated = await transaction.orm.public.EditorialSubmission.where({
				id: submissionId,
			}).update({
				status: "PUBLISHED",
				publishedAt: Temporal.Now.instant(),
				publishedStorageKey,
			})
			await transaction.orm.public.EditorialAuditEvent.create({
				submissionId,
				actorId: actor.id,
				action: "PUBLISHED",
			})
			return updated
		})
	}

	async getWorkspace(actor: EditorialActor) {
		const articles = await this.listOwn(actor)
		const user = await this.db.orm.public.User.where({ id: actor.id }).first()
		return {
			articles: articles.map((article) => ({
				id: article.id,
				title: article.title,
				status: article.status,
				updated_at: article.updatedAt,
				type: article.type,
			})),
			roles: [actor.role.toLowerCase()],
			profile: {
				display_name: user
					? `${user.firstName} ${user.lastName}`.trim()
					: "Dawn Contributor",
			},
		}
	}

	async listPublished(search?: string, category?: string) {
		const submissions =
			await this.db.orm.public.EditorialSubmission.where({
				status: "PUBLISHED",
				type: "ARTICLE",
			}).all()
		const query = search?.toLowerCase()
		return submissions
			.filter(
				(article) =>
					(!category || category === "All topics" || article.category === category) &&
					(!query ||
						article.title.toLowerCase().includes(query) ||
						article.summary.toLowerCase().includes(query)),
			)
			.map((article) => ({
				id: article.id,
				title: article.title,
				excerpt: article.summary,
				category: article.category,
				kind: "Article",
				published_at: article.publishedAt,
			}))
	}

	private readTime(paragraphs: string[]) {
		return Math.max(
			1,
			Math.ceil(
				paragraphs.join(" ").trim().split(/\s+/).filter(Boolean).length / 200,
			),
		)
	}

	private draftError(error: unknown): never {
		if (isUniqueViolation(error)) {
			throw conflict("This article slug is already in use")
		}
		throw error
	}

	private assertDraftShape(input: CreateEditorialDraftInput) {
		if (input.type === "ARTICLE" && !input.articleBody?.length) {
			throw conflict("Articles must include a body before saving")
		}
		if (
			input.type === "LIBRARY_RESOURCE" &&
			(!input.resourceType ||
				!input.stagingStorageKey ||
				!input.originalFileName ||
				!input.mimeType)
		) {
			throw conflict(
				"Library resources require staging storage and file metadata",
			)
		}
	}

	private assertAuthor(actor: EditorialActor, authorId: string) {
		if (actor.id !== authorId) {
			throw forbidden("Only the author can submit this content")
		}
	}

	private async lockSubmission(
		transaction: Pick<Database, "orm">,
		submissionId: string,
	) {
		const submission = await transaction.orm.public.EditorialSubmission.where({
			id: submissionId,
		})
			.forNoKeyUpdate()
			.first()
		if (!submission) throw notFound("Editorial submission not found")
		return submission
	}
}
