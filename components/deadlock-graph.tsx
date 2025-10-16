"use client"

import { useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { cn } from "@/lib/utils"

type Node = { id: string; type: "P" | "R" }
type Edge = { from: string; to: string }

const defaultProcesses = ["P1", "P2", "P3"]
const defaultResources = ["R1", "R2"]

export default function DeadlockGraph() {
  const [processes, setProcesses] = useState<string[]>(defaultProcesses)
  const [resources, setResources] = useState<string[]>(defaultResources)
  const [edges, setEdges] = useState<Edge[]>([
    { from: "P1", to: "R1" }, // request
    { from: "R1", to: "P2" }, // assignment
    { from: "P2", to: "R2" }, // request
    // make it easy to create a cycle by adding R2->P1 later
  ])
  const [mode, setMode] = useState<"request" | "assign">("request")
  const [pending, setPending] = useState<string | null>(null)

  const nodes: Node[] = useMemo(
    () => [
      ...processes.map((p) => ({ id: p, type: "P" as const })),
      ...resources.map((r) => ({ id: r, type: "R" as const })),
    ],
    [processes, resources],
  )

  const adjacency = useMemo(() => {
    const map = new Map<string, string[]>()
    nodes.forEach((n) => map.set(n.id, []))
    edges.forEach((e) => {
      map.get(e.from)?.push(e.to)
    })
    return map
  }, [nodes, edges])

  const cycle = useMemo(() => detectCycle(adjacency), [adjacency])
  const status =
    cycle.length > 0
      ? { label: "Deadlock Detected (Cycle)", tone: "danger" as const }
      : { label: "No Deadlock (Acyclic)", tone: "ok" as const }

  function onSelect(id: string) {
    if (!pending) {
      setPending(id)
      return
    }
    const [from, to] =
      mode === "request"
        ? [pending, id] // P -> R
        : [pending, id] // R -> P
    if (from && to && from !== to) {
      const exists = edges.some((e) => e.from === from && e.to === to)
      if (!exists) {
        setEdges((prev) => [...prev, { from, to }])
      }
    }
    setPending(null)
  }

  function addProcess() {
    const next = `P${processes.length + 1}`
    setProcesses((p) => [...p, next])
  }
  function addResource() {
    const next = `R${resources.length + 1}`
    setResources((r) => [...r, next])
  }
  function clearEdges() {
    setEdges([])
  }

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          variant={mode === "request" ? "default" : "ghost"}
          onClick={() => setMode("request")}
          aria-pressed={mode === "request"}
        >
          Request Edge P → R
        </Button>
        <Button
          size="sm"
          variant={mode === "assign" ? "default" : "ghost"}
          onClick={() => setMode("assign")}
          aria-pressed={mode === "assign"}
        >
          Assignment Edge R → P
        </Button>
        <div className="ml-auto flex items-center gap-2">
          <Button size="sm" variant="secondary" onClick={addProcess}>
            + Add Process
          </Button>
          <Button size="sm" variant="secondary" onClick={addResource}>
            + Add Resource
          </Button>
          <Button size="sm" variant="ghost" onClick={clearEdges}>
            Clear Edges
          </Button>
        </div>
      </div>

      <OsLegend status={status} cycle={cycle} />

      <Card className="p-4">
        <div className="grid grid-cols-2 gap-6">
          <div aria-label="Processes" className="grid gap-2">
            <h4 className="font-semibold">Processes</h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {processes.map((p) => (
                <SelectableNode key={p} id={p} active={pending === p} onClick={() => onSelect(p)} kind="P" />
              ))}
            </div>
          </div>
          <div aria-label="Resources" className="grid gap-2">
            <h4 className="font-semibold">Resources</h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {resources.map((r) => (
                <SelectableNode key={r} id={r} active={pending === r} onClick={() => onSelect(r)} kind="R" />
              ))}
            </div>
          </div>

          <div className="col-span-2">
            <h4 className="font-semibold mb-2">Edges</h4>
            {edges.length === 0 ? (
              <p className="text-sm text-muted-foreground">No edges yet.</p>
            ) : (
              <ul className="text-sm font-mono grid gap-1">
                {edges.map((e, i) => (
                  <li key={`${e.from}-${e.to}-${i}`} className="flex items-center justify-between">
                    <span>
                      {e.from} {"->"} {e.to}
                    </span>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setEdges((prev) => prev.filter((x, idx) => idx !== i))}
                    >
                      Remove
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </Card>
    </div>
  )
}

function SelectableNode({
  id,
  active,
  onClick,
  kind,
}: {
  id: string
  active: boolean
  onClick: () => void
  kind: "P" | "R"
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "rounded-md border px-3 py-2 text-sm text-left",
        active ? "bg-primary text-primary-foreground" : "bg-card hover:bg-accent/40",
      )}
      aria-pressed={active}
      aria-label={`${kind === "P" ? "Process" : "Resource"} ${id}`}
    >
      <span className="font-mono">{id}</span>
      <div className="text-xs text-muted-foreground">{kind === "P" ? "Process" : "Resource"}</div>
    </button>
  )
}

function OsLegend({
  status,
  cycle,
}: {
  status: { label: string; tone: "ok" | "danger" }
  cycle: string[]
}) {
  return (
    <Card className="p-3 bg-card/60">
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={cn(
            "inline-flex items-center rounded-md px-2 py-1 text-xs font-medium",
            status.tone === "ok" ? "bg-primary/15 text-foreground" : "bg-destructive/20 text-foreground",
          )}
        >
          {status.label}
        </span>
        {cycle.length > 0 ? (
          <span className="text-xs font-mono text-muted-foreground">cycle: {cycle.join(" -> ")}</span>
        ) : (
          <span className="text-xs text-muted-foreground">no cycles present</span>
        )}
        <span className="ml-auto text-xs text-muted-foreground">
          Tip: Create a cycle by connecting R → P to close a loop.
        </span>
      </div>
    </Card>
  )
}

function detectCycle(adj: Map<string, string[]>) {
  const visited = new Set<string>()
  const stack = new Set<string>()
  const path: string[] = []
  let cyclePath: string[] = []

  function dfs(node: string): boolean {
    visited.add(node)
    stack.add(node)
    path.push(node)

    for (const nxt of adj.get(node) ?? []) {
      if (!visited.has(nxt)) {
        if (dfs(nxt)) return true
      } else if (stack.has(nxt)) {
        // found a back edge => cycle
        const idx = path.lastIndexOf(nxt)
        cyclePath = path.slice(idx)
        return true
      }
    }

    stack.delete(node)
    path.pop()
    return false
  }

  for (const node of adj.keys()) {
    if (!visited.has(node)) {
      if (dfs(node)) break
    }
  }
  return cyclePath
}
