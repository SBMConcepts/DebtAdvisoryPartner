import { parseZar, roundZar, toZarString } from "../src"

describe("ZAR money rounding", () => {
  it.each([
    ["0.005", "0.00"],
    ["0.015", "0.02"],
    ["2.685", "2.68"],
    ["2.695", "2.70"],
  ])("uses half-even rounding for %s", (input, expected) => {
    expect(toZarString(input)).toBe(expected)
  })

  it("retains exact decimal addition before rounding", () => {
    const total = parseZar("0.10").plus(parseZar("0.20"))

    expect(roundZar(total).toString()).toBe("0.3")
    expect(toZarString(total)).toBe("0.30")
  })

  it.each(["-0.01", "Infinity", "NaN", "not-a-number"]) (
    "rejects invalid amount %s",
    (value) => {
      expect(() => parseZar(value)).toThrow(RangeError)
    },
  )
})