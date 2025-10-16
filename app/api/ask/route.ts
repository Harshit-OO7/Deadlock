import type { NextRequest } from "next/server"
import { generateText } from "ai"

export async function POST(req: NextRequest) {
  try {
    const { prompt } = (await req.json()) as { prompt: string }

    // Enable AI only if explicitly configured in Project Settings
    const aiEnabled = process.env.NEXT_PUBLIC_ENABLE_AI === "true" || process.env.AI_USE_GATEWAY === "true"

    if (!aiEnabled) {
      // Return empty text so the client falls back to offlineAnswer()
      return Response.json({ text: "" })
    }

    const { text } = await generateText({
      model: "openai/gpt-5-mini",
      system:
        "You are a helpful OS tutor. Explain deadlocks clearly with short, practical examples (RAG, wait-for graph, Banker’s algorithm, dining philosophers, traffic gridlock, resource ordering, prevention vs avoidance, detection). Keep answers concise.",
      prompt,
    })
    return Response.json({ text })
  } catch (err) {
    // Fallback to client-side offline answers
    return new Response(JSON.stringify({ text: "" }), { status: 200 })
  }
}
