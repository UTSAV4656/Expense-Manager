import { RefreshCcw, Loader2 } from "lucide-react"

export default function Loading() {
  return (
    <div className="flex flex-col items-center justify-center h-[calc(100vh-4rem)] w-full relative overflow-hidden bg-background/50 backdrop-blur-sm">
       {/* Central rotating loader */}
       <div className="relative">
          <div className="absolute inset-0 bg-primary/20 blur-xl rounded-full scale-150" />
          <Loader2 className="h-12 w-12 text-primary animate-spin relative z-10" />
       </div>
       
       {/* Scanning text effect */}
       <div className="mt-8 flex items-center gap-2 text-primary font-mono text-sm uppercase tracking-widest relative z-10">
          <RefreshCcw className="h-4 w-4 animate-reverse-spin" />
          <span>Syncing Database Nodes...</span>
       </div>

       {/* Optional background grid overlay specific to loading state */}
       <div className="absolute inset-0 grid-pattern opacity-30 pointer-events-none" />
    </div>
  )
}
