import { InfoIcon, ShieldCheckIcon } from "lucide-react"
import { ThemeToggle } from "@/components/theme/ThemeToggle"
import { Badge } from "@/components/ui/badge"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"

export function AppHeader() {
  return (
    <header className="border-b border-border/70 bg-background/90 backdrop-blur-xs">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <ShieldCheckIcon className="size-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h1 className="truncate font-heading text-base font-semibold tracking-tight sm:text-lg">
              CIN &amp; LLPIN Checker
            </h1>
            <p className="truncate text-xs text-muted-foreground sm:text-sm">
              Batch validate and decode Indian company &amp; LLP identifiers
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Tooltip>
            <TooltipTrigger asChild>
              <Badge
                variant="outline"
                className="hidden cursor-help gap-1.5 px-2.5 py-1 text-muted-foreground sm:inline-flex"
              >
                <InfoIcon className="size-3.5" aria-hidden="true" />
                Offline format check
              </Badge>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="max-w-xs text-balance">
              Validates official MCA structure entirely in your browser. Nothing is uploaded, and
              live registration or active status on the MCA portal is not verified.
            </TooltipContent>
          </Tooltip>
          <ThemeToggle />
        </div>
      </div>
    </header>
  )
}
