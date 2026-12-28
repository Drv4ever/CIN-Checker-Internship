import {
  CheckCircle2Icon,
  CopyIcon,
  LayersIcon,
  XCircleIcon,
} from "lucide-react"
import type { BatchSummary } from "@/domain"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

interface SummaryStatsProps {
  summary: BatchSummary
}

export function SummaryStats({ summary }: SummaryStatsProps) {
  const validRate =
    summary.total > 0 ? Math.round((summary.valid / summary.total) * 100) : 0

  return (
    <section aria-label="Validation summary" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1">
          <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            Total Checked
          </CardTitle>
          <LayersIcon className="size-4 text-muted-foreground" aria-hidden="true" />
        </CardHeader>
        <CardContent>
          <p className="text-2xl font-semibold tabular-nums">{summary.total}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {summary.companies} {summary.companies === 1 ? "company" : "companies"} ·{" "}
            {summary.llps} {summary.llps === 1 ? "LLP" : "LLPs"}
            {summary.unknown > 0 ? ` · ${summary.unknown} unknown` : ""}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1">
          <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            Valid
          </CardTitle>
          <CheckCircle2Icon className="size-4 text-success" aria-hidden="true" />
        </CardHeader>
        <CardContent>
          <p className="text-2xl font-semibold text-success tabular-nums">{summary.valid}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {validRate}% passed format checks
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1">
          <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            Invalid
          </CardTitle>
          <XCircleIcon className="size-4 text-destructive" aria-hidden="true" />
        </CardHeader>
        <CardContent>
          <p className="text-2xl font-semibold text-destructive tabular-nums">
            {summary.invalid}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {summary.invalid === 0
              ? "No structural errors found"
              : "Click a row for exact errors"}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1">
          <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            Duplicates
          </CardTitle>
          <CopyIcon
            className={
              summary.duplicateLines > 0
                ? "size-4 text-warning"
                : "size-4 text-muted-foreground"
            }
            aria-hidden="true"
          />
        </CardHeader>
        <CardContent>
          <p className="text-2xl font-semibold tabular-nums">{summary.duplicateLines}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {summary.uniqueDuplicates === 0
              ? "All pasted lines are unique"
              : `Across ${summary.uniqueDuplicates} repeated ${summary.uniqueDuplicates === 1 ? "ID" : "IDs"}`}
          </p>
        </CardContent>
      </Card>
    </section>
  )
}
