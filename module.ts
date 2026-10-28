import { module } from "@prisma/composer"
import { bucket, rawPostgres } from "@prisma/composer-prisma-cloud"

export default module("debt-advisory-partner", (context) => {
	context.provision(rawPostgres({ name: "dawn_analytics_db" }), {
		id: "database",
	})
	context.provision(bucket({ name: "editorial-staging" }), {
		id: "editorialStaging",
	})
	context.provision(bucket({ name: "editorial-published" }), {
		id: "editorialPublished",
	})
})
