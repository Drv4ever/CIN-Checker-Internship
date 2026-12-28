import { describe, expect, it } from "vitest"
import { normalizeLines } from "../parsers/normalize"

describe("normalizeLines", () => {
  it("returns an empty array for empty or whitespace-only input", () => {
    expect(normalizeLines("")).toEqual([])
    expect(normalizeLines("   \n\t\r\n  ")).toEqual([])
  })

  it("handles mixed CRLF and LF newlines while skipping blank lines and preserving line numbers", () => {
    const input = "\r\n  l17110mh1973plc019786  \r\n\n   \nAAA-1234\r\n"
    const result = normalizeLines(input)

    expect(result).toEqual([
      {
        lineNumber: 2,
        rawValue: "  l17110mh1973plc019786  ",
        normalizedValue: "L17110MH1973PLC019786",
        wasNormalized: true,
      },
      {
        lineNumber: 5,
        rawValue: "AAA-1234",
        normalizedValue: "AAA-1234",
        wasNormalized: false,
      },
    ])
  })

  it("does not strip internal spaces so validators can report them explicitly", () => {
    const result = normalizeLines("L17110 MH 1973 PLC 019786")

    expect(result).toHaveLength(1)
    expect(result[0]?.normalizedValue).toBe("L17110 MH 1973 PLC 019786")
    expect(result[0]?.wasNormalized).toBe(false)
  })

  it("trims non-breaking spaces, tabs, and BOM while preserving zero-width chars for diagnostics", () => {
    const result = normalizeLines("\uFEFF\u00A0\taaa-1234\u00A0\n\u200BL17110MH1973PLC019786")

    expect(result).toEqual([
      {
        lineNumber: 1,
        rawValue: "\uFEFF\u00A0\taaa-1234\u00A0",
        normalizedValue: "AAA-1234",
        wasNormalized: true,
      },
      {
        lineNumber: 2,
        rawValue: "\u200BL17110MH1973PLC019786",
        normalizedValue: "\u200BL17110MH1973PLC019786",
        wasNormalized: false,
      },
    ])
  })
})
