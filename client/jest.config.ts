import type { Config } from "@jest/types"
import nextJest from "next/jest.js"

const createJestConfig = nextJest({
	dir: "./",
})

const config: Config.InitialOptions = {
	coverageProvider: "v8",
	testEnvironment: "jsdom",
	moduleNameMapper: { "^@/(.*)$": "<rootDir>/$1" },
	setupFilesAfterEnv: ["<rootDir>/test/setup.ts"],
}

export default createJestConfig(config)
