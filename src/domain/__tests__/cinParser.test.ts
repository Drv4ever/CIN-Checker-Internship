import { describe, expect, it } from "vitest"
import { ISSUE_CODES } from "../constants"
import { COMPANY_TYPES } from "../data/companyTypes"
import { parseCin } from "../parsers/cinParser"

const OPTS = { currentYear: 2026, minYear: 1850 }

describe("parseCin", () => {
  it("parses a valid listed public company CIN", () => {
    const result = parseCin("L17110MH1973PLC019786", OPTS)

    expect(result.isValid).toBe(true)
    expect(result.kind).toBe("CIN")
    expect(result.entityType).toBe("Company")
    expect(result.issues).toEqual([])
    expect(result.segments).toHaveLength(6)
    expect(result.cinDetails).toEqual({
      listingCode: "L",
      listingStatus: "Listed",
      industryCode: "17110",
      stateCode: "MH",
      stateName: "Maharashtra",
      yearOfIncorporation: 1973,
      companyTypeCode: "PLC",
      companyTypeLabel: "Public Limited Company",
      companyTypeCategory: "Public",
      registrationNumber: "019786",
    })
  })

  it("accepts all supported company class codes", () => {
    for (const code of Object.keys(COMPANY_TYPES)) {
      const cin = `U72200KA2020${code}123456`
      const result = parseCin(cin, OPTS)

      expect(result.isValid, `Expected class code ${code} to be valid`).toBe(true)
      expect(result.cinDetails?.companyTypeCode).toBe(code)
      expect(result.cinDetails?.companyTypeLabel).toBe(COMPANY_TYPES[code].label)
    }
  })

  it("treats historical/alias state codes and ULC alias as valid with warning notes", () => {
    const legacyState = parseCin("U85100TG2018NPL123456", OPTS)
    expect(legacyState.isValid).toBe(true)
    expect(legacyState.cinDetails?.stateName).toBe("Telangana")
    expect(legacyState.issues).toHaveLength(1)
    expect(legacyState.issues[0]).toMatchObject({
      code: ISSUE_CODES.CIN_HISTORICAL_STATE,
      severity: "warning",
    })

    const odishaLegacy = parseCin("U65999OR2012SGC015000", OPTS)
    expect(odishaLegacy.isValid).toBe(true)
    expect(odishaLegacy.cinDetails?.stateName).toBe("Odisha")
    expect(odishaLegacy.issues[0]?.code).toBe(ISSUE_CODES.CIN_HISTORICAL_STATE)

    const uttarakhandLegacy = parseCin("U72900UR2010PTC012345", OPTS)
    expect(uttarakhandLegacy.isValid).toBe(true)
    expect(uttarakhandLegacy.cinDetails?.stateName).toBe("Uttarakhand")

    const chhattisgarhAlias = parseCin("U72900CG2019PTC012345", OPTS)
    expect(chhattisgarhAlias.isValid).toBe(true)
    expect(chhattisgarhAlias.cinDetails?.stateName).toBe("Chhattisgarh")

    const ulcAlias = parseCin("U40101TN2016ULC012345", OPTS)
    expect(ulcAlias.isValid).toBe(true)
    expect(ulcAlias.issues).toHaveLength(1)
    expect(ulcAlias.issues[0]).toMatchObject({
      code: ISSUE_CODES.CIN_ALIAS_COMPANY_TYPE,
      severity: "warning",
    })
  })

  it("emits a warning note for all-zero registration numbers without failing validity", () => {
    const result = parseCin("U40101TN2016PTC000000", OPTS)
    expect(result.isValid).toBe(true)
    expect(result.issues).toHaveLength(1)
    expect(result.issues[0]).toMatchObject({
      code: ISSUE_CODES.CIN_ZERO_REG_NO,
      severity: "warning",
    })
  })

  it("enforces exact incorporation year bounds deterministically", () => {
    expect(parseCin("U72200MH1850PTC000001", OPTS).isValid).toBe(true)
    expect(parseCin("U72200MH2026PTC000001", OPTS).isValid).toBe(true)

    const tooOld = parseCin("U72200MH1849PTC000001", OPTS)
    expect(tooOld.isValid).toBe(false)
    expect(tooOld.issues[0]?.code).toBe(ISSUE_CODES.CIN_YEAR_OUT_OF_RANGE)

    const future = parseCin("U72200MH2027PTC000001", OPTS)
    expect(future.isValid).toBe(false)
    expect(future.issues[0]?.code).toBe(ISSUE_CODES.CIN_YEAR_OUT_OF_RANGE)
    expect(future.issues[0]?.message).toContain("max 2026")
  })

  it("reports every failing segment in one pass on a 21-char alphanumeric CIN", () => {
    const result = parseCin("X17A01MH19A3PLC01978A", OPTS)

    expect(result.isValid).toBe(false)
    const codes = result.issues.map((i) => i.code)
    expect(codes).toEqual([
      ISSUE_CODES.CIN_INVALID_LISTING,
      ISSUE_CODES.CIN_INVALID_INDUSTRY,
      ISSUE_CODES.CIN_INVALID_YEAR_FORMAT,
      ISSUE_CODES.CIN_INVALID_REG_NO,
    ])
    expect(result.segments).toHaveLength(6)
  })

  it("reports all 6 exact positional errors when every CIN block is wrong", () => {
    const result = parseCin("X1711AZZ2099XYZ01978A", OPTS)

    expect(result.isValid).toBe(false)
    expect(result.issues.map((i) => i.code)).toEqual([
      ISSUE_CODES.CIN_INVALID_LISTING,
      ISSUE_CODES.CIN_INVALID_INDUSTRY,
      ISSUE_CODES.CIN_UNKNOWN_STATE,
      ISSUE_CODES.CIN_YEAR_OUT_OF_RANGE,
      ISSUE_CODES.CIN_UNKNOWN_COMPANY_TYPE,
      ISSUE_CODES.CIN_INVALID_REG_NO,
    ])
    expect(result.segments.every((s) => s.status === "error")).toBe(true)
  })

  it("stops before segment slicing when length is wrong or invalid chars exist", () => {
    const tooShort = parseCin("L17110MH1973PLC01978", OPTS)
    expect(tooShort.isValid).toBe(false)
    expect(tooShort.segments).toEqual([])
    expect(tooShort.issues.map((i) => i.code)).toEqual([ISSUE_CODES.CIN_INVALID_LENGTH])
    expect(tooShort.issues[0]?.message).toContain("1 too short")

    const withSpaces = parseCin("L17110 MH 1973 PLC 019786", OPTS)
    expect(withSpaces.isValid).toBe(false)
    expect(withSpaces.segments).toEqual([])
    expect(withSpaces.issues.map((i) => i.code)).toEqual([
      ISSUE_CODES.CIN_INVALID_LENGTH,
      ISSUE_CODES.CIN_INVALID_CHARS,
    ])
    expect(withSpaces.issues[1]?.message).toContain("space")
  })
})
