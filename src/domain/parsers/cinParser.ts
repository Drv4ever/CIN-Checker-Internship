import {
  ALPHA_2_RE,
  ALPHA_3_RE,
  ALPHA_NUMERIC_RE,
  CIN_LENGTH,
  DIGITS_4_RE,
  DIGITS_5_RE,
  DIGITS_6_RE,
  ISSUE_CODES,
  LISTING_STATUS_MAP,
  MIN_INCORPORATION_YEAR,
} from "../constants"
import { COMPANY_TYPES } from "../data/companyTypes"
import { STATE_CODES } from "../data/stateCodes"
import { formatInvalidCharacters } from "./formatInvalidChars"
import type {
  CinDetails,
  ParsedIdentifier,
  SegmentInfo,
  ValidationIssue,
  ValidationOptions,
} from "../types"

/**
 * Validates and decodes a 21-character Indian Corporate Identity Number (CIN).
 * Gate checks (length and alphanumeric charset) run first to avoid misleading
 * cascading segment errors caused by misaligned positions.
 */
export function parseCin(
  normalizedValue: string,
  options: ValidationOptions = {}
): ParsedIdentifier {
  const currentYear = options.currentYear ?? new Date().getFullYear()
  const minYear = options.minYear ?? MIN_INCORPORATION_YEAR
  const issues: ValidationIssue[] = []

  const hasInvalidLength = normalizedValue.length !== CIN_LENGTH
  const hasInvalidChars = !ALPHA_NUMERIC_RE.test(normalizedValue)

  if (hasInvalidLength || hasInvalidChars) {
    if (hasInvalidLength) {
      const delta = normalizedValue.length - CIN_LENGTH
      const comparison = delta < 0 ? `${Math.abs(delta)} too short` : `${delta} too long`
      issues.push({
        code: ISSUE_CODES.CIN_INVALID_LENGTH,
        field: "length",
        value: String(normalizedValue.length),
        message: `Expected ${CIN_LENGTH} characters for a CIN, got ${normalizedValue.length} (${comparison}).`,
        hint: "A valid CIN follows the 21-character pattern like L17110MH1973PLC019786.",
        severity: "error",
      })
    }

    if (hasInvalidChars) {
      const invalidChars = formatInvalidCharacters(normalizedValue, /[^A-Z0-9]/g)
      issues.push({
        code: ISSUE_CODES.CIN_INVALID_CHARS,
        field: "format",
        value: invalidChars,
        message: `CIN contains invalid characters: ${invalidChars}.`,
        hint: "Use only letters (A-Z) and digits (0-9) with no internal spaces or hyphens.",
        severity: "error",
      })
    }

    return {
      kind: "CIN",
      entityType: "Company",
      isValid: false,
      issues,
      segments: [],
      cinDetails: null,
      llpinDetails: null,
    }
  }

  const listingCode = normalizedValue.slice(0, 1)
  const industryCode = normalizedValue.slice(1, 6)
  const stateCode = normalizedValue.slice(6, 8)
  const yearStr = normalizedValue.slice(8, 12)
  const companyTypeCode = normalizedValue.slice(12, 15)
  const registrationNumber = normalizedValue.slice(15, 21)

  const segments: SegmentInfo[] = []

  // 1. Listing Status (position 1)
  let listingStatus: CinDetails["listingStatus"] = null
  if (listingCode === "L" || listingCode === "U") {
    listingStatus = LISTING_STATUS_MAP[listingCode]
    segments.push({
      label: "Listing Status",
      position: "1",
      value: listingCode,
      decoded: listingStatus,
      status: "valid",
    })
  } else {
    issues.push({
      code: ISSUE_CODES.CIN_INVALID_LISTING,
      field: "listing",
      position: "1",
      value: listingCode,
      message: `Listing status '${listingCode}' at position 1 must be 'L' (Listed) or 'U' (Unlisted).`,
      hint: "Replace position 1 with 'L' for listed companies or 'U' for unlisted companies.",
      severity: "error",
    })
    segments.push({
      label: "Listing Status",
      position: "1",
      value: listingCode,
      decoded: "Invalid (expected L or U)",
      status: "error",
    })
  }

  // 2. Industry / NIC Code (positions 2-6)
  if (DIGITS_5_RE.test(industryCode)) {
    segments.push({
      label: "Industry (NIC) Code",
      position: "2-6",
      value: industryCode,
      decoded: `NIC activity code ${industryCode}`,
      status: "valid",
    })
  } else {
    issues.push({
      code: ISSUE_CODES.CIN_INVALID_INDUSTRY,
      field: "industry",
      position: "2-6",
      value: industryCode,
      message: `Industry code '${industryCode}' at positions 2-6 must be 5 digits.`,
      hint: "Enter the 5-digit numeric NIC economic activity code.",
      severity: "error",
    })
    segments.push({
      label: "Industry (NIC) Code",
      position: "2-6",
      value: industryCode,
      decoded: "Invalid (expected 5 digits)",
      status: "error",
    })
  }

  // 3. State / UT Code (positions 7-8)
  let stateName: string | null = null
  if (!ALPHA_2_RE.test(stateCode)) {
    issues.push({
      code: ISSUE_CODES.CIN_INVALID_STATE_FORMAT,
      field: "state",
      position: "7-8",
      value: stateCode,
      message: `State code '${stateCode}' at positions 7-8 must be 2 letters.`,
      hint: "Use a valid 2-letter MCA state/UT code such as MH, DL, KA, TN, or GJ.",
      severity: "error",
    })
    segments.push({
      label: "State / UT Code",
      position: "7-8",
      value: stateCode,
      decoded: "Invalid (expected 2 letters)",
      status: "error",
    })
  } else {
    const stateEntry = Object.hasOwn(STATE_CODES, stateCode)
      ? STATE_CODES[stateCode]
      : undefined
    if (!stateEntry) {
      issues.push({
        code: ISSUE_CODES.CIN_UNKNOWN_STATE,
        field: "state",
        position: "7-8",
        value: stateCode,
        message: `Unknown MCA state/UT code '${stateCode}' at positions 7-8.`,
        hint: "Verify the Registrar of Companies state code (e.g., MH, DL, KA, TS, OD).",
        severity: "error",
      })
      segments.push({
        label: "State / UT Code",
        position: "7-8",
        value: stateCode,
        decoded: "Unknown state/UT code",
        status: "error",
      })
    } else {
      stateName = stateEntry.name
      if (stateEntry.status !== "current") {
        issues.push({
          code: ISSUE_CODES.CIN_HISTORICAL_STATE,
          field: "state",
          position: "7-8",
          value: stateCode,
          message: `'${stateCode}' is a ${stateEntry.status} code for ${stateEntry.name}.`,
          hint: stateEntry.note,
          severity: "warning",
        })
      }
      segments.push({
        label: "State / UT Code",
        position: "7-8",
        value: stateCode,
        decoded: stateEntry.name,
        status: stateEntry.status === "current" ? "valid" : "warning",
      })
    }
  }

  // 4. Year of Incorporation (positions 9-12)
  let yearOfIncorporation: number | null = null
  if (!DIGITS_4_RE.test(yearStr)) {
    issues.push({
      code: ISSUE_CODES.CIN_INVALID_YEAR_FORMAT,
      field: "year",
      position: "9-12",
      value: yearStr,
      message: `Incorporation year '${yearStr}' at positions 9-12 must be a 4-digit year.`,
      hint: `Enter a numeric year between ${minYear} and ${currentYear}.`,
      severity: "error",
    })
    segments.push({
      label: "Year of Incorporation",
      position: "9-12",
      value: yearStr,
      decoded: "Invalid (expected 4 digits)",
      status: "error",
    })
  } else {
    const parsedYear = Number.parseInt(yearStr, 10)
    if (parsedYear < minYear || parsedYear > currentYear) {
      const reason =
        parsedYear > currentYear
          ? `is in the future (max ${currentYear})`
          : `is earlier than ${minYear}`
      issues.push({
        code: ISSUE_CODES.CIN_YEAR_OUT_OF_RANGE,
        field: "year",
        position: "9-12",
        value: yearStr,
        message: `Incorporation year '${yearStr}' at positions 9-12 ${reason}.`,
        hint: `Expected a year between ${minYear} and ${currentYear}.`,
        severity: "error",
      })
      segments.push({
        label: "Year of Incorporation",
        position: "9-12",
        value: yearStr,
        decoded: `Out of range (${minYear}-${currentYear})`,
        status: "error",
      })
    } else {
      yearOfIncorporation = parsedYear
      segments.push({
        label: "Year of Incorporation",
        position: "9-12",
        value: yearStr,
        decoded: `Incorporated in ${parsedYear}`,
        status: "valid",
      })
    }
  }

  // 5. Company Type / Ownership Code (positions 13-15)
  let companyTypeLabel: string | null = null
  let companyTypeCategory: string | null = null
  if (!ALPHA_3_RE.test(companyTypeCode)) {
    issues.push({
      code: ISSUE_CODES.CIN_INVALID_COMPANY_TYPE_FORMAT,
      field: "companyType",
      position: "13-15",
      value: companyTypeCode,
      message: `Company type code '${companyTypeCode}' at positions 13-15 must be 3 letters.`,
      hint: "Use a valid MCA class code such as PLC, PTC, OPC, GOI, SGC, NPL, or FTC.",
      severity: "error",
    })
    segments.push({
      label: "Company Type",
      position: "13-15",
      value: companyTypeCode,
      decoded: "Invalid (expected 3 letters)",
      status: "error",
    })
  } else {
    const classEntry = Object.hasOwn(COMPANY_TYPES, companyTypeCode)
      ? COMPANY_TYPES[companyTypeCode]
      : undefined
    if (!classEntry) {
      issues.push({
        code: ISSUE_CODES.CIN_UNKNOWN_COMPANY_TYPE,
        field: "companyType",
        position: "13-15",
        value: companyTypeCode,
        message: `Unknown company type code '${companyTypeCode}' at positions 13-15.`,
        hint: "Expected a recognized MCA code such as PLC, PTC, OPC, GOI, SGC, NPL, FTC, FLC, ULL, ULT, ULC, GAP, GAT, PLN, or PTN.",
        severity: "error",
      })
      segments.push({
        label: "Company Type",
        position: "13-15",
        value: companyTypeCode,
        decoded: "Unknown company class code",
        status: "error",
      })
    } else {
      companyTypeLabel = classEntry.label
      companyTypeCategory = classEntry.category
      if (classEntry.status === "alias") {
        issues.push({
          code: ISSUE_CODES.CIN_ALIAS_COMPANY_TYPE,
          field: "companyType",
          position: "13-15",
          value: companyTypeCode,
          message: `'${companyTypeCode}' is a general alias (${classEntry.label}).`,
          hint: classEntry.note,
          severity: "warning",
        })
      }
      segments.push({
        label: "Company Type",
        position: "13-15",
        value: companyTypeCode,
        decoded: classEntry.label,
        status: classEntry.status === "current" ? "valid" : "warning",
      })
    }
  }

  // 6. ROC Registration Number (positions 16-21)
  if (!DIGITS_6_RE.test(registrationNumber)) {
    issues.push({
      code: ISSUE_CODES.CIN_INVALID_REG_NO,
      field: "registrationNumber",
      position: "16-21",
      value: registrationNumber,
      message: `Registration number '${registrationNumber}' at positions 16-21 must be 6 digits.`,
      hint: "Enter the 6-digit sequential ROC registration number (with leading zeros if needed).",
      severity: "error",
    })
    segments.push({
      label: "Registration Number",
      position: "16-21",
      value: registrationNumber,
      decoded: "Invalid (expected 6 digits)",
      status: "error",
    })
  } else if (registrationNumber === "000000") {
    issues.push({
      code: ISSUE_CODES.CIN_ZERO_REG_NO,
      field: "registrationNumber",
      position: "16-21",
      value: registrationNumber,
      message: "Registration number '000000' is all zeros — double-check against MCA records.",
      hint: "Structural format is valid, though real ROC serial numbers rarely consist solely of zeros.",
      severity: "warning",
    })
    segments.push({
      label: "Registration Number",
      position: "16-21",
      value: registrationNumber,
      decoded: "Serial #000000 (verify)",
      status: "warning",
    })
  } else {
    segments.push({
      label: "Registration Number",
      position: "16-21",
      value: registrationNumber,
      decoded: `ROC serial #${registrationNumber}`,
      status: "valid",
    })
  }

  const isValid = issues.every((issue) => issue.severity !== "error")

  return {
    kind: "CIN",
    entityType: "Company",
    isValid,
    issues,
    segments,
    cinDetails: {
      listingCode,
      listingStatus,
      industryCode,
      stateCode,
      stateName,
      yearOfIncorporation,
      companyTypeCode,
      companyTypeLabel,
      companyTypeCategory,
      registrationNumber,
    },
    llpinDetails: null,
  }
}
