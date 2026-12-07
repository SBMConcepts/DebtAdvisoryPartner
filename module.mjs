// @ts-check
import { appRoot } from "@prisma/composer"
import { variable } from "@prisma/composer-prisma-cloud"
import { dataContract, postgres } from "@prisma/composer-prisma-cloud/orm"
import clientService from "./client/service.mjs"
import contractJson from "./client/prisma/contract.json" with { type: "json" }

const dbContract = dataContract(contractJson)

export default appRoot("dawn-analytics", ({ provision }) => {
	const db = provision(
		postgres({ name: "db", contract: dbContract, config: "./prisma.config.ts" }),
		{ id: "db" },
	)

	const publicOrigin = provision(variable({ name: "PUBLIC_ORIGIN" })) // Public origin of the site, used for auth cookies and Paystack callbacks.
	const googleRedirectUri = provision(variable({ name: "GOOGLE_REDIRECT_URI" })) // OAuth redirect URI Google sends the user back to.
	const googleWorkspaceDomain = provision(variable({ name: "GOOGLE_WORKSPACE_DOMAIN" })) // Google Workspace domain contributors must sign in from.
	const googleClientId = provision(variable({ name: "GOOGLE_CLIENT_ID" })) // Google OAuth client ID for contributor sign-in.
	const googleClientSecret = provision(variable.secret({ name: "GOOGLE_CLIENT_SECRET" })) // Google OAuth client secret for contributor sign-in.
	const paystackSecretKey = provision(variable.secret({ name: "PAYSTACK_SECRET_KEY" })) // Paystack secret key used to verify payment transactions.
	const paystackCallbackUrl = provision(variable({ name: "PAYSTACK_CALLBACK_URL" })) // URL Paystack redirects the payer back to.

	provision(clientService, {
		deps: { db },
		input: {
			publicOrigin,
			googleRedirectUri,
			googleWorkspaceDomain,
			googleClientId,
			googleClientSecret,
			paystackSecretKey,
			paystackCallbackUrl,
		},
	})
})
