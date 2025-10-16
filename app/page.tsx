"use client"

import type React from "react"

import { useState } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { OsThemeShell } from "@/components/os-theme-shell"
import DeadlockGraph from "@/components/deadlock-graph"
import BankersPlayground from "@/components/bankers-playground"
import DiningPhilosophersGame from "@/components/dining-philosophers-game"
import RealWorldSims from "@/components/real-world-sims"
import DeadlockTerminal from "@/components/deadlock-terminal"

const TABS = [
  { key: "graph", label: "Resource Graph" },
  { key: "banker", label: "Banker's Algorithm" },
  { key: "game", label: "Philosophers Game" },
  { key: "real", label: "Real-World Sims" },
  { key: "terminal", label: "Deadlock Terminal" },
] as const

export default function Page() {
  const [tab, setTab] = useState<(typeof TABS)[number]["key"]>("graph")

  return (
    <main className="theme-os min-h-dvh">
      <header className="sticky top-0 z-10 border-b bg-background/70 backdrop-blur supports-[backdrop-filter]:bg-background/50">
        <div className="mx-auto max-w-6xl px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-md bg-primary/15 grid place-items-center">
              <span className="font-mono text-sm text-primary">OS</span>
            </div>
            <h1 className="text-pretty text-xl md:text-2xl font-semibold tracking-tight">DEADLOCK LAB</h1>
          </div>
          <span className="font-mono text-xs md:text-sm text-muted-foreground">{"{ simulate • learn • avoid }"}</span>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-4 py-6 md:py-10 grid gap-6">
        <OsThemeShell title="Deadlock 101">
          <div className="grid gap-4 md:grid-cols-3">
            <Card className="p-4 bg-card/70">
              <h3 className="font-semibold">What is a deadlock?</h3>
              <p className="text-sm text-muted-foreground leading-relaxed mt-2">
                A deadlock occurs when a set of processes are blocked because each process is holding a resource and
                waiting for another resource acquired by some other process.
              </p>
              <div className="mt-3 inline-flex items-center gap-2">
                <Badge tone="accent">Mutual Exclusion</Badge>
                <Badge tone="accent">Hold &amp; Wait</Badge>
                <Badge tone="accent">No Preemption</Badge>
                <Badge tone="accent">Circular Wait</Badge>
              </div>
            </Card>
            <Card className="p-4 bg-card/70">
              <h3 className="font-semibold">How to explain it?</h3>
              <p className="text-sm text-muted-foreground leading-relaxed mt-2">
                Use the Resource Allocation Graph to see cycles, play with Banker&apos;s Algorithm to test safety, and
                try our philosophers mini-game to feel how deadlock happens.
              </p>
              <div className="mt-3">
                <Badge>Interactive</Badge> <Badge>Visual</Badge> <Badge>Hands-on</Badge>
              </div>
            </Card>
            <Card className="p-4 bg-card/70">
              <h3 className="font-semibold">Goal</h3>
              <p className="text-sm text-muted-foreground leading-relaxed mt-2">
                Understand when deadlocks happen, how to detect them, and how to avoid them with safe allocation and
                ordering strategies.
              </p>
              <div className="mt-3">
                <Badge tone="primary">OS Theme</Badge> <Badge tone="primary">Cool UI</Badge>
              </div>
            </Card>
          </div>
        </OsThemeShell>

        <Card className="p-0 overflow-hidden border border-border/60">
          <div className="bg-secondary/50 border-b px-2 sm:px-3 py-2 flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-1">
              <WindowDot color="oklch(0.69 0.17 162.48)" />
              <WindowDot color="oklch(0.75 0.18 102)" />
              <WindowDot color="oklch(0.64 0.24 16.439)" />
            </div>
            <nav aria-label="Simulators" className="ml-auto">
              <div className="inline-flex rounded-md border bg-background">
                {TABS.map((t) => (
                  <Button
                    key={t.key}
                    size="sm"
                    variant="ghost"
                    onClick={() => setTab(t.key)}
                    className={cn(
                      "rounded-none data-[active=true]:bg-primary data-[active=true]:text-primary-foreground",
                    )}
                    data-active={tab === t.key}
                    aria-pressed={tab === t.key}
                  >
                    {t.label}
                  </Button>
                ))}
              </div>
            </nav>
          </div>

          <div className="p-4 md:p-6">
            {tab === "graph" && <DeadlockGraph />}
            {tab === "banker" && <BankersPlayground />}
            {tab === "game" && <DiningPhilosophersGame />}
            {tab === "real" && <RealWorldSims />}
            {tab === "terminal" && <DeadlockTerminal />}
          </div>
        </Card>

        <footer className="py-8 text-center text-sm text-muted-foreground">
          <p className="text-pretty">
            Built for learning Operating Systems — explore deadlocks with visuals and games.
          </p>
        </footer>
      </section>
    </main>
  )
}

function Badge({
  children,
  tone = "muted",
}: {
  children: React.ReactNode
  tone?: "muted" | "accent" | "primary"
}) {
  const toneClass =
    tone === "primary"
      ? "bg-primary text-primary-foreground"
      : tone === "accent"
        ? "bg-accent text-accent-foreground"
        : "bg-muted text-muted-foreground"
  return (
    <span className={cn("inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium", toneClass)}>
      {children}
    </span>
  )
}

function WindowDot({ color }: { color: string }) {
  return <span aria-hidden="true" className="h-3 w-3 rounded-full inline-block" style={{ backgroundColor: color }} />
}
