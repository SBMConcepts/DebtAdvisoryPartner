import { defineConfig as composer } from "@prisma/composer/config"
import { nextjsBuild } from "@prisma/composer/nextjs/control"
import { prismaCloud, prismaState } from "@prisma/composer-prisma-cloud/control"
import {
	defineConfig as ormConfig,
	prisma7Schema,
} from "@prisma/orm-postgres/config"
import { definePrismaConfig } from "prisma/config"

export default definePrismaConfig({
	orm: ormConfig({
		contract: prisma7Schema("client/prisma/schema.prisma"),
		migrations: { dir: "client/prisma/migrations" },
	}),
	composer: composer({
		entry: "./module.mjs",
		extensions: [prismaCloud(), nextjsBuild()],
		state: prismaState(),
	}),
})
