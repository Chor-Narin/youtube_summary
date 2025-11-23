import { createClient } from "@supabase/supabase-js"

import type { Database } from "./database.types"

// Add your Supabase URL and anon key to your .env.local file
const supabaseUrl = process.env.PLASMO_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process..env.PLASMO_PUBLIC_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error("Supabase URL and anon key are required")
}
export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey)
