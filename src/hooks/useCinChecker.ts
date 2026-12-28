import { useCallback, useMemo, useState } from "react"
import {
  SAMPLE_IDENTIFIERS,
  validateBatch,
  type BatchValidationResponse,
  type ValidationResult,
} from "@/domain"
import { filterResults, type ResultFilterTab } from "@/lib/filterResults"

export interface UseCinCheckerReturn {
  rawInput: string
  setRawInput: (value: string) => void
  batch: BatchValidationResponse | null
  hasChecked: boolean
  activeTab: ResultFilterTab
  setActiveTab: (tab: ResultFilterTab) => void
  searchQuery: string
  setSearchQuery: (value: string) => void
  filteredResults: ValidationResult[]
  selectedResult: ValidationResult | null
  selectResult: (id: string | null) => void
  check: () => void
  loadSample: () => void
  clear: () => void
}

/**
 * Coordinates input text, submitted batch validation snapshots, filtering,
 * search, and detail-sheet selection for the CIN & LLPIN Checker page.
 */
export function useCinChecker(): UseCinCheckerReturn {
  const [rawInput, setRawInput] = useState("")
  const [batch, setBatch] = useState<BatchValidationResponse | null>(null)
  const [activeTab, setActiveTab] = useState<ResultFilterTab>("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const check = useCallback(() => {
    const nextBatch = validateBatch(rawInput)
    setBatch(nextBatch)
    setActiveTab("all")
    setSearchQuery("")
    setSelectedId(null)
  }, [rawInput])

  const loadSample = useCallback(() => {
    setRawInput(SAMPLE_IDENTIFIERS)
  }, [])

  const clear = useCallback(() => {
    setRawInput("")
    setBatch(null)
    setActiveTab("all")
    setSearchQuery("")
    setSelectedId(null)
  }, [])

  const filteredResults = useMemo(() => {
    if (!batch) {
      return []
    }
    return filterResults(batch.results, activeTab, searchQuery)
  }, [batch, activeTab, searchQuery])

  const selectedResult = useMemo(() => {
    if (!batch || !selectedId) {
      return null
    }
    return batch.results.find((item) => item.id === selectedId) ?? null
  }, [batch, selectedId])

  return {
    rawInput,
    setRawInput,
    batch,
    hasChecked: batch !== null,
    activeTab,
    setActiveTab,
    searchQuery,
    setSearchQuery,
    filteredResults,
    selectedResult,
    selectResult: setSelectedId,
    check,
    loadSample,
    clear,
  }
}
