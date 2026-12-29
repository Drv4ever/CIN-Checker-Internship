import { fireEvent, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import App from "@/App"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { MAX_BATCH_LINES } from "@/domain"

function renderApp() {
  return render(
    <ThemeProvider defaultTheme="light" disableTransitionOnChange>
      <TooltipProvider>
        <App />
        <Toaster />
      </TooltipProvider>
    </ThemeProvider>
  )
}

function getSummaryCardValue(label: RegExp): string | null {
  const summary = screen.getByRole("region", { name: /Validation summary/i })
  const titleEl = within(summary).getByText(label)
  const card = titleEl.closest("[data-slot='card']")
  const valueEl = card?.querySelector("[data-slot='card-content'] p")
  return valueEl?.textContent ?? null
}

describe("CIN & LLPIN Checker App integration", () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.classList.remove("dark", "light")
  })

  it("renders initial empty state with format guidance and offline disclaimer", () => {
    renderApp()

    expect(screen.getByRole("heading", { name: /CIN & LLPIN Checker/i })).toBeInTheDocument()
    expect(screen.getByText(/Ready to validate your list/i)).toBeInTheDocument()
    expect(screen.getByText(/Offline structural validation only/i)).toBeInTheDocument()
  })

  it(
    "loads sample data, checks batch, filters by tab and search, and inspects a row",
    async () => {
      const user = userEvent.setup()
      renderApp()

      await user.click(screen.getByRole("button", { name: /Load sample/i }))
      expect(screen.getByText("15 lines")).toBeInTheDocument()

      await user.click(screen.getByRole("button", { name: /Check identifiers/i }))

      expect(getSummaryCardValue(/^Total Checked$/i)).toBe("15")
      expect(getSummaryCardValue(/^Valid$/i)).toBe("11")
      expect(getSummaryCardValue(/^Invalid$/i)).toBe("4")
      expect(getSummaryCardValue(/^Duplicates$/i)).toBe("1")

      // Filter to Invalid tab
      await user.click(screen.getByRole("tab", { name: /Invalid/i }))
      expect(screen.getByText("X17110ZZ2099XYZ01978A")).toBeInTheDocument()
      expect(screen.getByText("AAA1234")).toBeInTheDocument()
      expect(screen.queryByText("AAA-1234")).not.toBeInTheDocument()

      // Open segment breakdown Sheet for multi-error CIN
      await user.click(
        screen.getByRole("button", { name: /Inspect X17110ZZ2099XYZ01978A/i })
      )
      const dialog = await screen.findByRole("dialog")
      expect(within(dialog).getByText(/Segment Breakdown/i)).toBeInTheDocument()
      expect(
        within(dialog).getByText(/Listing status 'X' at position 1 must be 'L'/i)
      ).toBeInTheDocument()
      expect(within(dialog).getByText(/Unknown MCA state\/UT code 'ZZ'/i)).toBeInTheDocument()
      expect(within(dialog).getByText(/Unknown company type code 'XYZ'/i)).toBeInTheDocument()

      await user.click(within(dialog).getByRole("button", { name: /Close/i }))

      // Search producing no matches offers Reset filters
      const search = screen.getByRole("searchbox", { name: /Search validation results/i })
      await user.type(search, "no-match-xyz")
      expect(screen.getByText(/No matching rows/i)).toBeInTheDocument()

      await user.click(screen.getByRole("button", { name: /Reset filters/i }))
      expect(screen.getByText("AAA-1234")).toBeInTheDocument()

      // Clear resets everything back to empty state
      await user.click(screen.getByRole("button", { name: /^Clear$/i }))
      expect(screen.getByText(/Ready to validate your list/i)).toBeInTheDocument()
    },
    15000
  )

  it("supports Ctrl+Enter validation shortcut and duplicate tab filtering", async () => {
    const user = userEvent.setup()
    renderApp()

    const textarea = screen.getByLabelText(/Paste CINs or LLPINs/i)
    await user.click(textarea)
    await user.paste("L17110MH1973PLC019786\nl17110mh1973plc019786")
    await user.keyboard("{Control>}{Enter}{/Control}")

    expect(getSummaryCardValue(/^Total Checked$/i)).toBe("2")
    expect(getSummaryCardValue(/^Valid$/i)).toBe("2")
    expect(getSummaryCardValue(/^Invalid$/i)).toBe("0")
    expect(getSummaryCardValue(/^Duplicates$/i)).toBe("1")

    await user.click(screen.getByRole("tab", { name: /Duplicates/i }))
    expect(screen.getByText(/Dup · L1/i)).toBeInTheDocument()
  })

  it("toggles dark mode through the theme dropdown menu", async () => {
    const user = userEvent.setup()
    renderApp()

    expect(document.documentElement.classList.contains("light")).toBe(true)

    await user.click(screen.getByRole("button", { name: /Toggle color theme/i }))
    await user.click(await screen.findByRole("menuitemradio", { name: /Dark/i }))

    expect(document.documentElement.classList.contains("dark")).toBe(true)
    expect(localStorage.getItem("theme")).toBe("dark")
  })

  it("shows a helpful toast on empty check and keeps theme shortcut ignored inside inputs", async () => {
    const user = userEvent.setup()
    renderApp()

    await user.click(screen.getByRole("button", { name: /Check identifiers/i }))
    expect(
      await screen.findByText(/Paste at least one CIN or LLPIN before checking\./i)
    ).toBeInTheDocument()
    expect(screen.getByText(/Ready to validate your list/i)).toBeInTheDocument()

    // Pressing 'd' while focused in textarea must NOT toggle dark mode
    const textarea = screen.getByLabelText(/Paste CINs or LLPINs/i)
    await user.click(textarea)
    await user.keyboard("d")
    expect(document.documentElement.classList.contains("light")).toBe(true)
    expect(textarea).toHaveValue("d")

    // Blurring textarea and pressing 'd' toggles dark mode
    await user.tab()
    await user.keyboard("d")
    expect(document.documentElement.classList.contains("dark")).toBe(true)
  })

  it(
    "renders updated search placeholder, updates Export count on filter, clears search, and handles UNKNOWN sheet",
    async () => {
      const user = userEvent.setup()
      renderApp()

      await user.click(screen.getByRole("button", { name: /Load sample/i }))
      await user.click(screen.getByRole("button", { name: /Check identifiers/i }))

      const search = screen.getByPlaceholderText("Search ID, state, type…")
      expect(search).toBeInTheDocument()
      expect(screen.getByRole("button", { name: /Export \(15\)/i })).toBeInTheDocument()

      await user.click(screen.getByRole("tab", { name: /Invalid/i }))
      expect(screen.getByRole("button", { name: /Export \(4\)/i })).toBeInTheDocument()

      // Clear search button restores the filtered tab rows
      await user.type(search, "AAA1234")
      expect(screen.getByRole("button", { name: /Export \(1\)/i })).toBeInTheDocument()
      await user.click(screen.getByRole("button", { name: /Clear search/i }))
      expect(screen.getByRole("button", { name: /Export \(4\)/i })).toBeInTheDocument()

      // Inspect UNKNOWN row (no segment breakdown strip)
      await user.click(screen.getByRole("button", { name: /Inspect NOT-AN-ID-99/i }))
      const dialog = await screen.findByRole("dialog")
      expect(within(dialog).queryByText(/Segment Breakdown/i)).not.toBeInTheDocument()
      expect(within(dialog).getByText(/Unrecognized format/i)).toBeInTheDocument()
    },
    15000
  )

  it("renders pasted XSS payloads safely as text and enforces MAX_BATCH_LINES", async () => {
    const user = userEvent.setup()
    renderApp()

    const textarea = screen.getByLabelText(/Paste CINs or LLPINs/i)
    await user.click(textarea)
    await user.paste("<script>window.__xss=1</script>\n<img src=x onerror=window.__xss=2>")
    await user.click(screen.getByRole("button", { name: /Check identifiers/i }))

    expect(screen.getByText("<SCRIPT>WINDOW.__XSS=1</SCRIPT>")).toBeInTheDocument()
    expect(document.querySelector("table script")).toBeNull()
    expect(document.querySelector("table img")).toBeNull()

    // Exceed MAX_BATCH_LINES safely
    const oversized = Array.from({ length: MAX_BATCH_LINES + 1 }, () => "AAA-1234").join("\n")
    fireEvent.change(textarea, { target: { value: oversized } })
    await user.click(screen.getByRole("button", { name: /Check identifiers/i }))

    expect(
      await screen.findByText(/Too many lines/i)
    ).toBeInTheDocument()
  })

  it("supports Export dropdown Copy CSV/JSON and Sheet Copy summary/JSON actions", async () => {
    const user = userEvent.setup()
    const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue(undefined)
    renderApp()

    await user.click(screen.getByRole("button", { name: /Load sample/i }))
    await user.click(screen.getByRole("button", { name: /Check identifiers/i }))

    await user.click(screen.getByRole("button", { name: /Export \(15\)/i }))
    await user.click(await screen.findByRole("menuitem", { name: /Copy CSV/i }))
    expect(writeText).toHaveBeenCalledTimes(1)
    expect(writeText.mock.calls[0]?.[0]).toContain("Listing Status,State Code,State")

    await user.click(screen.getByRole("button", { name: /Export \(15\)/i }))
    await user.click(await screen.findByRole("menuitem", { name: /Copy JSON/i }))
    expect(writeText).toHaveBeenCalledTimes(2)
    expect(JSON.parse(writeText.mock.calls[1]?.[0] as string).exportedCount).toBe(15)

    // Sheet copy buttons
    await user.click(screen.getByRole("button", { name: /^Inspect L17110MH1973PLC019786 on line 1$/i }))
    const dialog = await screen.findByRole("dialog")
    await user.click(within(dialog).getByRole("button", { name: /Copy summary/i }))
    expect(writeText).toHaveBeenCalledTimes(3)
    expect(writeText.mock.calls[2]?.[0]).toContain("State: Maharashtra (MH)")

    await user.click(within(dialog).getByRole("button", { name: /Copy JSON/i }))
    expect(writeText).toHaveBeenCalledTimes(4)
    expect(JSON.parse(writeText.mock.calls[3]?.[0] as string).normalizedValue).toBe(
      "L17110MH1973PLC019786"
    )
  }, 15000)
})
