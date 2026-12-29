import { FileSearchIcon, SparklesIcon } from "lucide-react"
import { toast } from "sonner"
import { CheckerInputCard } from "@/components/checker/CheckerInputCard"
import { IdentifierBreakdownSheet } from "@/components/checker/IdentifierBreakdownSheet"
import { ResultsTable } from "@/components/checker/ResultsTable"
import { ResultsToolbar } from "@/components/checker/ResultsToolbar"
import { SummaryStats } from "@/components/checker/SummaryStats"
import { AppHeader } from "@/components/layout/AppHeader"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { MAX_BATCH_LINES, normalizeLines } from "@/domain"
import { useCinChecker } from "@/hooks/useCinChecker"

export function App() {
  const {
    rawInput,
    setRawInput,
    batch,
    hasChecked,
    activeTab,
    setActiveTab,
    searchQuery,
    setSearchQuery,
    filteredResults,
    selectedResult,
    selectResult,
    check,
    loadSample,
    clear,
  } = useCinChecker()

  const handleCheck = () => {
    const lineCount = normalizeLines(rawInput).length
    if (lineCount === 0) {
      toast.info("Paste at least one CIN or LLPIN before checking.")
      return
    }
    if (lineCount > MAX_BATCH_LINES) {
      toast.error(
        `Too many lines (${lineCount.toLocaleString()}). Please check at most ${MAX_BATCH_LINES.toLocaleString()} lines per batch.`
      )
      return
    }
    check()
  }

  const handleResetFilters = () => {
    setActiveTab("all")
    setSearchQuery("")
  }

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <AppHeader />

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
        <CheckerInputCard
          value={rawInput}
          hasChecked={hasChecked}
          onChange={setRawInput}
          onCheck={handleCheck}
          onLoadSample={loadSample}
          onClear={clear}
        />

        {batch && batch.summary.total > 0 ? (
          <>
            <SummaryStats summary={batch.summary} />

            <Card className="overflow-hidden py-0">
              <ResultsToolbar
                summary={batch.summary}
                activeTab={activeTab}
                onTabChange={setActiveTab}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                visibleResults={filteredResults}
              />
              <ResultsTable
                results={filteredResults}
                onSelect={selectResult}
                onResetFilters={handleResetFilters}
              />
            </Card>
          </>
        ) : (
          <Card className="py-10">
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <FileSearchIcon aria-hidden="true" />
                </EmptyMedia>
                <EmptyTitle>Ready to validate your list</EmptyTitle>
                <EmptyDescription>
                  Paste 21-character CINs (like{" "}
                  <span className="font-mono text-foreground">L17110MH1973PLC019786</span>) or
                  LLPINs (like <span className="font-mono text-foreground">AAA-1234</span>) above,
                  then click <span className="font-medium text-foreground">Check identifiers</span>.
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Button type="button" variant="outline" size="sm" onClick={loadSample}>
                  <SparklesIcon aria-hidden="true" />
                  Try sample dataset
                </Button>
              </EmptyContent>
            </Empty>
          </Card>
        )}
      </main>

      <footer className="border-t border-border/60 py-4 text-center text-xs text-muted-foreground">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          Offline structural validation only — data stays in your browser and is not checked
          against live Ministry of Corporate Affairs (MCA) records.
        </div>
      </footer>

      <IdentifierBreakdownSheet
        result={selectedResult}
        onClose={() => selectResult(null)}
      />
    </div>
  )
}

export default App
