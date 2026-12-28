import { describe, expect, it } from "vitest"
import { ISSUE_CODES } from "../constants"
import { parseLlpin } from "../parsers/llpinParser"

describe("parseLlpin", () => {
  it("parses a valid LLPIN", () => {
    const result = parseLlpin("AAA-1234")

    expect(result.isValid).toBe(true)
    expect(result.kind).toBe("LLPIN")
    expect(result.entityType).toBe("LLP")
    expect(result.issues).toEqual([])
    expect(result.llpinDetails).toEqual({
      prefix: "AAA",
      serialNumber: "1234",
    })
    expect(result.segments).toHaveLength(3)
    expect(result.segments.every((s) => s.status === "valid")).toBe(true)
  })

  it("flags missing hyphen with a direct fix suggestion", () => {
    const result = parseLlpin("AAA1234")

    expect(result.isValid).toBe(false)
    expect(result.issues).toHaveLength(1)
    expect(result.issues[0]).toMatchObject({
      code: ISSUE_CODES.LLPIN_MISSING_HYPHEN,
      severity: "error",
      hint: "Did you mean AAA-1234?",
    })
    expect(result.segments[1]?.status).toBe("error")
  })

  it("reports positional errors for an 8-character malformed LLPIN", () => {
    const result = parseLlpin("1A2_12AB")

    expect(result.isValid).toBe(false)
    expect(result.issues.map((i) => i.code)).toEqual([
      ISSUE_CODES.LLPIN_INVALID_CHARS,
      ISSUE_CODES.LLPIN_INVALID_PREFIX,
      ISSUE_CODES.LLPIN_INVALID_SEPARATOR,
      ISSUE_CODES.LLPIN_INVALID_SERIAL,
    ])
  })

  it("reports length and part errors when hyphenated LLPIN has wrong part lengths", () => {
    const result = parseLlpin("AA-12345")

    expect(result.isValid).toBe(false)
    expect(result.issues.map((i) => i.code)).toEqual([
      ISSUE_CODES.LLPIN_INVALID_PREFIX,
      ISSUE_CODES.LLPIN_INVALID_SEPARATOR,
      ISSUE_CODES.LLPIN_INVALID_SERIAL,
    ])

    const tooLong = parseLlpin("AA-123456")
    expect(tooLong.isValid).toBe(false)
    expect(tooLong.issues.map((i) => i.code)).toEqual([
      ISSUE_CODES.LLPIN_INVALID_LENGTH,
      ISSUE_CODES.LLPIN_INVALID_PREFIX,
      ISSUE_CODES.LLPIN_INVALID_SERIAL,
    ])
  })
})
