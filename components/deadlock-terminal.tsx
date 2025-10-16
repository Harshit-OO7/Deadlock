"use client"

import type React from "react"

import { useRef, useState } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

type Msg = { role: "user" | "assistant"; text: string }

const examples = [
  "What are the four Coffman conditions?",
  "How does Banker’s algorithm avoid deadlock?",
  "Deadlock vs starvation vs livelock?",
  "Explain a real example of circular wait.",
  "How to detect deadlock with a wait-for graph?",
]

export default function DeadlockTerminal() {
  const [messages, setMessages] = useState<Msg[]>([
    { role: "assistant", text: "Deadlock Terminal ready. Type help, examples, or ask anything about deadlocks." },
  ])
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(false)
  const endRef = useRef<HTMLDivElement>(null)

  async function onSubmit(e?: React.FormEvent) {
    e?.preventDefault()
    const q = input.trim()
    if (!q) return
    setMessages((m) => [...m, { role: "user", text: q }])
    setInput("")
    setLoading(true)
    try {
      // simple commands handled locally
      if (q.toLowerCase() === "help") {
        pushAssistant(helpText())
      } else if (q.toLowerCase() === "examples") {
        pushAssistant("Try:\n- " + examples.join("\n- "))
      } else if (q.toLowerCase() === "clear") {
        setMessages([{ role: "assistant", text: "Cleared. Ask about deadlocks, or type help." }])
      } else {
        const res = await fetch("/api/ask", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ prompt: q }),
        })
        if (res.ok) {
          const data = await res.json()
          pushAssistant(String(data.text || "").trim() || offlineAnswer(q))
        } else {
          pushAssistant(offlineAnswer(q))
        }
      }
    } catch {
      pushAssistant(offlineAnswer(q))
    } finally {
      setLoading(false)
      setTimeout(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), 50)
    }
  }

  function pushAssistant(text: string) {
    setMessages((m) => [...m, { role: "assistant", text }])
  }

  return (
    <Card className="p-0 overflow-hidden">
      <div className="bg-secondary/60 px-3 py-2 border-b font-mono text-xs text-muted-foreground">
        /bin/deadlock-terminal
      </div>
      <div className="p-3">
        <div
          className="rounded-md border bg-background p-3 font-mono text-sm max-h-[360px] overflow-y-auto"
          role="log"
          aria-live="polite"
        >
          {messages.map((m, i) => (
            <div key={i} className={m.role === "user" ? "text-foreground" : "text-primary"}>
              <span className="text-muted-foreground">{m.role === "user" ? "you$" : "dlk$"}</span> {m.text}
            </div>
          ))}
          <div ref={endRef} />
        </div>
        <form onSubmit={onSubmit} className="mt-3 flex items-center gap-2">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your question (help, examples, clear)"
            aria-label="Terminal input"
          />
          <Button type="submit" disabled={loading}>
            {loading ? "Answering..." : "Ask"}
          </Button>
        </form>
        <div className="mt-2 flex flex-wrap gap-2">
          {examples.slice(0, 3).map((ex) => (
            <button
              key={ex}
              onClick={() => setInput(ex)}
              className="text-xs px-2 py-1 rounded border hover:bg-accent/40"
              aria-label={"Use example: " + ex}
            >
              {ex}
            </button>
          ))}
        </div>
      </div>
    </Card>
  )
}

function helpText() {
  return [
    "Commands: help, examples, clear",
    "Ask about: Coffman conditions, prevention vs avoidance, Banker’s algorithm, wait-for graph, dining philosophers, traffic gridlock, resource ordering.",
  ].join("\n")
}

function offlineAnswer(q: string) {
  const s = q.toLowerCase()
  if (s.includes("coffman") || s.includes("four conditions")) {
    return [
      "Deadlock requires all four Coffman conditions:",
      "1) Mutual Exclusion  2) Hold and Wait  3) No Preemption  4) Circular Wait.",
      "Break at least one to prevent deadlock.",
    ].join("\n")
  }
  if (s.includes("banker")) {
    return [
      "Banker’s Algorithm: admits a request only if the resulting state is SAFE.",
      "It simulates finishing processes in some order using Available + releases; if all can finish, grant; otherwise, deny to avoid deadlock.",
    ].join("\n")
  }
  if (s.includes("wait-for") || s.includes("resource allocation graph") || s.includes("rag")) {
    return [
      "Detection via graphs:",
      "- Resource Allocation Graph: cycle indicates deadlock (for single-instance resources).",
      "- Wait-For Graph: collapse resources; a cycle implies deadlock among those processes.",
    ].join("\n")
  }
  if (s.includes("dining") || s.includes("philosopher")) {
    return [
      "Dining Philosophers: naive can deadlock when everyone holds one fork and waits.",
      "Avoidance: resource ordering, waiter (limit concurrency), or odd-right-first to break cycles.",
    ].join("\n")
  }
  if (s.includes("traffic") || s.includes("intersection") || s.includes("gridlock")) {
    return [
      "Traffic gridlock: each car occupies one quadrant and waits for the next → circular wait.",
      "Avoidance: global ordering of quadrants or a traffic controller to limit concurrency.",
    ].join("\n")
  }
  if (s.includes("starvation")) {
    return [
      "Starvation vs Deadlock:",
      "- Deadlock: progress impossible due to cycles of waiting.",
      "- Starvation: a process waits indefinitely due to unfair scheduling, even if deadlock does not occur.",
    ].join("\n")
  }
  if (s.includes("livelock")) {
    return [
      "Livelock: processes keep changing state but no one makes progress (e.g., being too polite and yielding forever).",
      "Deadlock: everyone is stuck and not changing state.",
    ].join("\n")
  }
  if (s.includes("prevention") || s.includes("avoidance")) {
    return [
      "Prevention: structurally deny one Coffman condition (e.g., no hold-and-wait, resource ordering, preemption).",
      "Avoidance: only grant requests that keep the state SAFE (e.g., Banker’s Algorithm).",
    ].join("\n")
  }
  return "I don't have a model response right now, but here’s a tip: identify which Coffman condition you can break or whether the state is SAFE (Banker’s). Try asking about Coffman conditions, Banker’s, or wait-for graphs."
}
