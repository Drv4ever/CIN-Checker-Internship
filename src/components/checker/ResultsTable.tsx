import {
  AlertTriangleIcon,
  CheckCircle2Icon,
  ChevronRightIcon,
  SearchXIcon,
  XCircleIcon,
} from "lucide-react"
import type { ValidationResult } from "@/domain"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"

interface ResultsTableProps {
  results: ValidationResult[]
  onSelect: (id: string) => void
  onResetFilters: () => void
}

function getSummaryMessage(result: ValidationResult): string {
  const errors = result.issues.filter((issue) => issue.severity === "error")
  const warnings = result.issues.filter((issue) => issue.severity === "warning")

  if (errors.length > 0) {
    const first = errors[0].message
    return errors.length > 1 ? `${first} (+${errors.length - 1} more)` : first
  }

  if (warnings.length > 0) {
    return warnings[0].message
  }

  return "All format checks passed"
}

export function ResultsTable({
  results,
  onSelect,
  onResetFilters,
}: ResultsTableProps) {
  if (results.length === 0) {
    return (
      <div className="p-8">
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <SearchXIcon aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle>No matching rows</EmptyTitle>
            <EmptyDescription>
              Try switching filter tabs or clearing your search query to see all checked
              identifiers.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button type="button" variant="outline" size="sm" onClick={onResetFilters}>
              Reset filters
            </Button>
          </EmptyContent>
        </Empty>
      </div>
    )
  }

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/30 hover:bg-muted/30">
            <TableHead className="w-12 text-right">#</TableHead>
            <TableHead className="min-w-48">Identifier</TableHead>
            <TableHead className="min-w-36">Status</TableHead>
            <TableHead>Entity</TableHead>
            <TableHead>Listing</TableHead>
            <TableHead className="min-w-36">State</TableHead>
            <TableHead>Year</TableHead>
            <TableHead className="min-w-40">Company Type</TableHead>
            <TableHead className="min-w-60">Summary</TableHead>
            <TableHead className="w-12 text-right">
              <span className="sr-only">Inspect</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {results.map((result) => {
            const cin = result.cinDetails
            const errorCount = result.issues.filter((i) => i.severity === "error").length
            const warningCount = result.issues.filter((i) => i.severity === "warning").length
            const summaryMessage = getSummaryMessage(result)

            return (
              <TableRow
                key={result.id}
                onClick={() => onSelect(result.id)}
                className="cursor-pointer transition-colors hover:bg-muted/40"
              >
                <TableCell className="text-right font-mono text-xs text-muted-foreground tabular-nums">
                  {result.lineNumber}
                </TableCell>

                <TableCell>
                  <div className="flex flex-col gap-0.5">
                    <span className="font-mono text-xs font-medium tracking-wide sm:text-sm">
                      {result.normalizedValue}
                    </span>
                    {result.wasNormalized && (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span className="w-fit text-[11px] text-muted-foreground underline decoration-dotted">
                            Normalized from input
                          </span>
                        </TooltipTrigger>
                        <TooltipContent>
                          Raw input: <span className="font-mono">{result.rawValue}</span>
                        </TooltipContent>
                      </Tooltip>
                    )}
                  </div>
                </TableCell>

                <TableCell>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {result.isValid ? (
                      <Badge variant="success">
                        <CheckCircle2Icon aria-hidden="true" />
                        Valid
                      </Badge>
                    ) : (
                      <Badge variant="destructive">
                        <XCircleIcon aria-hidden="true" />
                        Invalid
                      </Badge>
                    )}

                    {warningCount > 0 && (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Badge variant="warning">
                            <AlertTriangleIcon aria-hidden="true" />
                            Note
                          </Badge>
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs">
                          {result.issues
                            .filter((i) => i.severity === "warning")
                            .map((i) => i.message)
                            .join(" ")}
                        </TooltipContent>
                      </Tooltip>
                    )}

                    {result.duplicate.isDuplicate && (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Badge variant="outline" className="text-muted-foreground">
                            Dup · L{result.duplicate.firstSeenLine}
                          </Badge>
                        </TooltipTrigger>
                        <TooltipContent>
                          Duplicate of line {result.duplicate.firstSeenLine} (appears on lines{" "}
                          {result.duplicate.allLines.join(", ")})
                        </TooltipContent>
                      </Tooltip>
                    )}
                  </div>
                </TableCell>

                <TableCell className="text-sm">
                  {result.entityType ?? (
                    <span className="text-muted-foreground">—</span>
                  )}
                </TableCell>

                <TableCell className="text-sm">
                  {result.kind === "LLPIN" ? (
                    <span className="text-muted-foreground">N/A</span>
                  ) : cin?.listingStatus ? (
                    <Badge variant={cin.listingStatus === "Listed" ? "secondary" : "outline"}>
                      {cin.listingStatus}
                    </Badge>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </TableCell>

                <TableCell className="text-sm">
                  {result.kind === "LLPIN" ? (
                    <span className="text-muted-foreground">N/A</span>
                  ) : cin?.stateName ? (
                    <div className="flex flex-col">
                      <span>{cin.stateName}</span>
                      <span className="font-mono text-[11px] text-muted-foreground">
                        {cin.stateCode}
                      </span>
                    </div>
                  ) : cin?.stateCode ? (
                    <span className="font-mono text-xs text-destructive">{cin.stateCode}</span>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </TableCell>

                <TableCell className="text-sm tabular-nums">
                  {result.kind === "LLPIN" ? (
                    <span className="text-muted-foreground">N/A</span>
                  ) : cin?.yearOfIncorporation ? (
                    cin.yearOfIncorporation
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </TableCell>

                <TableCell className="text-sm">
                  {result.kind === "LLPIN" ? (
                    <span className="text-muted-foreground">
                      Limited Liability Partnership
                    </span>
                  ) : cin?.companyTypeLabel ? (
                    <div className="flex flex-col">
                      <span>{cin.companyTypeLabel}</span>
                      <span className="font-mono text-[11px] text-muted-foreground">
                        {cin.companyTypeCode}
                      </span>
                    </div>
                  ) : cin?.companyTypeCode ? (
                    <span className="font-mono text-xs text-destructive">
                      {cin.companyTypeCode}
                    </span>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </TableCell>

                <TableCell className="max-w-72">
                  <p
                    className={
                      errorCount > 0
                        ? "truncate text-xs text-destructive"
                        : warningCount > 0
                          ? "truncate text-xs text-foreground/80"
                          : "truncate text-xs text-muted-foreground"
                    }
                    title={summaryMessage}
                  >
                    {summaryMessage}
                  </p>
                </TableCell>

                <TableCell className="text-right">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Inspect ${result.normalizedValue} on line ${result.lineNumber}`}
                    onClick={(event) => {
                      event.stopPropagation()
                      onSelect(result.id)
                    }}
                  >
                    <ChevronRightIcon aria-hidden="true" />
                  </Button>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
