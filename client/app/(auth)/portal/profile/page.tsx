import { requirePortalUser } from "@/lib/auth"

export const metadata = { title: "Your Profile | Dawn Analytics SA" }

export default async function ProfilePage() {
	const user = await requirePortalUser()

	return (
		<div className="portal-page">
			<header className="portal-page__header">
				<h1 className="portal-page__title">Your profile</h1>
				<p className="mt-2 text-sm">Manage your contributor identity.</p>
			</header>

			<section className="portal-card">
				<div className="flex flex-col gap-6">
					<div className="portal-form__field">
						<label className="font-medium">Email Address</label>
						<p
							className="text-lg mt-1"
							style={{ color: "var(--colour-primary-500)" }}>
							{user.email}
						</p>
					</div>

					<div className="portal-form__field">
						<label className="font-medium">Editorial Role</label>
						<p
							className="text-lg mt-1 capitalize"
							style={{ color: "var(--colour-primary-500)" }}>
							{user.role.toLowerCase()}
						</p>
					</div>
				</div>
			</section>
		</div>
	)
}
