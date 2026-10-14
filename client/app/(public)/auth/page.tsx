import type { Metadata } from "next"
import { ContributorAuthForm } from "./contributor-auth-form"

export const metadata: Metadata = {
	title: "Contributor sign in",
	description:
		"Access the Dawn Analytics contributor portal to submit articles and library resources.",
	robots: {
		index: false,
		follow: false,
	},
}

export default function AuthPage() {
	return <ContributorAuthForm />
}
