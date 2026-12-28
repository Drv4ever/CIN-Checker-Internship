import {
  AlertTriangleIcon,
  CheckCircle2Icon,
  CopyIcon,
  FileJsonIcon,
  InfoIcon,
  XCircleIcon,
} from "lucide-react"
import { toast } from "sonner"
import type { SegmentInfo, ValidationResult } from "@/domain"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { copyTextToClipboard } from "@/lib/clipboard"
import { formatResultSummary } from "@/lib/exporters"
import { cn } from "@/lib/utils"

interface IdentifierBreakdownSheetProps {
  result: ValidationResult | null
  onClose: () => void
}

function segmentToneClass(status: SegmentInfo["status"]): string {
  switch (status) {
    case "error":
      return "border-destructive/50 bg-destructive/10 text-destructive"
    case "warning":
      return "border-warning/60 bg-warning/15 text-foreground"
    case "valid":
      return "border-success/40 bg-success/10 text-foreground"
  }
}

export function IdentifierBreakdownSheet({
  result,
  onClose,
}: IdentifierBreakdownSheetProps) {
  const handleCopySummary = async () => {
    if (!result) return
    const ok = await copyTextToClipboard(formatResultSummary(result))
    if (ok) {
      toast.success("Copied breakdown summary")
    } else {
      toast.error("Could not copy to clipboard")
    }
  }

  const handleCopyJson = async () => {
    if (!result) return
    const ok = await copyTextToClipboard(JSON.stringify(result, null, 2))
    if (ok) {
      toast.success("Copied record JSON")
    } else {
      toast.error("Could not copy to clipboard")
    }
  }

  return (
    <Sheet
      open={result !== null}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 p-0 data-[side=right]:sm:max-w-xl"
      >
        {result && (
          <>
            <SheetHeader className="border-b px-5 py-4 pr-12">
              <div className="flex flex-wrap items-center gap-2">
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
                <Badge variant="outline">{result.kind}</Badge>
                {result.entityType && (
                  <Badge variant="secondary">{result.entityType}</Badge>
                )}
                {result.duplicate.isDuplicate && (
                  <Badge variant="warning">
                    Duplicate · Line {result.duplicate.firstSeenLine}
                  </Badge>
                )}
              </div>
              <SheetTitle className="mt-2 break-all font-mono text-base font-semibold tracking-wide sm:text-lg">
                {result.normalizedValue}
              </SheetTitle>
              <SheetDescription>
                Line {result.lineNumber}
                {result.wasNormalized && (
                  <>
                    {" "}
                    · Normalized from{" "}
                    <span className="font-mono whitespace-pre">{result.rawValue}</span>
                  </>
                )}
              </SheetDescription>
            </SheetHeader>

            <ScrollArea className="min-h-0 min-w-0 flex-1 [&_[data-slot=scroll-area-viewport]>div]:!block">
              <div className="space-y-5 px-5 py-4">
                {result.segments.length > 0 && (
                  <section aria-label="Character-by-character breakdown" className="space-y-3">
                    <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                      Segment Breakdown
                    </h3>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {result.segments.map((segment) => (
                        <div
                          key={`${segment.position}-${segment.label}`}
                          className={cn(
                            "flex min-w-0 flex-col rounded-md border px-2.5 py-2",
                            segmentToneClass(segment.status)
                          )}
                        >
                          <span className="font-mono text-[10px] text-muted-foreground">
                            Pos {segment.position}
                          </span>
                          <span className="font-mono text-sm font-semibold tracking-wider">
                            {segment.value}
                          </span>
                          <span className="mt-0.5 text-[11px] leading-tight text-muted-foreground">
                            {segment.label}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="rounded-md border">
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-muted/30 hover:bg-muted/30">
                            <TableHead className="w-16">Pos</TableHead>
                            <TableHead className="w-20">Value</TableHead>
                            <TableHead>Field</TableHead>
                            <TableHead>Meaning</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {result.segments.map((segment) => (
                            <TableRow key={`row-${segment.position}-${segment.label}`}>
                              <TableCell className="font-mono text-xs text-muted-foreground">
                                {segment.position}
                              </TableCell>
                              <TableCell className="font-mono text-xs font-medium">
                                {segment.value}
                              </TableCell>
                              <TableCell className="whitespace-normal text-xs font-medium">
                                {segment.label}
                              </TableCell>
                              <TableCell
                                className={cn(
                                  "whitespace-normal text-xs leading-snug",
                                  segment.status === "error"
                                    ? "text-destructive"
                                    : "text-muted-foreground"
                                )}
                              >
                                {segment.decoded}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </section>
                )}

                {result.duplicate.allLines.length > 1 && (
                  <Alert className="min-w-0">
                    <InfoIcon className="size-4" aria-hidden="true" />
                    <AlertTitle className="break-words">Repeated identifier</AlertTitle>
                    <AlertDescription className="break-words">
                      This normalized value appears {result.duplicate.allLines.length} times on
                      lines {result.duplicate.allLines.join(", ")} (this row is occurrence #
                      {result.duplicate.occurrenceIndex}).
                    </AlertDescription>
                  </Alert>
                )}

                {result.issues.length > 0 && (
                  <section aria-label="Validation issues and notes" className="space-y-2.5">
                    <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                      Issues &amp; Notes ({result.issues.length})
                    </h3>
                    {result.issues.map((issue, index) => (
                      <Alert
                        key={`${issue.code}-${index}`}
                        variant={issue.severity === "error" ? "destructive" : "default"}
                        className={cn(
                          "min-w-0",
                          issue.severity === "warning" && "border-warning/50 bg-warning/10"
                        )}
                      >
                        {issue.severity === "error" ? (
                          <XCircleIcon className="size-4" aria-hidden="true" />
                        ) : (
                          <AlertTriangleIcon className="size-4 text-warning" aria-hidden="true" />
                        )}
                        <AlertTitle className="flex flex-wrap items-center gap-x-2 gap-y-1 break-words leading-snug">
                          <span>{issue.message}</span>
                          {issue.position && (
                            <Badge variant="outline" className="font-mono text-[10px]">
                              Pos {issue.position}
                            </Badge>
                          )}
                        </AlertTitle>
                        {issue.hint && (
                          <AlertDescription className="break-words leading-snug">
                            {issue.hint}
                          </AlertDescription>
                        )}
                      </Alert>
                    ))}
                  </section>
                )}

                {result.issues.length === 0 && (
                  <Alert className="min-w-0 border-success/40 bg-success/10">
                    <CheckCircle2Icon className="size-4 text-success" aria-hidden="true" />
                    <AlertTitle>Structure looks valid</AlertTitle>
                    <AlertDescription>
                      Matches the official offline {result.kind} format. Live registration status
                      must still be verified on the MCA portal if required.
                    </AlertDescription>
                  </Alert>
                )}
              </div>
            </ScrollArea>

            <Separator />
            <SheetFooter className="flex-row items-center justify-end gap-2 px-5 py-3">
              <Button type="button" variant="outline" size="sm" onClick={handleCopySummary}>
                <CopyIcon aria-hidden="true" />
                Copy summary
              </Button>
              <Button type="button" variant="secondary" size="sm" onClick={handleCopyJson}>
                <FileJsonIcon aria-hidden="true" />
                Copy JSON
              </Button>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
