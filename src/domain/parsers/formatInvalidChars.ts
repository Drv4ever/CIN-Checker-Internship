/**
 * Formats unique disallowed characters into readable labels so whitespace and
 * invisible Unicode characters (e.g., zero-width spaces) remain visible in errors.
 */
export function formatInvalidCharacters(value: string, disallowedPattern: RegExp): string {
  const matches = value.match(disallowedPattern) ?? []
  const unique = Array.from(new Set(matches))

  return unique
    .map((char) => {
      if (char === " ") return "space"
      if (char === "\t") return "tab"
      if (char === "\u00A0") return "non-breaking space (U+00A0)"
      const code = char.codePointAt(0) ?? 0
      if (code < 0x20 || (code >= 0x7f && code <= 0x9f) || /[\u200B-\u200F\u2028-\u202F\uFEFF]/.test(char)) {
        return `invisible char (U+${code.toString(16).toUpperCase().padStart(4, "0")})`
      }
      return `'${char}'`
    })
    .join(", ")
}
