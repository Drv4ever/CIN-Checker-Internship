import {
  CopyIcon,
  DownloadIcon,
  FileJsonIcon,
  FileSpreadsheetIcon,
  SearchIcon,
  XIcon,
} from "lucide-react"
import { toast } from "sonner"
import type { BatchSummary, ValidationResult } from "@/domain"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { copyTextToClipboard } from "@/lib/clipboard"
import {
  downloadTextFile,
  resultsToCsv,
  resultsToJson,
} from "@/lib/exporters"
import type { ResultFilterTab } from "@/lib/filterResults"

interface ResultsToolbarProps {
  summary: BatchSummary
  activeTab: ResultFilterTab
  onTabChange: (tab: ResultFilterTab) => void
  searchQuery: string
  onSearchChange: (value: string) => void
  visibleResults: ValidationResult[]
}

export function ResultsToolbar({
  summary,
  activeTab,
  onTabChange,
  searchQuery,
  onSearchChange,
  visibleResults,
}: ResultsToolbarProps) {
  const tabs: Array<{ id: ResultFilterTab; label: string; count: number }> = [
    { id: "all", label: "All", count: summary.total },
    { id: "valid", label: "Valid", count: summary.valid },
    { id: "invalid", label: "Invalid", count: summary.invalid },
    { id: "company", label: "Company", count: summary.companies },
    { id: "llp", label: "LLP", count: summary.llps },
    { id: "duplicates", label: "Duplicates", count: summary.duplicateLines },
  ]

  const exportCount = visibleResults.length
  const exportDisabled = exportCount === 0

  const handleDownloadCsv = () => {
    downloadTextFile(
      "cin-llpin-results.csv",
      resultsToCsv(visibleResults),
      "text/csv;charset=utf-8"
    )
    toast.success(`Exported ${exportCount} ${exportCount === 1 ? "row" : "rows"} as CSV`)
  }

  const handleDownloadJson = () => {
    downloadTextFile(
      "cin-llpin-results.json",
      resultsToJson(visibleResults, summary),
      "application/json;charset=utf-8"
    )
    toast.success(`Exported ${exportCount} ${exportCount === 1 ? "row" : "rows"} as JSON`)
  }

  const handleCopyCsv = async () => {
    const ok = await copyTextToClipboard(resultsToCsv(visibleResults))
    if (ok) {
      toast.success(`Copied ${exportCount} ${exportCount === 1 ? "row" : "rows"} as CSV`)
    } else {
      toast.error("Could not access clipboard. Try downloading CSV instead.")
    }
  }

  const handleCopyJson = async () => {
    const ok = await copyTextToClipboard(resultsToJson(visibleResults, summary))
    if (ok) {
      toast.success(`Copied ${exportCount} ${exportCount === 1 ? "row" : "rows"} as JSON`)
    } else {
      toast.error("Could not access clipboard. Try downloading JSON instead.")
    }
  }

  return (
    <div className="flex flex-col gap-3 border-b p-4 lg:flex-row lg:items-center lg:justify-between">
      <div className="overflow-x-auto pb-1 lg:pb-0">
        <Tabs
          value={activeTab}
          onValueChange={(value) => onTabChange(value as ResultFilterTab)}
        >
          <TabsList className="h-auto flex-nowrap gap-1 p-1">
            {tabs.map((tab) => (
              <TabsTrigger
                key={tab.id}
                value={tab.id}
                className="gap-1.5 px-2.5 py-1 text-xs sm:text-sm"
              >
                <span>{tab.label}</span>
                <Badge
                  variant="secondary"
                  className="h-4 min-w-5 rounded-sm px-1 text-[10px] tabular-nums"
                >
                  {tab.count}
                </Badge>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative w-full sm:w-64">
          <SearchIcon
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search ID, state, type, error…"
            aria-label="Search validation results"
            className="pr-8 pl-8"
          />
          {searchQuery && (
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label="Clear search"
              onClick={() => onSearchChange("")}
              className="absolute top-1/2 right-1.5 -translate-y-1/2"
            >
              <XIcon aria-hidden="true" />
            </Button>
          )}
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="outline"
              disabled={exportDisabled}
              className="shrink-0"
            >
              <DownloadIcon aria-hidden="true" />
              Export ({exportCount})
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuLabel>Download visible rows</DropdownMenuLabel>
            <DropdownMenuItem onClick={handleDownloadCsv}>
              <FileSpreadsheetIcon className="size-4" />
              Download CSV
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handleDownloadJson}>
              <FileJsonIcon className="size-4" />
              Download JSON
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>Copy to clipboard</DropdownMenuLabel>
            <DropdownMenuItem onClick={handleCopyCsv}>
              <CopyIcon className="size-4" />
              Copy CSV
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handleCopyJson}>
              <CopyIcon className="size-4" />
              Copy JSON
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  )
}
