"use client"

import { useEffect } from "react"
import { Button } from "@/components/ui/button"
import { AlertCircle } from "lucide-react"

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    // Log the error to an error reporting service
    console.error("Global Error Caught:", error)
  }, [error])

  return (
    <html>
      <body className="dark min-h-screen bg-[#050510] flex items-center justify-center p-6 text-foreground font-sans antialiased">
        <div className="glass-strong rounded-2xl border border-destructive/20 p-8 glow-cyan max-w-md w-full text-center space-y-6">
            <div className="w-16 h-16 rounded-2xl bg-destructive/20 text-destructive flex items-center justify-center mx-auto mb-4">
               <AlertCircle className="w-8 h-8" />
            </div>
            
            <div>
              <h2 className="text-2xl font-bold bg-gradient-to-r from-red-400 to-red-600 bg-clip-text text-transparent mb-2">System Failure</h2>
              <p className="text-muted-foreground text-sm">
                A critical error occurred while accessing the cyber dashboard. 
              </p>
            </div>

            <Button
                variant="outline"
                onClick={() => reset()}
                className="w-full h-12 border-destructive/50 hover:bg-destructive/10 hover:text-destructive-foreground transition-all gap-2"
            >
                Initialize Recovery Sequence
            </Button>
        </div>
      </body>
    </html>
  )
}
