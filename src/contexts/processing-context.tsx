'use client'

import { createContext, useContext, useState, ReactNode } from 'react'

type ProcessingContextType = {
  isMutating: boolean
  setIsMutating: (value: boolean) => void
}

const ProcessingContext = createContext<ProcessingContextType | undefined>(
  undefined,
)

export const ProcessingProvider = ({ children }: { children: ReactNode }) => {
  const [isMutating, setIsMutating] = useState(false)

  return (
    <ProcessingContext.Provider value={{ isMutating, setIsMutating }}>
      {children}
    </ProcessingContext.Provider>
  )
}

export const useProcessing = () => {
  const context = useContext(ProcessingContext)
  if (context === undefined) {
    throw new Error('useProcessing must be used within a ProcessingProvider')
  }
  return context
}
