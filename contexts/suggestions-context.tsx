import { models, prompts, type Model, type Prompt } from "@/lib/constants"
import { useAtomValue } from "jotai"
import * as React from "react"

import { usePort } from "@plasmohq/messaging/hook"

import { useExtension } from "./extension-context"

interface Suggestion {
  title: string
  url: string
}

interface SuggestionsContext {
  suggestions: Suggestion[] | null
  setSuggestions: (suggestions: Suggestion[] | null) => void
  suggestionsIsError: boolean
  setSuggestionsIsError: (isError: boolean) => void
  suggestionsIsLoading: boolean
  setSuggestionsIsLoading: (isLoading: boolean) => void
  generateSuggestions: (e: any) => void
}

const SuggestionsContext = React.createContext<SuggestionsContext | undefined>(
  undefined
)

export function useSuggestions() {
  const context = React.useContext(SuggestionsContext)
  if (!context) {
    throw new Error("useSuggestions must be used within a SuggestionsProvider")
  }
  return context
}

interface SuggestionsProviderProps {
  children: React.ReactNode
}

export function SuggestionsProvider({ children }: SuggestionsProviderProps) {
  const port = usePort("suggestions") // This port will be implemented later

  const [suggestions, setSuggestions] = React.useState<Suggestion[] | null>(
    null
  )
  const [suggestionsIsError, setSuggestionsIsError] = React.useState<boolean>(
    false
  )
  const [suggestionsIsLoading, setSuggestionsIsLoading] = React.useState<boolean>(
    false
  )

  const { extensionData, extensionLoading } = useExtension()

  async function generateSuggestions(e: any) {
    console.log("Function That Generates Suggestions Called")
    e.preventDefault()

    if (suggestions !== null) {
      setSuggestions(null)
    }

    setSuggestionsIsLoading(true)
    setSuggestionsIsError(false)

    // Placeholder for sending message to background script
    port.send({
      prompt: "Generate video suggestions based on the current video.", // This prompt will be refined later
      context: { ...extensionData }
    })
  }

  React.useEffect(() => {
    setSuggestions(null)
    setSuggestionsIsLoading(false)
    setSuggestionsIsError(false)
  }, [extensionLoading])

  React.useEffect(() => {
    console.log("Use Effect That Streams Suggestions Called")
    if (port.data?.suggestions !== undefined) {
      setSuggestions(port.data.suggestions)
      setSuggestionsIsLoading(false)
    } else if (port.data?.isEnd === true) {
      setSuggestionsIsLoading(false)
    }

    setSuggestionsIsError(false)
  }, [port.data?.suggestions, port.data?.isEnd])

  React.useEffect(() => {
    console.log("Use Effect That Streams Suggestions Error Called")
    if (port.data?.error !== undefined && port.data?.error !== null) {
      setSuggestionsIsError(true)
      setSuggestions(null)
      setSuggestionsIsLoading(false)
    } else {
      setSuggestionsIsError(false)
    }
  }, [port.data?.error])

  const value = {
    suggestions,
    setSuggestions,
    suggestionsIsError,
    setSuggestionsIsError,
    suggestionsIsLoading,
    setSuggestionsIsLoading,
    generateSuggestions
  }

  return (
    <SuggestionsContext.Provider value={value}>
      {children}
    </SuggestionsContext.Provider>
  )
}
