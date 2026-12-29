import type { BatchSummary, ValidationResult } from "@/domain"

const CSV_HEADERS = [
  "Line",
  "Input",
  "Normalized",
  "Kind",
  "Valid",
  "Entity Type",
  "Listing Status",
  "State Code",
  "State",
  "Year of Incorporation",
  "Company Type Code",
  "Company Type",
  "Industry (NIC) Code",
  "Registration Number",
  "Duplicate",
  "Duplicate Of Line",
  "Errors",
  "Warnings",
] as const

const CSV_FORMULA_PREFIX_RE = /^[=+\-@\t\r]/

/**
 * Escapes a single cell value according to RFC 4180 CSV rules and neutralizes
 * spreadsheet formula injection (OWASP) on string values starting with =, +, -, @, tab, or CR.
 */
export function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) {
    return ""
  }

  let stringValue = String(value)
  if (typeof value === "string" && CSV_FORMULA_PREFIX_RE.test(stringValue)) {
    stringValue = `'${stringValue}`
  }

  if (/[",\r\n]/.test(stringValue)) {
    return `"${stringValue.replace(/"/g, '""')}"`
  }
  return stringValue
}

function formatIssueList(result: ValidationResult, severity: "error" | "warning"): string {
  return result.issues
    .filter((issue) => issue.severity === severity)
    .map((issue) => (issue.hint ? `${issue.message} (${issue.hint})` : issue.message))
    .join("; ")
}

/**
 * Serializes validation results to an RFC 4180 compliant CSV string.
 */
export function resultsToCsv(results: ValidationResult[]): string {
  const headerLine = CSV_HEADERS.map((header) => escapeCsvCell(header)).join(",")
  const rows = results.map((result) => {
    const cin = result.cinDetails
    const cells = [
      result.lineNumber,
      result.rawValue,
      result.normalizedValue,
      result.kind,
      result.isValid ? "Valid" : "Invalid",
      result.entityType ?? "",
      result.kind === "LLPIN" ? "N/A" : (cin?.listingStatus ?? ""),
      cin?.stateCode ?? "",
      result.kind === "LLPIN" ? "N/A" : (cin?.stateName ?? ""),
      result.kind === "LLPIN" ? "N/A" : (cin?.yearOfIncorporation ?? ""),
      cin?.companyTypeCode ?? "",
      result.kind === "LLPIN"
        ? "Limited Liability Partnership"
        : (cin?.companyTypeLabel ?? ""),
      cin?.industryCode ?? "",
      cin?.registrationNumber ?? result.llpinDetails?.serialNumber ?? "",
      result.duplicate.isDuplicate ? "Yes" : "No",
      result.duplicate.isDuplicate ? result.duplicate.firstSeenLine : "",
      formatIssueList(result, "error"),
      formatIssueList(result, "warning"),
    ]
    return cells.map((cell) => escapeCsvCell(cell)).join(",")
  })

  return [headerLine, ...rows].join("\r\n")
}

/**
 * Serializes batch results and summary metadata into formatted JSON.
 */
export function resultsToJson(results: ValidationResult[], summary?: BatchSummary): string {
  const isFiltered = summary !== undefined && results.length !== summary.total

  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      disclaimer:
        "Offline structural/format validation only. Does not confirm live MCA registration status.",
      exportedCount: results.length,
      ...(summary
        ? isFiltered
          ? { batchSummary: summary }
          : { summary }
        : {}),
      results,
    },
    null,
    2
  )
}

/**
 * Produces a concise human-readable summary for a single validation result.
 */
export function formatResultSummary(result: ValidationResult): string {
  const lines: string[] = [
    `Line ${result.lineNumber}: ${result.normalizedValue}`,
    `Status: ${result.isValid ? "Valid" : "Invalid"} (${result.kind})`,
    `Entity Type: ${result.entityType ?? "Unknown"}`,
  ]

  if (result.cinDetails) {
    lines.push(`Listing: ${result.cinDetails.listingStatus ?? "Invalid"}`)
    lines.push(
      `State: ${result.cinDetails.stateName ?? "Unknown"} (${result.cinDetails.stateCode})`
    )
    lines.push(`Year: ${result.cinDetails.yearOfIncorporation ?? "Invalid"}`)
    lines.push(
      `Company Type: ${result.cinDetails.companyTypeLabel ?? "Unknown"} (${result.cinDetails.companyTypeCode})`
    )
    lines.push(`NIC Code: ${result.cinDetails.industryCode}`)
    lines.push(`Registration No.: ${result.cinDetails.registrationNumber}`)
  } else if (result.llpinDetails) {
    lines.push(`Prefix: ${result.llpinDetails.prefix}`)
    lines.push(`Serial No.: ${result.llpinDetails.serialNumber}`)
  }

  if (result.duplicate.isDuplicate) {
    lines.push(`Duplicate: Yes (first seen on line ${result.duplicate.firstSeenLine})`)
  }

  if (result.issues.length > 0) {
    lines.push("Notes & Issues:")
    for (const issue of result.issues) {
      lines.push(`- [${issue.severity.toUpperCase()}] ${issue.message}`)
    }
  }

  return lines.join("\n")
}

/**
 * Triggers a client-side file download using a temporary Blob URL.
 */
export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  // Defer revocation so slower browsers finish reading the Blob before invalidation.
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
