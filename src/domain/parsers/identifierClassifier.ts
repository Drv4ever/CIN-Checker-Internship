import { ISSUE_CODES, LLPIN_NO_HYPHEN_RE, LLPIN_STRICT_RE } from "../constants"
import type { ParsedIdentifier, ValidationOptions } from "../types"
import { parseCin } from "./cinParser"
import { parseLlpin } from "./llpinParser"

function isLlpinCandidate(value: string): boolean {
  if (LLPIN_STRICT_RE.test(value) || LLPIN_NO_HYPHEN_RE.test(value)) {
    return true
  }

  const hyphenCount = (value.match(/-/g) ?? []).length
  if (hyphenCount === 1 && value.length >= 5 && value.length <= 11) {
    return true
  }

  return (
    value.length >= 7 &&
    value.length <= 9 &&
    /^[A-Z]{3}/.test(value) &&
    /\d/.test(value)
  )
}

function isCinCandidate(value: string): boolean {
  if (value.length >= 18 && value.length <= 24) {
    return true
  }

  const strippedSeparators = value.replace(/[\s-]+/g, "")
  if (
    strippedSeparators !== value &&
    strippedSeparators.length >= 18 &&
    strippedSeparators.length <= 24
  ) {
    return true
  }

  return /^[LU]/.test(value) && value.length >= 10
}

/**
 * Routes a normalized identifier to the most specific parser so invalid inputs
 * receive targeted positional diagnostics instead of generic format errors.
 */
export function classifyAndParseIdentifier(
  normalizedValue: string,
  options: ValidationOptions = {}
): ParsedIdentifier {
  if (isLlpinCandidate(normalizedValue)) {
    return parseLlpin(normalizedValue)
  }

  if (isCinCandidate(normalizedValue)) {
    return parseCin(normalizedValue, options)
  }

  return {
    kind: "UNKNOWN",
    entityType: null,
    isValid: false,
    issues: [
      {
        code: ISSUE_CODES.UNKNOWN_FORMAT,
        field: "format",
        value: normalizedValue,
        message: "Unrecognized format — does not match a CIN or LLPIN pattern.",
        hint: "Paste a 21-character CIN (e.g. L17110MH1973PLC019786) or an LLPIN (e.g. AAA-1234).",
        severity: "error",
      },
    ],
    segments: [],
    cinDetails: null,
    llpinDetails: null,
  }
}
