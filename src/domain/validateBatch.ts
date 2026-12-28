import { classifyAndParseIdentifier } from "./parsers/identifierClassifier"
import { normalizeLines } from "./parsers/normalize"
import type {
  BatchSummary,
  BatchValidationResponse,
  ValidationOptions,
  ValidationResult,
} from "./types"

/**
 * Parses and validates a multi-line list of CINs and LLPINs, enriching each
 * entry with duplicate-occurrence metadata and an aggregate BatchSummary.
 */
export function validateBatch(
  rawInput: string,
  options: ValidationOptions = {}
): BatchValidationResponse {
  const entries = normalizeLines(rawInput)
  const resolvedOptions: ValidationOptions = {
    currentYear: options.currentYear ?? new Date().getFullYear(),
    minYear: options.minYear,
  }

  const lineOccurrences = new Map<string, number[]>()
  for (const entry of entries) {
    const existing = lineOccurrences.get(entry.normalizedValue)
    if (existing) {
      existing.push(entry.lineNumber)
    } else {
      lineOccurrences.set(entry.normalizedValue, [entry.lineNumber])
    }
  }

  const seenCount = new Map<string, number>()
  const summary: BatchSummary = {
    total: entries.length,
    valid: 0,
    invalid: 0,
    companies: 0,
    llps: 0,
    unknown: 0,
    duplicateLines: 0,
    uniqueDuplicates: 0,
  }

  for (const lines of lineOccurrences.values()) {
    if (lines.length > 1) {
      summary.uniqueDuplicates += 1
    }
  }

  const results: ValidationResult[] = entries.map((entry) => {
    const parsed = classifyAndParseIdentifier(entry.normalizedValue, resolvedOptions)
    const allLines = lineOccurrences.get(entry.normalizedValue) ?? [entry.lineNumber]
    const occurrenceIndex = (seenCount.get(entry.normalizedValue) ?? 0) + 1
    seenCount.set(entry.normalizedValue, occurrenceIndex)

    const isDuplicate = occurrenceIndex > 1

    if (parsed.isValid) {
      summary.valid += 1
    } else {
      summary.invalid += 1
    }

    if (parsed.entityType === "Company") {
      summary.companies += 1
    } else if (parsed.entityType === "LLP") {
      summary.llps += 1
    } else {
      summary.unknown += 1
    }

    if (isDuplicate) {
      summary.duplicateLines += 1
    }

    return {
      ...parsed,
      id: `${entry.lineNumber}-${entry.normalizedValue}`,
      lineNumber: entry.lineNumber,
      rawValue: entry.rawValue,
      normalizedValue: entry.normalizedValue,
      wasNormalized: entry.wasNormalized,
      duplicate: {
        isDuplicate,
        occurrenceIndex,
        firstSeenLine: allLines[0],
        allLines,
      },
    }
  })

  return { results, summary }
}
