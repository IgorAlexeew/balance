import { useState, type ReactNode } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { PressMarks } from '@/shared/ui/press-marks'
import { PaperInk } from '@/shared/ui/paper-ink'
import { Toaster } from '@/shared/ui/sonner'
import { createQueryClient } from './query-client'

export function AppProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(createQueryClient)
  return (
    <QueryClientProvider client={queryClient}>
      <PaperInk />
      <PressMarks />
      {children}
      <Toaster richColors position="top-center" closeButton />
    </QueryClientProvider>
  )
}
