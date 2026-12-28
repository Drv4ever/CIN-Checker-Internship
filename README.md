# CIN & LLPIN Checker

A minimalistic, client-side web application for batch-validating and decoding Indian **Corporate Identity Numbers (CIN)** and **Limited Liability Partnership Identification Numbers (LLPIN)**.

Built with **React 19**, **TypeScript**, **Vite**, **Tailwind CSS v4**, **shadcn/ui (`radix-nova`)**, **Bun**, **Vitest**, and **React Testing Library**.

> **Offline validation notice:** All checks run locally in your browser with no backend or database. No pasted data leaves your machine, and live registration/active status on the Ministry of Corporate Affairs (MCA) portal is not verified.

## Features

- **Batch paste & normalization**: Paste one identifier per line. Outer whitespace is trimmed, letters are uppercased, and blank lines are skipped while preserving original 1-based line numbers.
- **CIN validation & decoding** (21 chars, e.g. `L17110MH1973PLC019786`):
  - Non-short-circuiting diagnostics across all 6 segments (listing status, 5-digit NIC code, state/UT code, incorporation year `1850`–current year, company type/class code, 6-digit ROC serial number).
  - Supports current, historical, and alternate state/UT codes (`TG`/`TS`, `OR`/`OD`, `UR`/`UT`, `CT`/`CG`, `DD`, `DN`, `LA`, `PY`, `LD`, etc.) and extended company class codes (`PLC`, `PTC`, `OPC`, `GOI`, `SGC`, `NPL`, `FTC`, `FLC`, `ULL`, `ULT`, `ULC`, `GAP`, `GAT`, `PLN`, `PTN`).
  - Gate-checks length and alphanumeric characters before slicing segments to avoid noisy cascading errors.
- **LLPIN validation** (e.g. `AAA-1234`):
  - Enforces the mandatory hyphen, suggests fixes for missing hyphens (`AAA1234` → `AAA-1234`), detects multiple hyphens (`AAA--1234`), and pinpoints shifted-hyphen prefix/serial mismatches.
- **Duplicate detection**: Tracks `firstSeenLine`, `occurrenceIndex`, and `allLines` across pasted lines while preserving each row's validity status.
- **Interactive shadcn/ui workspace**:
  - Explicit **Check identifiers** action (`Ctrl/Cmd + Enter`), **Load sample**, and **Clear**.
  - 4 summary KPI cards (`Total Checked`, `Valid`, `Invalid`, `Duplicates`).
  - Filter tabs (`All`, `Valid`, `Invalid`, `Company`, `LLP`, `Duplicates`) and case-insensitive search.
  - Slide-over segment breakdown `Sheet` with color-coded blocks, decoded field table, actionable error/warning alerts, and copy summary/JSON actions.
  - Export visible rows as **CSV** (RFC 4180 escaped) or **JSON** (download or copy).
  - **Light / Dark / System** theme toggle (plus `d` shortcut outside inputs) with anti-flash boot script.

## Architecture

Validation logic is completely decoupled from React/DOM/UI inside `src/domain/`:

```text
src/
├── domain/          # Pure TypeScript types, constants, MCA registries, parsers & batch validator
├── lib/             # Filter predicates, RFC 4180 CSV/JSON exporters, clipboard helper
├── hooks/           # useCinChecker React coordination hook
├── components/
│   ├── ui/          # Generated shadcn/ui primitives (Radix-backed)
│   ├── theme/       # ThemeToggle dropdown (reusing shadcn's generated theme-provider.tsx)
│   ├── layout/      # AppHeader
│   └── checker/     # Input card, summary KPIs, toolbar, table, and breakdown Sheet
└── test/            # Vitest + jsdom setup
```

See [DECISION.md](./DECISION.md) for full engineering trade-offs, Mermaid architecture diagram, and interview talking points.

## Commands

```bash
bun install           # Install dependencies
bun run dev           # Start Vite dev server
bun run test          # Run Vitest unit & integration tests once
bun run test:watch    # Run Vitest in watch mode
bun run typecheck     # Strict TypeScript check (tsc -b --noEmit)
bun run lint          # Run ESLint
bun run build         # Typecheck & build production bundle
bun run preview       # Preview production build locally
```
