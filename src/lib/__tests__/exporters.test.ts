import { describe, expect, it } from "vitest"
import { validateBatch } from "@/domain"
import { escapeCsvCell, formatResultSummary, resultsToCsv, resultsToJson } from "../exporters"

describe("exporters", () => {
  it("escapes commas, quotes, and newlines per RFC 4180", () => {
    expect(escapeCsvCell("plain")).toBe("plain")
    expect(escapeCsvCell('hello, "world"')).toBe('"hello, ""world"""')
    expect(escapeCsvCell("line1\nline2")).toBe('"line1\nline2"')
    expect(escapeCsvCell(null)).toBe("")
  })

  it("serializes mixed valid, invalid, and duplicate results to CSV with escaped issue strings", () => {
    const { results } = validateBatch(
      ["L17110MH1973PLC019786", "AAA-1234", "AAA1234", "L17110MH1973PLC019786"].join("\n"),
      { currentYear: 2026 }
    )
    const csv = resultsToCsv(results)
    const lines = csv.split("\r\n")

    expect(lines).toHaveLength(5)
    expect(lines[0]).toContain("Listing Status,State Code,State,Year of Incorporation")
    expect(lines[1]).toContain("L17110MH1973PLC019786,CIN,Valid,Company,Listed,MH,Maharashtra,1973")
    expect(lines[2]).toContain("AAA-1234,LLPIN,Valid,LLP,N/A,,N/A,N/A,,Limited Liability Partnership")
    expect(lines[3]).toContain("LLPIN is missing the mandatory hyphen separator.")
    expect(lines[4]).toContain(",Yes,1,")
  })

  it("serializes results and summary to valid JSON and formats readable summaries", () => {
    const batch = validateBatch("L17110MH1973PLC019786\nAAA-1234", { currentYear: 2026 })
    const parsed = JSON.parse(resultsToJson(batch.results, batch.summary)) as {
      disclaimer: string
      summary: { total: number; valid: number }
      results: Array<{ normalizedValue: string }>
    }

    expect(parsed.disclaimer).toContain("Offline structural/format validation only")
    expect(parsed.summary.total).toBe(2)
    expect(parsed.summary.valid).toBe(2)
    expect(parsed.results.map((r) => r.normalizedValue)).toEqual([
      "L17110MH1973PLC019786",
      "AAA-1234",
    ])

    const summaryText = formatResultSummary(batch.results[0]!)
    expect(summaryText).toContain("State: Maharashtra (MH)")
    expect(summaryText).toContain("Company Type: Public Limited Company (PLC)")
  })

  it("distinguishes filtered JSON exports from full-batch summaries and formats LLP/unknown records", () => {
    const batch = validateBatch("L17110MH1973PLC019786\nAAA-1234\nNOT-AN-ID-99", {
      currentYear: 2026,
    })
    const filteredJson = JSON.parse(resultsToJson([batch.results[2]!], batch.summary)) as {
      exportedCount: number
      summary?: unknown
      batchSummary?: { total: number; invalid: number }
    }

    expect(filteredJson.exportedCount).toBe(1)
    expect(filteredJson.summary).toBeUndefined()
    expect(filteredJson.batchSummary?.total).toBe(3)
    expect(filteredJson.batchSummary?.invalid).toBe(1)

    const llpSummary = formatResultSummary(batch.results[1]!)
    expect(llpSummary).toContain("Prefix: AAA")
    expect(llpSummary).toContain("Serial No.: 1234")

    const unknownSummary = formatResultSummary(batch.results[2]!)
    expect(unknownSummary).toContain("Entity Type: Unknown")
    expect(unknownSummary).toContain("[ERROR]")
  })

  it("neutralizes spreadsheet formula injection prefixes in CSV string cells", () => {
    expect(escapeCsvCell("=SUM(A1:A2)")).toBe("'=SUM(A1:A2)")
    expect(escapeCsvCell("+1+1")).toBe("'+1+1")
    expect(escapeCsvCell("-1234")).toBe("'-1234")
    expect(escapeCsvCell("@HYPERLINK(\"http://evil.example\")")).toBe(
      `"'@HYPERLINK(""http://evil.example"")"`
    )
    expect(escapeCsvCell("\t=1")).toBe("'\t=1")
    expect(escapeCsvCell("\r=1")).toBe(`"'\r=1"`)
    // Numeric values remain plain numbers
    expect(escapeCsvCell(1973)).toBe("1973")
    expect(escapeCsvCell(1)).toBe("1")
  })
})
