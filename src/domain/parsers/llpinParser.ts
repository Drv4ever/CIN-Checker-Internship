import {
  ALPHA_3_RE,
  DIGITS_4_RE,
  ISSUE_CODES,
  LLPIN_LENGTH,
  LLPIN_NO_HYPHEN_RE,
  LLPIN_STRICT_RE,
} from "../constants"
import type { ParsedIdentifier, SegmentInfo, ValidationIssue } from "../types"
import { formatInvalidCharacters } from "./formatInvalidChars"

/**
 * Validates an Indian LLPIN matching AAA-1234 (3 letters, mandatory hyphen, 4 digits).
 */
export function parseLlpin(normalizedValue: string): ParsedIdentifier {
  if (LLPIN_STRICT_RE.test(normalizedValue)) {
    const prefix = normalizedValue.slice(0, 3)
    const serialNumber = normalizedValue.slice(4, 8)
    const segments: SegmentInfo[] = [
      {
        label: "Alpha Prefix",
        position: "1-3",
        value: prefix,
        decoded: `LLP series '${prefix}'`,
        status: "valid",
      },
      {
        label: "Separator",
        position: "4",
        value: "-",
        decoded: "Mandatory hyphen",
        status: "valid",
      },
      {
        label: "Serial Number",
        position: "5-8",
        value: serialNumber,
        decoded: `Sequential serial #${serialNumber}`,
        status: "valid",
      },
    ]

    return {
      kind: "LLPIN",
      entityType: "LLP",
      isValid: true,
      issues: [],
      segments,
      cinDetails: null,
      llpinDetails: { prefix, serialNumber },
    }
  }

  if (LLPIN_NO_HYPHEN_RE.test(normalizedValue)) {
    const prefix = normalizedValue.slice(0, 3)
    const serialNumber = normalizedValue.slice(3, 7)
    return {
      kind: "LLPIN",
      entityType: "LLP",
      isValid: false,
      issues: [
        {
          code: ISSUE_CODES.LLPIN_MISSING_HYPHEN,
          field: "separator",
          position: "4",
          value: normalizedValue,
          message: "LLPIN is missing the mandatory hyphen separator.",
          hint: `Did you mean ${prefix}-${serialNumber}?`,
          severity: "error",
        },
      ],
      segments: [
        {
          label: "Alpha Prefix",
          position: "1-3",
          value: prefix,
          decoded: `LLP series '${prefix}'`,
          status: "valid",
        },
        {
          label: "Separator",
          position: "4",
          value: "∅",
          decoded: "Missing mandatory hyphen (-)",
          status: "error",
        },
        {
          label: "Serial Number",
          position: "5-8",
          value: serialNumber,
          decoded: `Sequential serial #${serialNumber}`,
          status: "valid",
        },
      ],
      cinDetails: null,
      llpinDetails: null,
    }
  }

  const issues: ValidationIssue[] = []
  const segments: SegmentInfo[] = []
  const hasInvalidChars = /[^A-Z0-9-]/.test(normalizedValue)

  if (hasInvalidChars) {
    const invalid = formatInvalidCharacters(normalizedValue, /[^A-Z0-9-]/g)
    issues.push({
      code: ISSUE_CODES.LLPIN_INVALID_CHARS,
      field: "format",
      value: invalid,
      message: `LLPIN contains invalid characters: ${invalid}.`,
      hint: "Use only uppercase letters (A-Z), digits (0-9), and a single hyphen (-).",
      severity: "error",
    })
  }

  const hyphenParts = normalizedValue.split("-")
  if (hyphenParts.length > 2) {
    issues.push({
      code: ISSUE_CODES.LLPIN_INVALID_SEPARATOR,
      field: "separator",
      value: String(hyphenParts.length - 1),
      message: `Expected exactly one hyphen ('-'), found ${hyphenParts.length - 1}.`,
      hint: "A valid LLPIN has a single hyphen at position 4 (e.g. AAA-1234).",
      severity: "error",
    })
  }

  if (hyphenParts.length === 2) {
    const [prefixPart, serialPart] = hyphenParts
    if (normalizedValue.length !== LLPIN_LENGTH) {
      issues.push({
        code: ISSUE_CODES.LLPIN_INVALID_LENGTH,
        field: "length",
        value: String(normalizedValue.length),
        message: `Expected ${LLPIN_LENGTH} characters for an LLPIN (including hyphen), got ${normalizedValue.length}.`,
        hint: "A valid LLPIN follows the format AAA-1234 (3 letters, hyphen, 4 digits).",
        severity: "error",
      })
    }

    const isPrefixValid = ALPHA_3_RE.test(prefixPart)
    const isSerialValid = DIGITS_4_RE.test(serialPart)

    if (!isPrefixValid) {
      issues.push({
        code: ISSUE_CODES.LLPIN_INVALID_PREFIX,
        field: "prefix",
        value: prefixPart,
        message: `Prefix '${prefixPart}' before the hyphen must be exactly 3 letters (A-Z).`,
        hint: "Expected 3 letters before the hyphen, e.g. AAA-1234.",
        severity: "error",
      })
    }

    if (prefixPart.length !== 3 && normalizedValue.length === LLPIN_LENGTH) {
      issues.push({
        code: ISSUE_CODES.LLPIN_INVALID_SEPARATOR,
        field: "separator",
        position: "4",
        value: "-",
        message: `Hyphen must appear at position 4 (found at position ${prefixPart.length + 1}).`,
        hint: "Use format AAA-1234 with 3 letters before the hyphen and 4 digits after.",
        severity: "error",
      })
    }

    if (!isSerialValid) {
      issues.push({
        code: ISSUE_CODES.LLPIN_INVALID_SERIAL,
        field: "serial",
        value: serialPart,
        message: `Serial '${serialPart}' after the hyphen must be exactly 4 digits (0-9).`,
        hint: "Expected 4 digits after the hyphen, e.g. AAA-1234.",
        severity: "error",
      })
    }

    segments.push(
      {
        label: "Alpha Prefix",
        position: "1-3",
        value: prefixPart || "∅",
        decoded: isPrefixValid ? `LLP series '${prefixPart}'` : "Invalid (expected 3 letters)",
        status: isPrefixValid ? "valid" : "error",
      },
      {
        label: "Separator",
        position: "4",
        value: "-",
        decoded:
          prefixPart.length === 3 ? "Mandatory hyphen" : `Misplaced (pos ${prefixPart.length + 1})`,
        status: prefixPart.length === 3 ? "valid" : "error",
      },
      {
        label: "Serial Number",
        position: "5-8",
        value: serialPart || "∅",
        decoded: isSerialValid ? `Sequential serial #${serialPart}` : "Invalid (expected 4 digits)",
        status: isSerialValid ? "valid" : "error",
      }
    )
  } else if (hyphenParts.length === 1 && normalizedValue.length === LLPIN_LENGTH) {
    const prefix = normalizedValue.slice(0, 3)
    const separator = normalizedValue.slice(3, 4)
    const serial = normalizedValue.slice(4, 8)

    if (ALPHA_3_RE.test(prefix)) {
      segments.push({
        label: "Alpha Prefix",
        position: "1-3",
        value: prefix,
        decoded: `LLP series '${prefix}'`,
        status: "valid",
      })
    } else {
      issues.push({
        code: ISSUE_CODES.LLPIN_INVALID_PREFIX,
        field: "prefix",
        position: "1-3",
        value: prefix,
        message: `LLPIN prefix '${prefix}' at positions 1-3 must be 3 letters (A-Z).`,
        hint: "Replace the first 3 characters with letters.",
        severity: "error",
      })
      segments.push({
        label: "Alpha Prefix",
        position: "1-3",
        value: prefix,
        decoded: "Invalid (expected 3 letters)",
        status: "error",
      })
    }

    if (separator === "-") {
      segments.push({
        label: "Separator",
        position: "4",
        value: separator,
        decoded: "Mandatory hyphen",
        status: "valid",
      })
    } else {
      issues.push({
        code: ISSUE_CODES.LLPIN_INVALID_SEPARATOR,
        field: "separator",
        position: "4",
        value: separator,
        message: `Character '${separator}' at position 4 must be a hyphen ('-').`,
        hint: "Use format AAA-1234 with a hyphen at position 4.",
        severity: "error",
      })
      segments.push({
        label: "Separator",
        position: "4",
        value: separator,
        decoded: "Invalid (expected '-')",
        status: "error",
      })
    }

    if (DIGITS_4_RE.test(serial)) {
      segments.push({
        label: "Serial Number",
        position: "5-8",
        value: serial,
        decoded: `Sequential serial #${serial}`,
        status: "valid",
      })
    } else {
      issues.push({
        code: ISSUE_CODES.LLPIN_INVALID_SERIAL,
        field: "serial",
        position: "5-8",
        value: serial,
        message: `LLPIN serial '${serial}' at positions 5-8 must be 4 digits (0-9).`,
        hint: "Replace the last 4 characters with digits.",
        severity: "error",
      })
      segments.push({
        label: "Serial Number",
        position: "5-8",
        value: serial,
        decoded: "Invalid (expected 4 digits)",
        status: "error",
      })
    }
  } else {
    if (normalizedValue.length !== LLPIN_LENGTH) {
      issues.push({
        code: ISSUE_CODES.LLPIN_INVALID_LENGTH,
        field: "length",
        value: String(normalizedValue.length),
        message: `Expected ${LLPIN_LENGTH} characters for an LLPIN (including hyphen), got ${normalizedValue.length}.`,
        hint: "A valid LLPIN follows the format AAA-1234 (3 letters, hyphen, 4 digits).",
        severity: "error",
      })
    }
  }

  return {
    kind: "LLPIN",
    entityType: "LLP",
    isValid: false,
    issues,
    segments,
    cinDetails: null,
    llpinDetails: null,
  }
}
