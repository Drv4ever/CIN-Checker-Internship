import type { ValidationResult } from "@/domain"

export type ResultFilterTab =
  | "all"
  | "valid"
  | "invalid"
  | "company"
  | "llp"
  | "duplicates"

function matchesTab(result: ValidationResult, tab: ResultFilterTab): boolean {
  switch (tab) {
    case "all":
      return true
    case "valid":
      return result.isValid
    case "invalid":
      return !result.isValid
    case "company":
      return result.entityType === "Company"
    case "llp":
      return result.entityType === "LLP"
    case "duplicates":
      return result.duplicate.isDuplicate
  }
}

function matchesQuery(result: ValidationResult, query: string): boolean {
  if (query === "valid") {
    return result.isValid
  }

  if (query === "invalid") {
    return !result.isValid
  }

  const haystack = [
    String(result.lineNumber),
    `line ${result.lineNumber}`,
    result.rawValue,
    result.normalizedValue,
    result.kind,
    result.entityType ?? "",
    result.duplicate.isDuplicate ? "duplicate" : "",
    result.cinDetails?.listingStatus ?? "",
    result.cinDetails?.stateCode ?? "",
    result.cinDetails?.stateName ?? "",
    result.cinDetails?.yearOfIncorporation?.toString() ?? "",
    result.cinDetails?.companyTypeCode ?? "",
    result.cinDetails?.companyTypeLabel ?? "",
    result.cinDetails?.industryCode ?? "",
    result.cinDetails?.registrationNumber ?? "",
    ...result.issues.map((issue) => `${issue.message} ${issue.hint ?? ""}`),
  ]
    .join(" ")
    .toLowerCase()

  return haystack.includes(query)
}

/**
 * Filters batch results by selected tab and optional case-insensitive search query.
 */
export function filterResults(
  results: ValidationResult[],
  tab: ResultFilterTab,
  searchQuery: string
): ValidationResult[] {
  const normalizedQuery = searchQuery.trim().toLowerCase()

  return results.filter((result) => {
    if (!matchesTab(result, tab)) {
      return false
    }

    if (!normalizedQuery) {
      return true
    }

    return matchesQuery(result, normalizedQuery)
  })
}
