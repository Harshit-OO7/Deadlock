"use client"

import type React from "react"

import { Card } from "@/components/ui/card"
import { cn } from "@/lib/utils"

export function OsThemeShell({
  title,
  children,
  className,
}: {
  title?: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <Card className={cn("overflow-hidden border border-border/60", className)}>
      <div className="flex items-center gap-2 bg-secondary/60 px-3 py-2 border-b">
        <div className="flex items-center gap-1" aria-hidden="true">
          <span className="h-3 w-3 rounded-full" style={{ backgroundColor: "oklch(0.69 0.17 162.48)" }} />
          <span className="h-3 w-3 rounded-full" style={{ backgroundColor: "oklch(0.75 0.18 102)" }} />
          <span className="h-3 w-3 rounded-full" style={{ backgroundColor: "oklch(0.64 0.24 16.439)" }} />
        </div>
        {title ? (
          <div className="mx-auto text-center text-xs sm:text-sm text-muted-foreground font-mono truncate">{title}</div>
        ) : null}
      </div>
      <div className="p-4 md:p-6 bg-background">{children}</div>
    </Card>
  )
}
