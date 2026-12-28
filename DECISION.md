# DECISION.md — CIN & LLPIN Checker

> Living architectural decision log and technical deep-dive maintained alongside the codebase.

---

# 1. What We Built & Overview

The **CIN & LLPIN Checker** is a client-side React + TypeScript web application for batch-validating and decoding Indian corporate identifiers issued by the Ministry of Corporate Affairs (MCA):

- **Corporate Identity Number (CIN)**: 21-character identifier for companies (e.g., `L17110MH1973PLC019786`).
- **Limited Liability Partnership Identification Number (LLPIN)**: 8-character identifier including mandatory hyphen (e.g., `AAA-1234`).

### Core Problem Solved
Compliance teams, analysts, and developers frequently receive raw pasted lists of CINs and LLPINs in spreadsheets or emails. Checking them manually against MCA's 6-block CIN structure is tedious and error-prone. This tool parses an entire multi-line paste in the browser, flags every structural error with character positions and actionable fix hints, detects duplicate entries, and lets users filter, inspect, copy, or export decoded results immediately — with zero server dependency or data leaving the user's machine.

### Core Functional Scope (v1)
- Multi-line paste input (one identifier per line) with automatic whitespace trimming, uppercasing, and blank-line skipping while preserving original 1-based line numbers.
- Explicit **Check** action (plus `Ctrl/Cmd + Enter` shortcut) to avoid noisy mid-paste error churn.
- Full offline structural validation:
  - Valid / Invalid status with **non-short-circuiting multi-error diagnostics** on 21-character CINs.
  - Company vs LLP identification.
  - Listed vs Unlisted status (or N/A for LLPs).
  - State / Union Territory decoding including historical and alternate ROC codes (`TG`/`TS`, `OR`/`OD`, `UR`/`UT`, `CT`/`CG`, plus UTs `LA`, `PY`, `LD`, `DD`, `DN`, `AN`, `CH`, `DL`, `JK`).
  - Year of incorporation validation (`1850`–current year).
  - Extended company class/ownership codes (`PLC`, `PTC`, `OPC`, `GOI`, `SGC`, `NPL`, `FTC`, `FLC`, `ULL`, `ULT`, `ULC`, `GAP`, `GAT`, `PLN`, `PTN`).
  - Duplicate detection across lines (tracks `firstSeenLine`, `occurrenceIndex`, and `allLines` without hiding validity).
- Summary KPI cards, filter tabs (`All`, `Valid`, `Invalid`, `Company`, `LLP`, `Duplicates`), case-insensitive search bar, character-by-character breakdown `Sheet`, Sample Loader, Clear action, Copy & Export (`CSV` / `JSON`), and Light / Dark / System theme switcher (plus `d` shortcut outside inputs).
- Explicit UI disclaimer noting validation is offline format/structure-only and does not verify live MCA registration/active status.

### Explicitly Out of Scope (v1)
- Live MCA portal lookups, backend APIs, or database storage.
- Foreign LLP identifiers (`FLLPIN`, e.g., `F00001`).
- NIC 2-digit industry division lookup (characters 2–6 are validated as 5 digits only).

---

# 2. Engineering Approach

### Paradigm & Principles
Clean, layered client-side architecture following **SOLID** principles without premature abstraction:

- **Single Responsibility**: Each module owns one concern (`normalize.ts`, `cinParser.ts`, `llpinParser.ts`, `identifierClassifier.ts`, `validateBatch.ts`, `exporters.ts`, `filterResults.ts`, `useCinChecker.ts`, and focused UI components).
- **Open/Closed**: Adding a new identifier format (such as `FLLPIN`) or extra code table only requires adding a data/parser file and registering it in `identifierClassifier.ts`.
- **Liskov Substitution**: All parsers return a unified `ValidationResult` discriminated union (`CIN` | `LLPIN` | `UNKNOWN`) consumed uniformly by filters, tables, summaries, and exporters.
- **Interface Segregation**: UI components take narrow, focused props (e.g., `SummaryStats` receives `BatchSummary`, not raw result rows).
- **Dependency Inversion**: `validateBatch` accepts injectable `ValidationOptions` (e.g., `currentYear`, `minYear`), keeping domain logic deterministic and independent of React/DOM/system clock.

### Implementation Roadmap
1. **Phase 1 — Scaffold & Tooling**: Initialize Vite + React + TypeScript + Tailwind CSS v4 + shadcn/ui (`radix-nova`) via Bun, install required shadcn primitives and Vitest + React Testing Library, configure anti-flash theme boot script.
2. **Phase 2 — Pure Domain Layer (`src/domain/`)**: Types, constants, MCA code registries, line normalizer, CIN/LLPIN parsers, classifier, batch validator, and thorough unit tests.
3. **Phase 3 — Helpers & State (`src/lib/`, `src/hooks/`)**: Filter/search predicate, RFC 4180 CSV & JSON exporters, clipboard helper, helper unit tests, and `useCinChecker` state hook.
4. **Phase 4 — shadcn/ui Interface (`src/components/`)**: Header, input card, summary stats, toolbar, results table, character-by-character breakdown `Sheet`, theme toggle, and RTL integration tests.
5. **Phase 5 — Verification & Polish**: Typecheck, unit/integration tests, production build, browser visual checks across light & dark themes, and final docs.

---

# 3. Decision Log ("Why This, Not That")

### 3.1 Build Tool & Framework: Vite + React + TypeScript vs Next.js / React Router / TanStack Start
- **Chosen**: `bunx --bun shadcn@latest init -t vite` (React 19 + TypeScript + Vite 8).
- **Why**: The app is 100% client-side with no SSR, database, or server API routes. Vite delivers instant HMR, minimal bundle overhead, static deployment anywhere, and frictionless Vitest integration.
- **Rejected**: Next.js / TanStack Start / React Router framework mode — add routing/SSR complexity and deployment constraints we do not need yet.

### 3.2 Package Runner & UI System: Bun + shadcn/ui (`radix-nova`) vs Custom CSS / Heavy Component Suites
- **Chosen**: Bun (`1.4.4`) with official shadcn/ui (`radix-nova`, neutral base, `Geist Variable` font, Lucide icons) using 17 built-in primitives (`alert`, `badge`, `button`, `card`, `dropdown-menu`, `empty`, `input`, `kbd`, `label`, `scroll-area`, `separator`, `sheet`, `sonner`, `table`, `tabs`, `textarea`, `tooltip`).
- **Why**: Accessible Radix primitives out of the box, consistent light/dark CSS tokens, zero hand-rolled modals/dropdowns/tables, and code ownership inside `src/components/ui/`.
- **Rejected**: Manual custom CSS components (reinvents accessibility & focus management) or monolithic runtime UI kits (heavier bundle, harder to customize minimally).
- **Reuse Note**: `shadcn init -t vite` generated `src/components/theme-provider.tsx` directly, so we reused it instead of writing a duplicate provider, and patched `src/components/ui/sonner.tsx` to read `useTheme` from `@/components/theme-provider` rather than `next-themes`.

### 3.3 TypeScript Hygiene: `as const` Objects vs `enum`
- **Chosen**: `as const` maps + derived union types (`IssueCode`, `IdentifierKind`, etc.) and `import type`.
- **Why**: Vite's generated `tsconfig.app.json` enforces `erasableSyntaxOnly: true` and `verbatimModuleSyntax: true`, matching modern TypeScript strip-types compatibility.

### 3.4 Storage & Backend: Pure Client-Side (No DB / No Backend) vs API Service
- **Chosen**: Zero backend, zero persistence of pasted identifiers. Only UI theme preference (`"light" | "dark" | "system"`) uses `localStorage`.
- **Why**: Pasted compliance lists may contain confidential entity sets; processing locally guarantees instant latency, zero hosting cost, and privacy by default. An explicit offline disclaimer clarifies the trade-off (no live MCA active/struck-off verification).

### 3.5 Validation Semantics: Normalize + Strict Hyphen + Non-Short-Circuiting CIN Checks
- **Normalization**: Trim outer whitespace & uppercase automatically; preserve original 1-based line numbers by skipping blank lines rather than dropping line offsets.
- **LLPIN hyphen**: Mandatory (`^[A-Z]{3}-\d{4}$`). `AAA1234` fails with `LLPIN_MISSING_HYPHEN` and suggests `AAA-1234` rather than silently rewriting format errors.
- **Misaligned CINs**: If length ≠ 21 or contains internal spaces/symbols, stop before slicing 6 segments — avoids confusing cascading errors caused by off-by-one shifts.
- **Historical & Alias Codes**: Legacy state codes (`TG`, `OR`, `UR`, `CT`) and `ULC` alias are treated as **valid with a warning note**, because real historical Indian companies genuinely hold them. Similarly, `000000` registration number emits a warning note instead of hard-failing.
- **Duplicates**: Retained as valid (or invalid) alongside a `Duplicate` badge tracking `firstSeenLine`, `occurrenceIndex`, and `allLines`.

### 3.6 Trigger Mode: Explicit "Check" Button vs Debounced Live Parsing
- **Chosen**: Explicit **Check** button + `Ctrl/Cmd + Enter`.
- **Why**: Avoids flashing partial-length errors while pasting or manually editing lines, and creates a clear submitted snapshot for filtering/exporting.

### 3.7 Testing Stack: Vitest + React Testing Library vs `bun test` / Manual Only
- **Chosen**: `vitest` + `@testing-library/react` + `@testing-library/jest-dom` + `@testing-library/user-event` + `jsdom`.
- **Why**: First-class Vite config/alias reuse (`@/`), mature jsdom/Radix compatibility, and deterministic domain + end-to-end UI assertions.

### 3.8 Export Format: RFC 4180 CSV + JSON
- **Chosen**: Pure serializer functions (`exporters.ts`) escaping commas, quotes, and newlines per RFC 4180, with zero third-party CSV dependencies.

---

# 4. System Architecture & Data Flow

```mermaid
flowchart TD
    User["User pastes lines + clicks Check / Ctrl+Enter"] --> InputCard["CheckerInputCard"]
    InputCard --> Hook["useCinChecker"]
    Hook --> ValidateBatch["domain/validateBatch.ts"]
    ValidateBatch --> Normalize["parsers/normalize.ts"]
    Normalize --> Classifier["parsers/identifierClassifier.ts"]
    Classifier --> CinParser["parsers/cinParser.ts"]
    Classifier --> LlpinParser["parsers/llpinParser.ts"]
    CinParser --> StateData["data/stateCodes.ts"]
    CinParser --> ClassData["data/companyTypes.ts"]
    ValidateBatch --> Summary["BatchSummary + DuplicateInfo"]
    Summary --> Stats["SummaryStats (KPI Cards)"]
    Summary --> Filter["lib/filterResults.ts"]
    Filter --> Table["ResultsTable"]
    Table --> Sheet["IdentifierBreakdownSheet"]
    Summary --> Export["lib/exporters.ts (CSV / JSON) & clipboard.ts"]
```

### Data Lifecycle (Pending Implementation Details — Updated Per Phase)
1. **Ingress**: Raw textarea string enters `useCinChecker.check()`.
2. **Normalization**: Split by `\r?\n`, skip empty/whitespace lines, keep original 1-based line numbers, trim outer whitespace, uppercase.
3. **Classification & Parsing**: Routed via `identifierClassifier.ts` to `cinParser.ts`, `llpinParser.ts`, or `UNKNOWN`.
4. **Batch Enrichment**: Second pass counts normalized occurrences to attach `DuplicateInfo` and aggregate `BatchSummary`.
5. **Egress**: Filtered views drive `ResultsTable`; clicking a row opens `IdentifierBreakdownSheet`; export actions serialize full batch (or filtered rows) via `exporters.ts` / `clipboard.ts`.

---

# 5. How to Explain in an Interview

### The 60-Second Elevator Pitch
*(Updated as implementation completes with exact metrics and test counts.)*
> "I built a client-side CIN & LLPIN Checker in React, TypeScript, Vite, and shadcn/ui for batch-validating Indian corporate identifiers without any backend. Instead of coupling regexes inside JSX, I isolated a pure TypeScript domain engine with zero UI imports, non-short-circuiting segment diagnostics, historical MCA code metadata, duplicate tracking across lines, and RFC 4180 CSV/JSON export. The UI reuses 17 accessible shadcn/Radix primitives with light/dark/system theming and a character-by-character segment inspector drawer, backed by Vitest and React Testing Library tests."

### STAR Framework
- **Situation**: Compliance reviewers routinely paste messy lists of CINs and LLPINs and need fast, accurate diagnostics explaining *why* an entry is invalid.
- **Task**: Build a responsive, minimalistic, offline-capable web validator adhering to clean architecture and SOLID principles.
- **Action**: Decoupled pure TypeScript parsers and MCA code registries from React; avoided false-negative rejections on legacy state codes (`TG`/`OR`/`UR`/`CT`); prevented cascading slice errors on malformed lengths; built a shadcn/ui interface with summary KPIs, filter tabs, search, segment drawer, and RFC 4180 export; verified with Vitest + RTL.
- **Result**: Delivered a clean, modular, zero-backend React + TypeScript + shadcn/ui application verified with **35 passing Vitest + React Testing Library tests** across 7 test files, strict `tsc -b --noEmit`, ESLint, Vite production build (`dist/assets/index-*.js` ~499.6 kB raw / ~153.7 kB gzip), and real-browser verification across both Light and Dark themes with `0` console errors and `0px` desktop horizontal overflow.

### Key Engineering Challenges Overcome
- **Preventing noisy cascading errors**: Separating structural gate checks (length & alphanumeric charset) from 6-segment validation prevents off-by-one shifts from reporting 5 bogus errors for a single typo.
- **Non-destructive line tracking**: Skipping blank lines while preserving original 1-based line numbers keeps error reports aligned with the user's spreadsheet row indices.
- **Reconciling shadcn Vite + Sonner**: Caught `sonner.tsx` importing `next-themes` in a Vite SPA and wired it directly to the generated Vite `ThemeProvider` for consistent dark-mode toasts.
- **Shifted-hyphen LLPIN diagnostics**: Caught via unit test that `AA-12345` has length 8, so fixed-position slicing reported confusing messages (`Prefix 'AA-'`). Splitting around a single `-` before fixed-position checks pinpoints the misplaced hyphen and exact prefix/serial length mismatch.
- **Avoiding false LLPIN classification on plain words**: Caught via `filterResults.test.ts` that 7–9 letter words like `UNKNOWN` matched a naive prefix heuristic; requiring at least one digit (`/\d/`) or a single hyphen keeps plain words cleanly in `UNKNOWN_FORMAT`.
- **TypeScript project references (`tsc -b`)**: Root `tsconfig.json` uses project references with `"files": []`, so plain `tsc --noEmit` skipped app files and missed a relative import typo (`./types` → `../types` in `stateCodes.ts`). Switching the `typecheck` script to `tsc -b --noEmit` closed that gap permanently.
- **shadcn `Sheet` + Radix `ScrollArea` clipping**: Visual browser inspection caught two subtle CSS bugs invisible in jsdom: `data-[side=right]:sm:max-w-sm` had higher specificity than `sm:max-w-lg`, keeping the breakdown Sheet at `384px`, and Radix `ScrollArea`'s internal `display: table` wrapper clipped wide alerts and tables. Fixed with `data-[side=right]:sm:max-w-xl` (`576px`), `[&_[data-slot=scroll-area-viewport]>div]:!block`, `whitespace-normal` on wrapped cells, and widening the main container from `max-w-6xl` to `max-w-7xl` so all 10 results-table columns fit with `0px` horizontal overflow at `1366x850`.
- **Deep edge-case audit fixes**: Extracted shared `formatInvalidCharacters.ts` so tabs, NBSP, and invisible zero-width Unicode chars render visibly (e.g. `U+200B`) instead of empty quotes; added explicit multi-hyphen detection in `llpinParser.ts` (`AAA--1234` → `"Expected exactly one hyphen ('-'), found 2."`); kept filtered JSON exports honest by adding `exportedCount` and scoping full-batch stats to `batchSummary`; and added `whitespace-pre` on raw-input displays so trimmed spaces remain visible in normalized tooltips and Sheet subtitles.

### Anticipated Technical Questions & Model Answers
- **Q: Why not use a single regex to validate CINs?**
  - *A*: A single regex returns a binary pass/fail. Users need to know *which* segment failed (e.g., listing status, state code, future year, or company class) — and ideally *all* errors in one pass so they don't play whack-a-mole.
- **Q: How would you add live MCA API verification later without rewriting the app?**
  - *A*: Because `src/domain/` only handles offline structural validation, I'd add an async `src/services/mcaLookup.ts` adapter behind a hook or status enrichment step, keeping structural validation instant as a pre-flight gate before hitting any backend/proxy API.
- **Q: Why inject `currentYear` into `validateBatch`?**
  - *A*: Year-bound validation (`1850..currentYear`) would otherwise couple unit tests to wall-clock time. Injecting `ValidationOptions` makes tests deterministic across years with zero clock mocking.
