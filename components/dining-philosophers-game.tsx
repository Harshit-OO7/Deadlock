"use client"

import { useEffect, useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"

type Philosopher = "Thinking" | "Hungry" | "Eating"
type Mode = "Naive (Deadlock)" | "Odd-Right-First (Avoid)" | "Waiter (Avoid)"

export default function DiningPhilosophersGame() {
  const N = 5
  const [mode, setMode] = useState<Mode>("Naive (Deadlock)")
  const [states, setStates] = useState<Philosopher[]>(Array(N).fill("Thinking") as Philosopher[])
  const [forks, setForks] = useState<(null | number)[]>(Array(N).fill(null))
  const [tick, setTick] = useState(0)
  const [running, setRunning] = useState(false)

  const deadlock = useMemo(() => detectDeadlock(states, forks), [states, forks])

  useEffect(() => {
    if (!running) return
    const id = setInterval(() => step(), 800)
    return () => clearInterval(id)
  }, [running, mode, states, forks])

  function reset() {
    setStates(Array(N).fill("Thinking") as Philosopher[])
    setForks(Array(N).fill(null))
    setTick(0)
    setRunning(false)
  }

  function startNaiveHungry() {
    setStates(Array(N).fill("Hungry") as Philosopher[])
  }

  function step() {
    setTick((t) => t + 1)
    setStates((prev) => {
      const next = [...prev]
      for (let i = 0; i < N; i++) {
        if (next[i] === "Thinking") continue
        const left = i
        const right = (i + 1) % N

        if (mode === "Naive (Deadlock)") {
          tryPickup(i, left)
          tryPickup(i, right)
        } else if (mode === "Odd-Right-First (Avoid)") {
          const first = i % 2 === 1 ? right : left
          const second = i % 2 === 1 ? left : right
          tryPickup(i, first)
          tryPickup(i, second)
        } else if (mode === "Waiter (Avoid)") {
          // Allow only N-1 philosophers to try at once
          const hungry = next.filter((s) => s === "Hungry").length
          if (hungry >= N) {
            // waiter blocks one philosopher from entering hungry state effectively
            continue
          }
          tryPickup(i, left)
          tryPickup(i, right)
        }
      }
      return resolveEating(next)
    })
  }

  function tryPickup(p: number, forkIndex: number) {
    setForks((prev) => {
      if (prev[forkIndex] === null && states[p] !== "Eating") {
        const next = [...prev]
        next[forkIndex] = p
        return next
      }
      return prev
    })
  }

  function resolveEating(current: Philosopher[]) {
    const next = [...current]
    for (let i = 0; i < N; i++) {
      const left = i
      const right = (i + 1) % N
      const hasLeft = forks[left] === i
      const hasRight = forks[right] === i
      if (current[i] === "Hungry" && hasLeft && hasRight) {
        next[i] = "Eating"
      } else if (current[i] === "Eating") {
        // release forks after eating one tick
        setForks((prev) => {
          const copy = [...prev]
          if (copy[left] === i) copy[left] = null
          if (copy[right] === i) copy[right] = null
          return copy
        })
        next[i] = "Thinking"
      }
    }
    return next
  }

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" onClick={reset}>
          Reset
        </Button>
        <Button size="sm" variant="secondary" onClick={startNaiveHungry}>
          All Hungry
        </Button>
        <Button size="sm" onClick={() => setRunning((r) => !r)}>
          {running ? "Pause" : "Run"}
        </Button>
        <div className="ml-auto inline-flex rounded-md border">
          {(["Naive (Deadlock)", "Odd-Right-First (Avoid)", "Waiter (Avoid)"] as Mode[]).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={
                "px-2 py-1 text-sm " + (mode === m ? "bg-primary text-primary-foreground" : "hover:bg-accent/50")
              }
              aria-pressed={mode === m}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      <Card className="p-4">
        <div className="grid gap-2">
          <div className="text-sm text-muted-foreground">
            Tick: <span className="font-mono">{tick}</span>
            <span className="ml-3">
              State:{" "}
              <strong className={deadlock ? "text-destructive-foreground" : ""}>
                {deadlock ? "Deadlock!" : "Progressing"}
              </strong>
            </span>
          </div>
          <div className="mt-2 grid grid-cols-1 sm:grid-cols-5 gap-2">
            {states.map((s, i) => (
              <PhilosopherCard
                key={i}
                index={i}
                state={s}
                leftHeld={forks[i] === i}
                rightHeld={forks[(i + 1) % N] === i}
                onHungry={() => setStates((prev) => prev.map((x, idx) => (idx === i ? "Hungry" : x)))}
              />
            ))}
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Naive strategy can deadlock when each philosopher holds one fork and waits for the other. Avoidance
            strategies break circular wait or limit concurrency.
          </p>
        </div>
      </Card>
    </div>
  )
}

function PhilosopherCard({
  index,
  state,
  leftHeld,
  rightHeld,
  onHungry,
}: {
  index: number
  state: Philosopher
  leftHeld: boolean
  rightHeld: boolean
  onHungry: () => void
}) {
  return (
    <div className="rounded-md border p-3 bg-card">
      <div className="flex items-center justify-between">
        <div className="font-mono">P{index + 1}</div>
        <span
          className={
            "text-xs px-2 py-0.5 rounded " +
            (state === "Eating"
              ? "bg-primary text-primary-foreground"
              : state === "Hungry"
                ? "bg-accent text-accent-foreground"
                : "bg-muted text-muted-foreground")
          }
        >
          {state}
        </span>
      </div>
      <div className="mt-2 text-xs text-muted-foreground">
        Forks: L[{leftHeld ? "•" : " "}] R[{rightHeld ? "•" : " "}]
      </div>
      <div className="mt-3">
        <Button size="sm" variant="ghost" onClick={onHungry}>
          Get Hungry
        </Button>
      </div>
    </div>
  )
}

function detectDeadlock(states: Philosopher[], forks: (null | number)[]) {
  // deadlock if all are hungry and each fork is held by exactly one (circular wait)
  const allHungry = states.every((s) => s === "Hungry")
  if (!allHungry) return false
  const heldCount = forks.filter((f) => f !== null).length
  // in perfect deadlock with N philosophers: exactly N forks are held (each by one philosopher)
  return heldCount === forks.length
}
