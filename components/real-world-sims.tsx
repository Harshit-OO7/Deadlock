"use client"

import { useEffect, useMemo, useState } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type StrategyTraffic = "Naive (Deadlock)" | "Ordered Quadrants (Avoid)"
type Quadrant = 1 | 2 | 3 | 4
type CarId = "N" | "E" | "S" | "W"
type Car = {
  id: CarId
  need: [Quadrant, Quadrant] // desired order (first, then second)
  firstHeld?: Quadrant | null
  done?: boolean
}

type StrategyLocks = "Naive AB/BA (Deadlock)" | "Global Order A→B (Avoid)"
type Lock = "A" | "B"

export default function RealWorldSims() {
  return (
    <div className="grid gap-6">
      <TrafficIntersection />
      <TwoLocksTwoThreads />
    </div>
  )
}

/* ============ Traffic Intersection Gridlock ============ */
function TrafficIntersection() {
  const [strategy, setStrategy] = useState<StrategyTraffic>("Naive (Deadlock)")
  const [cars, setCars] = useState<Car[]>([])
  const [quads, setQuads] = useState<Record<Quadrant, CarId | null>>({ 1: null, 2: null, 3: null, 4: null } as const)
  const [tick, setTick] = useState(0)
  const [running, setRunning] = useState(false)

  // N needs Q1 then Q2; E needs Q2 then Q3; S needs Q3 then Q4; W needs Q4 then Q1 → a classic circular wait
  function spawnCars() {
    setCars([
      { id: "N", need: [1, 2] },
      { id: "E", need: [2, 3] },
      { id: "S", need: [3, 4] },
      { id: "W", need: [4, 1] },
    ])
    setQuads({ 1: null, 2: null, 3: null, 4: null })
    setTick(0)
    setRunning(false)
  }

  function reset() {
    setCars([])
    setQuads({ 1: null, 2: null, 3: null, 4: null })
    setTick(0)
    setRunning(false)
  }

  function step() {
    setTick((t) => t + 1)
    setCars((prev) => {
      const next = prev.map((c) => ({ ...c }))
      // Try acquire according to strategy
      for (const c of next) {
        if (c.done) continue
        // choose acquisition order based on strategy
        const [a, b] = c.need
        const first: Quadrant = strategy === "Ordered Quadrants (Avoid)" ? (Math.min(a, b) as Quadrant) : a
        const second: Quadrant = strategy === "Ordered Quadrants (Avoid)" ? (Math.max(a, b) as Quadrant) : b

        // try first if not yet held
        setQuads((prevQuads) => {
          if (!c.firstHeld) {
            if (prevQuads[first] === null) {
              const q = { ...prevQuads, [first]: c.id }
              c.firstHeld = first
              return q
            }
            return prevQuads
          }
          return prevQuads
        })

        // try second if first held
        setQuads((prevQuads) => {
          if (c.firstHeld && prevQuads[second] === null) {
            const q2 = { ...prevQuads, [second]: c.id }
            // pass intersection and release both
            setTimeout(() => {
              setQuads((q3) => {
                const r = { ...q3 }
                if (r[c.firstHeld as Quadrant] === c.id) r[c.firstHeld as Quadrant] = null
                if (r[second] === c.id) r[second] = null
                return r
              })
              setCars((carsNow) => carsNow.map((x) => (x.id === c.id ? { ...x, firstHeld: null, done: true } : x)))
            }, 0)
            return q2
          }
          return prevQuads
        })
      }
      return next
    })
  }

  useEffect(() => {
    if (!running) return
    const id = setInterval(step, 900)
    return () => clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, strategy, cars, quads])

  const deadlock = useMemo(() => {
    if (cars.length !== 4 || cars.some((c) => c.done)) return false
    // deadlock if all four cars are not done, each holds exactly one distinct quadrant and cannot acquire their second
    const held = Object.entries(quads).filter(([, v]) => v !== null).length
    const everyoneHasOne = held === 4 && cars.every((c) => c.firstHeld && !c.done)
    return everyoneHasOne
  }, [cars, quads])

  return (
    <Card className="p-4">
      <div className="flex flex-wrap items-center gap-2">
        <strong>Traffic Intersection</strong>
        <div className="ml-auto inline-flex rounded-md border">
          {(["Naive (Deadlock)", "Ordered Quadrants (Avoid)"] as StrategyTraffic[]).map((m) => (
            <button
              key={m}
              onClick={() => setStrategy(m)}
              className={cn(
                "px-2 py-1 text-sm",
                strategy === m ? "bg-primary text-primary-foreground" : "hover:bg-accent/50",
              )}
              aria-pressed={strategy === m}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3 text-sm text-muted-foreground">
        Tick: <span className="font-mono">{tick}</span>{" "}
        <span className="ml-3">
          Status:{" "}
          <strong className={deadlock ? "text-destructive-foreground" : ""}>
            {deadlock ? "Deadlock!" : "Flowing"}
          </strong>
        </span>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button size="sm" onClick={spawnCars}>
          Spawn 4 Cars
        </Button>
        <Button size="sm" variant="secondary" onClick={step}>
          Step
        </Button>
        <Button size="sm" onClick={() => setRunning((r) => !r)}>
          {running ? "Pause" : "Run"}
        </Button>
        <Button size="sm" variant="ghost" onClick={reset}>
          Reset
        </Button>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-4">
        <IntersectionGrid quads={quads} />
        <div className="col-span-2">
          <h4 className="font-semibold mb-2">Cars</h4>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(["N", "E", "S", "W"] as CarId[]).map((id) => {
              const c = cars.find((x) => x.id === id)
              return (
                <div key={id} className="rounded-md border p-2 bg-card">
                  <div className="flex items-center justify-between">
                    <span className="font-mono">{id} car</span>
                    <span
                      className={cn(
                        "text-xs px-2 py-0.5 rounded",
                        c?.done ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
                      )}
                    >
                      {c?.done ? "Passed" : c?.firstHeld ? `Holding Q${c.firstHeld}` : "Approaching"}
                    </span>
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    Needs: {c ? `Q${c.need[0]} → Q${c.need[1]}` : "—"}
                  </div>
                </div>
              )
            })}
          </div>
          <p className="mt-3 text-xs text-muted-foreground leading-relaxed">
            Naive strategy: each car takes the first quadrant it needs — all four can end up holding one and waiting for
            the next, forming a circular wait (deadlock). Ordered acquisition uses a global order of quadrants to break
            cycles.
          </p>
        </div>
      </div>
    </Card>
  )
}

function IntersectionGrid({ quads }: { quads: Record<Quadrant, CarId | null> }) {
  return (
    <div aria-label="Intersection" className="grid grid-cols-2 gap-2">
      {(Object.keys(quads) as unknown as Quadrant[]).map((q) => (
        <div key={q} className="aspect-square rounded-md border grid place-items-center bg-secondary/40">
          <div className="text-center">
            <div className="text-xs text-muted-foreground">Q{q}</div>
            <div className="mt-1 font-mono text-sm">{quads[q] ?? "—"}</div>
          </div>
        </div>
      ))}
    </div>
  )
}

/* ============ Two Locks / Two Threads ============ */
function TwoLocksTwoThreads() {
  const [strategy, setStrategy] = useState<StrategyLocks>("Naive AB/BA (Deadlock)")
  const [locks, setLocks] = useState<Record<Lock, null | "T1" | "T2">>({ A: null, B: null })
  const [t1, setT1] = useState<"none" | Lock | "done">("none")
  const [t2, setT2] = useState<"none" | Lock | "done">("none")
  const [deadlock, setDeadlock] = useState(false)

  function reset() {
    setLocks({ A: null, B: null })
    setT1("none")
    setT2("none")
    setDeadlock(false)
  }

  function step() {
    setDeadlock(false)
    const orderT1: [Lock, Lock] = ["A", "B"]
    const orderT2: [Lock, Lock] = strategy === "Naive AB/BA (Deadlock)" ? ["B", "A"] : ["A", "B"] // ordered avoids deadlock

    acquire("T1", orderT1)
    acquire("T2", orderT2)

    // check deadlock: both hold exactly one different lock and both wait
    const t1Holds = t1 === "A" || t1 === "B"
    const t2Holds = t2 === "A" || t2 === "B"
    if (t1Holds && t2Holds && locks.A !== null && locks.B !== null && t1 !== t2) {
      setDeadlock(true)
    }
  }

  function acquire(t: "T1" | "T2", [first, second]: [Lock, Lock]) {
    setLocks((prev) => {
      const state = { ...prev }
      const holdsFirst = state[first] === t
      const holdsSecond = state[second] === t

      if (!holdsFirst && state[first] === null) {
        state[first] = t
        if (t === "T1") setT1(first)
        else setT2(first)
        return state
      }
      if (state[first] === t && state[second] === null) {
        // acquire second -> complete then release both
        state[second] = t
        setTimeout(() => {
          setLocks((l) => ({ A: null, B: null }))
          if (t === "T1") setT1("done")
          if (t === "T2") setT2("done")
        }, 0)
        return state
      }
      return prev
    })
  }

  return (
    <Card className="p-4">
      <div className="flex flex-wrap items-center gap-2">
        <strong>Two Locks / Two Threads</strong>
        <div className="ml-auto inline-flex rounded-md border">
          {(["Naive AB/BA (Deadlock)", "Global Order A→B (Avoid)"] as StrategyLocks[]).map((m) => (
            <button
              key={m}
              onClick={() => setStrategy(m)}
              className={cn(
                "px-2 py-1 text-sm",
                strategy === m ? "bg-primary text-primary-foreground" : "hover:bg-accent/50",
              )}
              aria-pressed={strategy === m}
            >
              {m}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-3 grid gap-4 sm:grid-cols-3">
        <Card className="p-3">
          <h4 className="font-semibold mb-2">Locks</h4>
          <div className="grid grid-cols-2 gap-2">
            {(["A", "B"] as Lock[]).map((L) => (
              <div key={L} className="rounded-md border p-3 bg-card">
                <div className="text-xs text-muted-foreground">Lock {L}</div>
                <div className="mt-1 font-mono">{locks[L] ?? "free"}</div>
              </div>
            ))}
          </div>
        </Card>
        <Card className="p-3">
          <h4 className="font-semibold mb-2">Thread T1</h4>
          <StateBadge state={t1} />
        </Card>
        <Card className="p-3">
          <h4 className="font-semibold mb-2">Thread T2</h4>
          <StateBadge state={t2} />
        </Card>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button size="sm" onClick={step}>
          Step
        </Button>
        <Button size="sm" variant="ghost" onClick={reset}>
          Reset
        </Button>
        <span className="ml-auto text-sm">
          Status:{" "}
          <strong className={deadlock ? "text-destructive-foreground" : ""}>
            {deadlock ? "Deadlock!" : "Progressing"}
          </strong>
        </span>
      </div>
      <p className="mt-3 text-xs text-muted-foreground leading-relaxed">
        If T1 grabs A while T2 grabs B and both wait for the other lock, we get circular wait. Enforcing a global order
        (always acquire A then B) prevents cycles.
      </p>
    </Card>
  )
}

function StateBadge({ state }: { state: "none" | Lock | "done" }) {
  const txt = state === "none" ? "Waiting" : state === "done" ? "Done" : `Holding ${state}`
  const cls =
    state === "done"
      ? "bg-primary text-primary-foreground"
      : state === "none"
        ? "bg-muted text-muted-foreground"
        : "bg-accent text-accent-foreground"
  return <span className={cn("inline-flex items-center rounded-md px-2 py-0.5 text-xs", cls)}>{txt}</span>
}
