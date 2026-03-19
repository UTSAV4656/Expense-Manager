"use client"

import { useEffect } from "react"
import { Button } from "@/components/ui/button"
import { AlertTriangle, ServerCrash } from "lucide-react"

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error("Page boundary error:", error)
  }, [error])

  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col items-center justify-center p-6 text-center grid-pattern w-full relative overflow-hidden">
      
      {/* Background glow for aesthetic */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-destructive/5 rounded-full blur-3xl pointer-events-none" />

      <div className="glass-panel p-8 rounded-2xl max-w-md w-full relative z-10 border border-destructive/20 shadow-[0_0_30px_rgba(239,68,68,0.1)]">
        <div className="w-16 h-16 rounded-xl bg-destructive/10 text-destructive flex items-center justify-center mx-auto mb-6">
          <ServerCrash className="w-8 h-8" />
        </div>
        
        <h2 className="text-2xl font-bold mb-3 tracking-tight text-foreground">
          Connection Interrupted
        </h2>
        
        <p className="text-muted-foreground mb-8 text-sm">
          A critical variance was detected in the data stream. Please reinitialize the current sequence to continue operation.
        </p>
        
        <div className="flex flex-col gap-3">
            <Button 
                onClick={() => reset()} 
                className="w-full h-11 glow-cyan bg-primary hover:bg-primary/90 text-primary-foreground font-medium"
            >
                Resync Connection
            </Button>
            
            <Button 
                variant="outline"
                onClick={() => window.location.href = '/dashboard'} 
                className="w-full h-11 border-border/50 bg-background/50 hover:bg-muted text-muted-foreground"
            >
                Return to Mission Control
            </Button>
        </div>
      </div>
    </div>
  )
}
