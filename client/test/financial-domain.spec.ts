import { toZarString } from "@dawn/financial-domain"

describe("financial domain presentation", () => {
	it("keeps half-even currency rounding consistent with the API domain", () => {
		expect(toZarString("2.685")).toBe("2.68")
		expect(toZarString("2.695")).toBe("2.70")
	})
})
