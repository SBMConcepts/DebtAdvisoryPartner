module.exports = {
	testEnvironment: "jsdom",
	moduleFileExtensions: ["ts", "tsx", "js", "jsx", "json"],
	moduleNameMapper: {
		"^@/(.*)$": "<rootDir>/$1",
		"^node:(.*)$": "$1",
		"^server-only$": "<rootDir>/server-only-stub.cjs",
	},
	modulePathIgnorePatterns: ["<rootDir>/.next/"],
	transform: {
		"^.+\\.[tj]sx?$": ["babel-jest", { presets: ["next/babel"] }],
	},
}
