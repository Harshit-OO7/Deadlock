"use client"

import { useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"

type Matrix = number[][]
type Vec = number[]

const sampleMax: Matrix = [
  [7, 5, 3],
  [3, 2, 2],
  [9, 0, 2],
]
const sampleAlloc: Matrix = [
  [0, 1, 0],
  [2, 0, 0],
  [3, 0, 2],
]
const sampleAvail: Vec = [3, 3, 2]

export default function BankersPlayground() {
  const [max, setMax] = useState<Matrix>(sampleMax)
  const [alloc, setAlloc] = useState<Matrix>(sampleAlloc)
  const [avail, setAvail] = useState<Vec>(sampleAvail)

  const need: Matrix = useMemo(() => sub(max, alloc), [max, alloc])

  const result = useMemo(() => safetyCheck(alloc, need, avail), [alloc, need, avail])

  function randomize() {
    const p = 3
    const r = 3
    const newMax = Array.from({ length: p }, () => Array.from({ length: r }, () => Math.floor(Math.random() * 7) + 1))
    const newAlloc = Array.from({ length: p }, (_, i) =>
      Array.from({ length: r }, (_, j) => Math.min(Math.floor(Math.random() * newMax[i][j]), 4)),
    )
    const newAvail = Array.from({ length: r }, () => Math.floor(Math.random() * 5) + 1)
    setMax(newMax)
    setAlloc(newAlloc)
    setAvail(newAvail)
  }

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" onClick={randomize}>
          Randomize
        </Button>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => {
            setMax(sampleMax)
            setAlloc(sampleAlloc)
            setAvail(sampleAvail)
          }}
        >
          Reset
        </Button>
        <div className="ml-auto text-sm text-muted-foreground">
          Safety: {result.safe ? "SAFE" : "UNSAFE (deadlock risk)"}
          {result.safe && result.sequence.length > 0 ? (
            <span className="ml-2 font-mono text-xs">seq: [{result.sequence.join(", ")}]</span>
          ) : null}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="p-3">
          <h4 className="font-semibold mb-2">Available</h4>
          <VectorTable vec={avail} onChange={(v) => setAvail(v)} />
        </Card>
        <Card className="p-3">
          <h4 className="font-semibold mb-2">Allocation</h4>
          <MatrixTable mat={alloc} onChange={setAlloc} />
        </Card>
        <Card className="p-3">
          <h4 className="font-semibold mb-2">Max</h4>
          <MatrixTable mat={max} onChange={setMax} />
        </Card>
        <Card className="p-3 md:col-span-3">
          <h4 className="font-semibold mb-2">Need = Max - Allocation</h4>
          <MatrixTable mat={need} readOnly />
          <p className="text-xs text-muted-foreground mt-3 leading-relaxed">
            The system is safe if there exists an order to finish all processes such that each can acquire needed
            resources from Available + resources released by already finished processes.
          </p>
        </Card>
      </div>
    </div>
  )
}

function VectorTable({
  vec,
  onChange,
  readOnly,
}: {
  vec: Vec
  onChange?: (v: Vec) => void
  readOnly?: boolean
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm border">
        <thead className="bg-secondary/50 text-left">
          <tr>
            {vec.map((_, j) => (
              <th key={j} className="px-2 py-1 border-r">
                R{j + 1}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            {vec.map((v, j) => (
              <td key={j} className="px-2 py-1 border-r">
                <NumberCell
                  value={v}
                  onChange={
                    readOnly
                      ? undefined
                      : (nv) => {
                          const next = [...vec]
                          next[j] = nv
                          onChange?.(next)
                        }
                  }
                  readOnly={readOnly}
                />
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  )
}

function MatrixTable({
  mat,
  onChange,
  readOnly,
}: {
  mat: Matrix
  onChange?: (m: Matrix) => void
  readOnly?: boolean
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm border">
        <thead className="bg-secondary/50 text-left">
          <tr>
            <th className="px-2 py-1 border-r">P</th>
            {mat[0].map((_, j) => (
              <th key={j} className="px-2 py-1 border-r">
                R{j + 1}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {mat.map((row, i) => (
            <tr key={i}>
              <td className="px-2 py-1 border-r font-mono">P{i + 1}</td>
              {row.map((v, j) => (
                <td key={j} className="px-2 py-1 border-r">
                  <NumberCell
                    value={v}
                    onChange={
                      readOnly
                        ? undefined
                        : (nv) => {
                            const next = mat.map((r) => [...r])
                            next[i][j] = nv
                            onChange?.(next)
                          }
                    }
                    readOnly={readOnly}
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function NumberCell({
  value,
  onChange,
  readOnly,
}: {
  value: number
  onChange?: (v: number) => void
  readOnly?: boolean
}) {
  if (readOnly) {
    return <span className="inline-block min-w-8 px-2 py-1 rounded bg-muted/50">{value}</span>
  }
  return (
    <input
      type="number"
      className="w-16 rounded border bg-background px-2 py-1"
      value={value}
      min={0}
      onChange={(e) => onChange?.(Number(e.target.value))}
      aria-label="number"
    />
  )
}

function sub(a: Matrix, b: Matrix): Matrix {
  return a.map((row, i) => row.map((v, j) => v - b[i][j]))
}

function safetyCheck(alloc: Matrix, need: Matrix, avail: Vec) {
  const p = alloc.length
  const finished = Array(p).fill(false)
  const work = [...avail]
  const sequence: number[] = []
  let progress = true

  while (sequence.length < p && progress) {
    progress = false
    for (let i = 0; i < p; i++) {
      if (finished[i]) continue
      if (need[i].every((req, r) => req <= work[r])) {
        // can finish i
        for (let r = 0; r < work.length; r++) work[r] += alloc[i][r]
        finished[i] = true
        sequence.push(i + 1)
        progress = true
      }
    }
  }

  const safe = finished.every(Boolean)
  return { safe, sequence }
}
