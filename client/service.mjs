// @ts-check
import { type } from "arktype"
import { field, secretString } from "@prisma/composer/arktype"
import nextjs from "@prisma/composer/nextjs"
import { compute } from "@prisma/composer-prisma-cloud"
import { dataContract, postgres } from "@prisma/composer-prisma-cloud/orm"
import contractJson from "./prisma/contract.json" with { type: "json" }

const dbContract = dataContract(contractJson)

const input = type({
	"publicOrigin?": field(type("string")),
	"googleRedirectUri?": field(type("string")),
	"googleWorkspaceDomain?": field(type("string")),
	"googleClientId?": field(type("string")),
	"googleClientSecret?": secretString(),
	"paystackSecretKey?": secretString(),
	"paystackCallbackUrl?": field(type("string")),
})

export default compute({
	name: "client",
	deps: { db: postgres(dbContract) },
	input,
	build: nextjs({ module: import.meta.url, appDir: "." }),
})
