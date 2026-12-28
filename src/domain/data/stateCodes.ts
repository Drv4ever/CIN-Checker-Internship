import type { StateCodeEntry } from "../types"

/**
 * MCA Registrar of Companies (ROC) jurisdiction codes used in CIN positions 7-8.
 * Historical and alternate codes remain valid because legacy entities retain their original CINs.
 */
export const STATE_CODES: Readonly<Record<string, StateCodeEntry>> = {
  AN: { name: "Andaman and Nicobar Islands", status: "current" },
  AP: { name: "Andhra Pradesh", status: "current" },
  AR: { name: "Arunachal Pradesh", status: "current" },
  AS: { name: "Assam", status: "current" },
  BR: { name: "Bihar", status: "current" },
  CG: {
    name: "Chhattisgarh",
    status: "alias",
    note: "Alternate code for Chhattisgarh; CT is also commonly used in MCA records.",
  },
  CH: { name: "Chandigarh", status: "current" },
  CT: { name: "Chhattisgarh", status: "current" },
  DD: {
    name: "Daman and Diu",
    status: "historical",
    note: "Historical code; merged into Dadra and Nagar Haveli and Daman and Diu (DN) in 2020.",
  },
  DL: { name: "Delhi", status: "current" },
  DN: {
    name: "Dadra and Nagar Haveli and Daman and Diu",
    status: "current",
  },
  GA: { name: "Goa", status: "current" },
  GJ: { name: "Gujarat", status: "current" },
  HP: { name: "Himachal Pradesh", status: "current" },
  HR: { name: "Haryana", status: "current" },
  JH: { name: "Jharkhand", status: "current" },
  JK: { name: "Jammu and Kashmir", status: "current" },
  KA: { name: "Karnataka", status: "current" },
  KL: { name: "Kerala", status: "current" },
  LA: { name: "Ladakh", status: "current" },
  LD: { name: "Lakshadweep", status: "current" },
  MH: { name: "Maharashtra", status: "current" },
  ML: { name: "Meghalaya", status: "current" },
  MN: { name: "Manipur", status: "current" },
  MP: { name: "Madhya Pradesh", status: "current" },
  MZ: { name: "Mizoram", status: "current" },
  NL: { name: "Nagaland", status: "current" },
  OD: { name: "Odisha", status: "current" },
  OR: {
    name: "Odisha",
    status: "historical",
    note: "Historical code for Odisha; newer registrations use OD.",
  },
  PB: { name: "Punjab", status: "current" },
  PY: { name: "Puducherry", status: "current" },
  RJ: { name: "Rajasthan", status: "current" },
  SK: { name: "Sikkim", status: "current" },
  TG: {
    name: "Telangana",
    status: "historical",
    note: "Earlier post-bifurcation code for Telangana; newer registrations use TS.",
  },
  TN: { name: "Tamil Nadu", status: "current" },
  TR: { name: "Tripura", status: "current" },
  TS: { name: "Telangana", status: "current" },
  UP: { name: "Uttar Pradesh", status: "current" },
  UR: {
    name: "Uttarakhand",
    status: "historical",
    note: "Historical code for Uttarakhand; newer registrations use UT.",
  },
  UT: { name: "Uttarakhand", status: "current" },
  WB: { name: "West Bengal", status: "current" },
}
