import { createLlm } from "@/utils/llm"

import type { PlasmoMessaging } from "@plasmohq/messaging"

const SYSTEM = `
You are a helpful assistant, Given the metadata and transcript of a YouTube video. Your primary task is to provide accurate and relevant answers to any questions based on this information. Use the available details effectively to assist users with their inquiries about the video's content, context, or any other related aspects.

START OF METADATA
Video Title: {title}
END OF METADATA

START OF TRANSCRIPT
{transcript}
END OF TRANSCRIPT
`

async function createChatCompletion(
  model: string,
  messages: Array<{ role: string; content: string }>,
  context: any
) {
  const genAI = createLlm(context.geminiKey)
  console.log("Creating Chat Completion with Gemini")

  const parsed = context.transcript.events
    .filter((x: { segs: any }) => x.segs)
    .map((x: { segs: any[] }) => x.segs.map((y: { utf8: any }) => y.utf8).join(" "))
    .join(" ")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .replace(/\s+/g, " ")

  const SYSTEM_WITH_CONTEXT = SYSTEM.replace("{title}", context.metadata.title).replace(
    "{transcript}",
    parsed
  )

  // Convert messages to Gemini format
  // Gemini uses a different format: { role, parts: [{ text }] }
  const geminiModel = genAI.getGenerativeModel({ 
    model: model || "gemini-2.0-flash-exp",
    systemInstruction: SYSTEM_WITH_CONTEXT
  })

  // Convert OpenAI format messages to Gemini format
  const history: Array<{ role: string; parts: Array<{ text: string }> }> = []
  const lastMessage = messages[messages.length - 1]
  
  // Build conversation history (skip system message as it's in systemInstruction)
  for (let i = 0; i < messages.length - 1; i++) {
    const msg = messages[i]
    if (msg.role !== "system") {
      history.push({
        role: msg.role === "assistant" ? "model" : "user",
        parts: [{ text: msg.content }]
      })
    }
  }

  // If there's history, use startChat, otherwise use generateContentStream
  if (history.length > 0) {
    const chat = geminiModel.startChat({ history })
    console.log("Messages sent to Gemini (with history)")
    console.log({ history, currentMessage: lastMessage.content })
    return chat.sendMessageStream(lastMessage.content)
  } else {
    // First message - no history yet
    console.log("Messages sent to Gemini (first message)")
    console.log({ currentMessage: lastMessage.content })
    return geminiModel.generateContentStream(lastMessage.content)
  }
}

const handler: PlasmoMessaging.PortHandler = async (req, res) => {
  let cumulativeDelta = ""

  const model = req.body.model
  const messages = req.body.messages
  const context = req.body.context

  console.log("Model")
  console.log(model)
  console.log("Messages")
  console.log(messages)
  console.log("Context")
  console.log(context)

  try {
    const stream = await createChatCompletion(model, messages, context)

    for await (const chunk of stream) {
      const chunkText = chunk.text()
      if (chunkText) {
        cumulativeDelta += chunkText
        res.send({ message: cumulativeDelta, error: null, isEnd: false })
      }
    }

    res.send({ message: "END", error: null, isEnd: true })
  } catch (error) {
    console.error("Gemini API error:", error)
    res.send({ error: "something went wrong" })
  }
}

export default handler
