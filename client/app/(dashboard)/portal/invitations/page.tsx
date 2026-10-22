import { requirePortalUser } from "@/lib/auth"
import { InvitationsManager } from "./invitations-manager"

export default async function InvitationsPage() {
	await requirePortalUser(["ADMIN"])
	return <InvitationsManager />
}
