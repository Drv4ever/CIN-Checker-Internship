import { describe, expect, it } from "vitest"
import { validateBatch } from "@/domain"
import { filterResults } from "../filterResults"

const sampleBatch = validateBatch(
  [
    "L17110MH1973PLC019786",
    "u72200ka2021ptc145678",
    "AAA-1234",
    "L17110MH1973PLC019786",
    "AAA1234",
    "UNKNOWN",
  ].join("\n"),
  { currentYear: 2026 }
)

describe("filterResults", () => {
  it("filters accurately by every tab", () => {
    expect(filterResults(sampleBatch.results, "all", "")).toHaveLength(6)
    expect(filterResults(sampleBatch.results, "valid", "")).toHaveLength(4)
    expect(filterResults(sampleBatch.results, "invalid", "")).toHaveLength(2)
    expect(filterResults(sampleBatch.results, "company", "")).toHaveLength(3)
    expect(filterResults(sampleBatch.results, "llp", "")).toHaveLength(2)
    expect(filterResults(sampleBatch.results, "duplicates", "")).toHaveLength(1)
  })

  it("matches case-insensitive search queries across decoded fields and issue messages", () => {
    const byState = filterResults(sampleBatch.results, "all", "karnataka")
    expect(byState).toHaveLength(1)
    expect(byState[0]?.cinDetails?.stateCode).toBe("KA")

    const byError = filterResults(sampleBatch.results, "invalid", "hyphen")
    expect(byError).toHaveLength(1)
    expect(byError[0]?.normalizedValue).toBe("AAA1234")

    const combined = filterResults(sampleBatch.results, "company", "maharashtra")
    expect(combined).toHaveLength(2)

    const byNic = filterResults(sampleBatch.results, "all", "  72200  ")
    expect(byNic).toHaveLength(1)
    expect(byNic[0]?.cinDetails?.stateCode).toBe("KA")

    const byDuplicate = filterResults(sampleBatch.results, "all", "duplicate")
    expect(byDuplicate).toHaveLength(1)
    expect(byDuplicate[0]?.lineNumber).toBe(4)

    const byInvalid = filterResults(sampleBatch.results, "all", "invalid")
    expect(byInvalid).toHaveLength(2)

    // Exact 'valid' query must NOT match invalid rows
    const byValid = filterResults(sampleBatch.results, "all", "valid")
    expect(byValid).toHaveLength(4)
    expect(byValid.every((row) => row.isValid)).toBe(true)

    const byLineNumber = filterResults(sampleBatch.results, "all", "line 4")
    expect(byLineNumber).toHaveLength(1)
    expect(byLineNumber[0]?.lineNumber).toBe(4)
  })
})
