export type IdentifierKind = "CIN" | "LLPIN" | "UNKNOWN"
export type EntityType = "Company" | "LLP"
export type IssueSeverity = "error" | "warning"

export type IssueField =
  | "format"
  | "length"
  | "listing"
  | "industry"
  | "state"
  | "year"
  | "companyType"
  | "registrationNumber"
  | "prefix"
  | "separator"
  | "serial"

export interface ValidationIssue {
  code: string
  field: IssueField
  position?: string
  value?: string
  message: string
  hint?: string
  severity: IssueSeverity
}

export interface SegmentInfo {
  label: string
  position: string
  value: string
  decoded: string
  status: "valid" | "warning" | "error"
}

export interface CinDetails {
  listingCode: string
  listingStatus: "Listed" | "Unlisted" | null
  industryCode: string
  stateCode: string
  stateName: string | null
  yearOfIncorporation: number | null
  companyTypeCode: string
  companyTypeLabel: string | null
  companyTypeCategory: string | null
  registrationNumber: string
}

export interface LlpinDetails {
  prefix: string
  serialNumber: string
}

export interface DuplicateInfo {
  isDuplicate: boolean
  occurrenceIndex: number
  firstSeenLine: number
  allLines: number[]
}

export interface NormalizedLine {
  lineNumber: number
  rawValue: string
  normalizedValue: string
  wasNormalized: boolean
}

export interface ParsedIdentifier {
  kind: IdentifierKind
  entityType: EntityType | null
  isValid: boolean
  issues: ValidationIssue[]
  segments: SegmentInfo[]
  cinDetails: CinDetails | null
  llpinDetails: LlpinDetails | null
}

export interface ValidationResult extends ParsedIdentifier {
  id: string
  lineNumber: number
  rawValue: string
  normalizedValue: string
  wasNormalized: boolean
  duplicate: DuplicateInfo
}

export interface BatchSummary {
  total: number
  valid: number
  invalid: number
  companies: number
  llps: number
  unknown: number
  duplicateLines: number
  uniqueDuplicates: number
}

export interface BatchValidationResponse {
  results: ValidationResult[]
  summary: BatchSummary
}

export interface ValidationOptions {
  currentYear?: number
  minYear?: number
}

export interface StateCodeEntry {
  name: string
  status: "current" | "historical" | "alias"
  note?: string
}

export interface CompanyTypeEntry {
  label: string
  description: string
  category:
    | "Public"
    | "Private"
    | "One Person"
    | "Government"
    | "Non-Profit"
    | "Foreign Subsidiary"
    | "Foreign / Leasing"
    | "Unlimited"
    | "Guarantee"
  status: "current" | "alias"
  note?: string
}
