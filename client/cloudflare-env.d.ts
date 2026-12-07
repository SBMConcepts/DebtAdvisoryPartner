export {}

declare global {
	interface CloudflareEnv {
		DATABASE_URL?: { connectionString: string }
		DATABASE_RUNTIME?: string
		PUBLIC_ORIGIN?: string
		GOOGLE_REDIRECT_URI?: string
		GOOGLE_WORKSPACE_DOMAIN?: string
		GOOGLE_CLIENT_ID?: string
		GOOGLE_CLIENT_SECRET?: string
		PAYSTACK_SECRET_KEY?: string
		PAYSTACK_CALLBACK_URL?: string
		NODE_ENV?: string
	}
}
