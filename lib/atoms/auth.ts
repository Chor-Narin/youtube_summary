import { atomWithPlasmoStorage } from "./atom-with-plasmo-storage"
import { Session } from "@supabase/supabase-js"

export const sessionAtom = atomWithPlasmoStorage<Session | null>(
  "supabaseSession",
  null
)
