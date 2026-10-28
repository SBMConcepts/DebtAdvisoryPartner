"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { RefreshCw } from "lucide-react"

export function RefreshSubmissionsButton() {
	const router = useRouter()
	const [refreshing, setRefreshing] = useState(false)

	const handleRefresh = () => {
		setRefreshing(true)
		// Triggers the server component to re-fetch data from your NestJS API
		router.refresh()

		// Brief timeout ensures the visual spinning feedback lasts long enough to be seen
		setTimeout(() => {
			setRefreshing(false)
		}, 600)
	}

	return (
		<button
			type="button"
			className="portal-button portal-button--secondary"
			disabled={refreshing}
			aria-label="Refresh submissions"
			onClick={handleRefresh}>
			<RefreshCw
				size={16}
				aria-hidden="true"
				className={refreshing ? "animate-spin" : ""}
			/>
			{refreshing ? "Refreshing..." : "Refresh"}
		</button>
	)
}
