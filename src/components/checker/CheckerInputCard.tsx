import type { KeyboardEvent } from "react"
import { SearchCheckIcon, SparklesIcon, Trash2Icon } from "lucide-react"
import { normalizeLines } from "@/domain"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Kbd, KbdGroup } from "@/components/ui/kbd"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"

interface CheckerInputCardProps {
  value: string
  hasChecked: boolean
  onChange: (value: string) => void
  onCheck: () => void
  onLoadSample: () => void
  onClear: () => void
}

export function CheckerInputCard({
  value,
  hasChecked,
  onChange,
  onCheck,
  onLoadSample,
  onClear,
}: CheckerInputCardProps) {
  const lineCount = normalizeLines(value).length
  const canClear = value.length > 0 || hasChecked

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      event.preventDefault()
      onCheck()
    }
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-1">
            <CardTitle>
              <Label htmlFor="identifiers-input" className="text-base font-semibold">
                Paste CINs or LLPINs
              </Label>
            </CardTitle>
            <CardDescription>
              One identifier per line. Leading/trailing spaces and letter casing are normalized
              automatically.
            </CardDescription>
          </div>
          <Badge variant="secondary" className="font-mono tabular-nums">
            {lineCount} {lineCount === 1 ? "line" : "lines"}
          </Badge>
        </div>
      </CardHeader>

      <CardContent>
        <Textarea
          id="identifiers-input"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={"L17110MH1973PLC019786\nu72200ka2021ptc145678\nAAA-1234"}
          className="min-h-40 resize-y font-mono text-sm leading-relaxed"
          spellCheck={false}
          autoComplete="off"
          aria-describedby="identifiers-help"
        />
      </CardContent>

      <CardFooter className="flex flex-wrap items-center justify-between gap-3 border-t bg-muted/30 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" onClick={onCheck}>
            <SearchCheckIcon aria-hidden="true" />
            Check identifiers
          </Button>
          <Button type="button" variant="outline" onClick={onLoadSample}>
            <SparklesIcon aria-hidden="true" />
            Load sample
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={onClear}
            disabled={!canClear}
          >
            <Trash2Icon aria-hidden="true" />
            Clear
          </Button>
        </div>

        <p
          id="identifiers-help"
          className="hidden items-center gap-1.5 text-xs text-muted-foreground sm:flex"
        >
          <span>Run with</span>
          <KbdGroup>
            <Kbd>Ctrl</Kbd>
            <span>+</span>
            <Kbd>Enter</Kbd>
          </KbdGroup>
        </p>
      </CardFooter>
    </Card>
  )
}
