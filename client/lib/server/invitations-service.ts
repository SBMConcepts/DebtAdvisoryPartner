import "server-only"
import { Temporal } from "temporal-polyfill"
import { isUniqueViolation } from "@/prisma/errors"
import type { Database, RuntimeEnv } from "@/prisma/db"
import { authSettings, hashToken, normalizedEmail, randomToken } from "./auth-policy"
import { ApiError, conflict, notFound } from "./api-error"

export class InvitationsService {
	constructor(
		private readonly db: Database,
		private readonly env: RuntimeEnv,
	) {}

	async list() {
		const invitations =
			await this.db.orm.public.ContributorInvitation.all()
		return invitations.map(
			({ id, email, expiresAt, acceptedAt, revokedAt, createdAt }) => ({
				id,
				email,
				expiresAt,
				acceptedAt,
				revokedAt,
				createdAt,
			}),
		)
	}

	async create(actorId: string, email: string) {
		const normalized = normalizedEmail(email)
		const token = randomToken()
		const now = Temporal.Now.instant()
		try {
			const invitation = await this.db.transaction(async (transaction) => {
				const previous =
					await transaction.orm.public.ContributorInvitation.where({
						email: normalized,
					})
						.forNoKeyUpdate()
						.first()
				if (
					previous &&
					!previous.revokedAt &&
					(previous.acceptedAt ||
						previous.expiresAt.epochMilliseconds > now.epochMilliseconds)
				) {
					throw conflict("An active invitation or account already exists")
				}
				const fields = {
					tokenHash: hashToken(token),
					createdById: actorId,
					expiresAt: now.add({ hours: 168 }),
					acceptedAt: null,
					acceptedUserId: null,
					revokedAt: null,
				}
				if (previous) {
					await transaction.orm.public.AuthSession.where({
						invitationId: previous.id,
					}).update({ revokedAt: now })
					await transaction.orm.public.ContributorInvitation.where({
						id: previous.id,
					}).update(fields)
				}
				const record = previous
					? { ...previous, ...fields }
					: await transaction.orm.public.ContributorInvitation.create({
							email: normalized,
							...fields,
						})
				await transaction.orm.public.AuditLog.create({
					actorId,
					action: "INVITATION_CREATED",
					entity: "ContributorInvitation",
					entityId: record.id,
				})
				return {
					id: record.id,
					email: record.email,
					expiresAt: record.expiresAt,
				}
			})
			return {
				...invitation,
				link: `${authSettings(this.env).origin}/auth#invite=${token}`,
			}
		} catch (error) {
			if (error instanceof ApiError) throw error
			if (isUniqueViolation(error)) {
				throw conflict("An invitation already exists")
			}
			throw error
		}
	}

	async revoke(actorId: string, id: string) {
		await this.db.transaction(async (transaction) => {
			const invitation =
				await transaction.orm.public.ContributorInvitation.where({ id })
					.forNoKeyUpdate()
					.first()
			if (!invitation) throw notFound("Invitation not found")
			if (invitation.revokedAt) return
			const revokedAt = Temporal.Now.instant()
			await transaction.orm.public.ContributorInvitation.where({ id }).update({
				revokedAt,
			})
			await transaction.orm.public.AuthSession.where({
				invitationId: id,
			}).update({ revokedAt })
			await transaction.orm.public.AuditLog.create({
				actorId,
				action: "INVITATION_REVOKED",
				entity: "ContributorInvitation",
				entityId: id,
			})
		})
		return { revoked: true }
	}
}
