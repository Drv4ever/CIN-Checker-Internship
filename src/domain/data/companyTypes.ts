import type { CompanyTypeEntry } from "../types"

/**
 * MCA company classification and ownership codes used in CIN positions 13-15.
 */
export const COMPANY_TYPES: Readonly<Record<string, CompanyTypeEntry>> = {
  PLC: {
    label: "Public Limited Company",
    description: "Public company limited by shares.",
    category: "Public",
    status: "current",
  },
  PTC: {
    label: "Private Limited Company",
    description: "Private company limited by shares.",
    category: "Private",
    status: "current",
  },
  OPC: {
    label: "One Person Company",
    description: "Private company incorporated by a single member.",
    category: "One Person",
    status: "current",
  },
  GOI: {
    label: "Government of India Company",
    description: "Central Government-owned or controlled enterprise.",
    category: "Government",
    status: "current",
  },
  SGC: {
    label: "State Government Company",
    description: "State Government-owned or controlled enterprise.",
    category: "Government",
    status: "current",
  },
  NPL: {
    label: "Not-for-Profit Company (Section 8)",
    description: "Licensed company formed for charitable or non-profit objectives.",
    category: "Non-Profit",
    status: "current",
  },
  FTC: {
    label: "Subsidiary of a Foreign Company",
    description: "Indian private subsidiary owned by a foreign corporate parent.",
    category: "Foreign Subsidiary",
    status: "current",
  },
  FLC: {
    label: "Financial / Foreign Lease Company (Public)",
    description: "Public company classified as a financial leasing or foreign-linked public entity.",
    category: "Foreign / Leasing",
    status: "current",
  },
  ULL: {
    label: "Public Unlimited Company",
    description: "Public company where members have unlimited liability.",
    category: "Unlimited",
    status: "current",
  },
  ULT: {
    label: "Private Unlimited Company",
    description: "Private company where members have unlimited liability.",
    category: "Unlimited",
    status: "current",
  },
  ULC: {
    label: "Unlimited Liability Company",
    description: "General designation for an unlimited liability company.",
    category: "Unlimited",
    status: "alias",
    note: "General alias; MCA records usually specify ULL (public) or ULT (private).",
  },
  GAP: {
    label: "General Association — Public",
    description: "Public company limited by guarantee.",
    category: "Guarantee",
    status: "current",
  },
  GAT: {
    label: "General Association — Private",
    description: "Private company limited by guarantee.",
    category: "Guarantee",
    status: "current",
  },
  PLN: {
    label: "Public Nidhi / Public Variant",
    description: "Public company variant recorded under PLN in legacy/special classifications.",
    category: "Public",
    status: "current",
  },
  PTN: {
    label: "Private Limited Variant",
    description: "Private company variant recorded under PTN in legacy/special classifications.",
    category: "Private",
    status: "current",
  },
}
