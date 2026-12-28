import { describe, expect, it } from "vitest"
import { ISSUE_CODES } from "../constants"
import { validateBatch } from "../validateBatch"

describe("validateBatch", () => {
  it("handles empty input gracefully", () => {
    const response = validateBatch("  \n\n  ", { currentYear: 2026 })
    expect(response.results).toEqual([])
    expect(response.summary).toEqual({
      total: 0,
      valid: 0,
      invalid: 0,
      companies: 0,
      llps: 0,
      unknown: 0,
      duplicateLines: 0,
      uniqueDuplicates: 0,
    })
  })

  it("validates mixed batches, preserves line numbers, and tracks duplicates", () => {
    const input = [
      "L17110MH1973PLC019786",
      "",
      "  aaa-1234  ",
      "l17110mh1973plc019786",
      "AAA1234",
      "L17110-MH-1973-PLC-019786",
      "NOT-AN-ID-99",
      "UNKNOWN",
      "L17110MH1973PLC019786",
    ].join("\n")

    const { results, summary } = validateBatch(input, { currentYear: 2026 })

    expect(summary).toEqual({
      total: 8,
      valid: 4,
      invalid: 4,
      companies: 4,
      llps: 2,
      unknown: 2,
      duplicateLines: 2,
      uniqueDuplicates: 1,
    })

    // First occurrence knows all lines where it appears
    expect(results[0]?.lineNumber).toBe(1)
    expect(results[0]?.duplicate).toEqual({
      isDuplicate: false,
      occurrenceIndex: 1,
      firstSeenLine: 1,
      allLines: [1, 4, 9],
    })

    // Line 2 was blank, so aaa-1234 stays line 3
    expect(results[1]?.lineNumber).toBe(3)
    expect(results[1]?.wasNormalized).toBe(true)
    expect(results[1]?.normalizedValue).toBe("AAA-1234")

    // Case-insensitive duplicate detection
    expect(results[2]?.lineNumber).toBe(4)
    expect(results[2]?.isValid).toBe(true)
    expect(results[2]?.duplicate).toEqual({
      isDuplicate: true,
      occurrenceIndex: 2,
      firstSeenLine: 1,
      allLines: [1, 4, 9],
    })

    // Missing hyphen LLPIN routed cleanly
    expect(results[3]?.kind).toBe("LLPIN")
    expect(results[3]?.issues[0]?.code).toBe(ISSUE_CODES.LLPIN_MISSING_HYPHEN)

    // Hyphenated CIN routed to CIN parser
    expect(results[4]?.kind).toBe("CIN")
    expect(results[4]?.issues.map((i) => i.code)).toContain(ISSUE_CODES.CIN_INVALID_CHARS)

    // Unrecognized tokens stay UNKNOWN (not misclassified as LLPIN)
    expect(results[5]?.kind).toBe("UNKNOWN")
    expect(results[5]?.issues[0]?.code).toBe(ISSUE_CODES.UNKNOWN_FORMAT)
    expect(results[6]?.kind).toBe("UNKNOWN")
    expect(results[6]?.issues[0]?.code).toBe(ISSUE_CODES.UNKNOWN_FORMAT)
  })
})
