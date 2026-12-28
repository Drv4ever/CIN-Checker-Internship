import type { NormalizedLine } from "../types"

/**
 * Splits multi-line pasted text into non-empty trimmed uppercase entries while
 * preserving each entry's original 1-based line number.
 */
export function normalizeLines(input: string): NormalizedLine[] {
  if (!input) {
    return []
  }

  const lines = input.split(/\r?\n/)
  const normalized: NormalizedLine[] = []

  for (let index = 0; index < lines.length; index += 1) {
    const rawLine = lines[index]
    const trimmed = rawLine.trim()
    if (trimmed.length === 0) {
      continue
    }

    const normalizedValue = trimmed.toUpperCase()
    normalized.push({
      lineNumber: index + 1,
      rawValue: rawLine,
      normalizedValue,
      wasNormalized: rawLine !== normalizedValue,
    })
  }

  return normalized
}
