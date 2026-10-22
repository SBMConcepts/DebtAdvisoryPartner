import type { Metadata } from "next"
import { ContributorAuthForm } from "./contributor-auth-form"

export const metadata: Metadata = {
	title: "Contributor sign in",
	description:
		"Access the Dawn Analytics contributor portal to submit articles and library resources.",
	referrer: "no-referrer",
	robots: {
		index: false,
		follow: false,
	},
}

export default async function AuthPage({
	searchParams,
}: {
	searchParams: Promise<{ error?: string }>
}) {
	const params = await searchParams
	return <ContributorAuthForm signInFailed={params.error === "signin_failed"} />
}
