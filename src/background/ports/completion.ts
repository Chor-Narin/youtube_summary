import { createLlm } from "@/utils/llm"
import type { PlasmoMessaging } from "@plasmohq/messaging"
import { supabase } from "@/lib/supabase"
import { sessionAtom } from "@/lib/atoms/auth"
import { getAtom } from "@plasmohq/storage"

const FREE_TIER_LIMIT = 5 // Example limit for free tier users

async function createCompletion(model: string, prompt: string, context: any) {
  const genAI = createLlm()

  console.log("Creating Completion with Gemini")

  const parsed = context.transcript.events
    .filter((x: { segs: any }) => x.segs)
    .map((x: { segs: any[] }) => x.segs.map((y: { utf8: any }) => y.utf8).join(" "))
    .join(" ")
    .replace(/[​-‍﻿]/g, "")
    .replace(/\s+/g, " ")

  const USER = `${prompt}\n\nVideo Title: ${context.metadata.title}\nVideo Transcript: ${parsed}`

  console.log("User Prompt")
  console.log(USER)

  const geminiModel = genAI.getGenerativeModel({
    model: model || "gemini-2.0-flash-exp"
  })

  return geminiModel.generateContentStream(USER)
}

const handler: PlasmoMessaging.PortHandler = async (req, res) => {
  let cumulativeDelta = ""

  const prompt = req.body.prompt
  const model = req.body.model
  const context = req.body.context

  const session = await getAtom(sessionAtom)
  if (!session || !session.user) {
    res.send({ error: "User not authenticated" })
    return
  }

  const { data: userData, error: userError } = await supabase
    .from("users")
    .select("usage, subscription_status")
    .eq("id", session.user.id)
    .single()

  if (userError || !userData) {
    res.send({ error: "Failed to retrieve user data" })
    return
  }

  if (userData.subscription_status !== "premium" && userData.usage >= FREE_TIER_LIMIT) {
    res.send({ error: "Free tier limit exceeded. Please upgrade to premium." })
    return
  }

  try {
    const stream = await createCompletion(model, prompt, context)

    for await (const chunk of stream) {
      const chunkText = chunk.text()
      if (chunkText) {
        cumulativeDelta += chunkText
        res.send({ message: cumulativeDelta, error: "", isEnd: false })
      }
    }

    // Increment usage after successful completion
    const { error: updateError } = await supabase
      .from("users")
      .update({ usage: userData.usage + 1 })
      .eq("id", session.user.id)

    if (updateError) {
      console.error("Failed to update user usage:", updateError)
    }

    res.send({ message: "END", error: "", isEnd: true })
  } catch (error) {
    console.error("Gemini API error:", error)
    res.send({ error: "something went wrong" })
  }
}

export default handler