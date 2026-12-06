module.exports = {
	testEnvironment: "jsdom",
	moduleFileExtensions: ["ts", "tsx", "js", "jsx", "json"],
	moduleNameMapper: { "^@/(.*)$": "<rootDir>/$1" },
	modulePathIgnorePatterns: ["<rootDir>/.next/"],
	transform: {
		"^.+\\.[tj]sx?$": ["babel-jest", { presets: ["next/babel"] }],
	},
}
