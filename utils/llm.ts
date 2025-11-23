import { GoogleGenerativeAI } from "@google/generative-ai"
import { getAtom } from "@plasmohq/storage"
import { sessionAtom } from "@/lib/atoms/auth"
import { supabase } from "@/lib/supabase"

export const createLlm = async () => {
  const session = await getAtom(sessionAtom)

  if (!session || !session.user) {
    throw new Error("User not authenticated")
  }

  const { data: userData, error: userError } = await supabase
    .from("users")
    .select("gemini_api_key")
    .eq("id", session.user.id)
    .single()

  if (userError || !userData || !userData.gemini_api_key) {
    throw new Error("Failed to retrieve Gemini API key from user data")
  }

  return new GoogleGenerativeAI(userData.gemini_api_key)
}